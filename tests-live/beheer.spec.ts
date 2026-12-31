import { createHmac, randomInt, randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const url = process.env.TEST_SUPABASE_URL!;
const key = process.env.TEST_SUPABASE_KEY!;
const options = { auth: { persistSession: false } };
const admin = createClient(url, process.env.TEST_SUPABASE_SECRET!, options);
/** Every visitor has an own internet address, because the database limits the orders per address. */
const address = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;
const visitor = (ip = address()) => createClient(url, key, { ...options, global: { headers: { 'cf-connecting-ip': ip } } });

/** The six digits an app on a phone shows for this key (RFC 6238). `step` 1 is the next code. */
function totp(secret: string, step = 0) {
  const bits = [...secret.replace(/=+$/, '')].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('');
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + step));
  const mac = createHmac('sha1', Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)))).update(counter).digest();
  return String((mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

const PASSWORD = 'een-lang-testwachtwoord';
const run = randomUUID().slice(0, 8);
const boss = `baas-${run}@example.com`;
const outsider = `ander-${run}@example.com`;
let bossId = '';
const helper = `hulp-${run}@example.com`;

const order = (patch: Record<string, unknown> = {}) => ({
  p_id: randomUUID(), p_season: 'test', p_day: '31/12', p_location: 'M', p_time: '10:00',
  p_name: `Klant ${run}`, p_phone: '0470 12 34 56', p_email: '', p_note: '', p_lines: [['s1', 1.5]], ...patch,
});

test.beforeAll(async () => {
  for (const email of [boss, outsider, helper]) {
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    if (email === boss) bossId = data.user.id;
    if (email !== outsider) {
      const added = await admin.from('staff').insert({ user_id: data.user.id, name: email === boss ? `Baas ${run}` : `Hulp ${run}`, role: email === boss ? 'baas' : 'medewerker' });
      if (added.error) throw added.error;
    }
  }
});

async function signIn(page: Page, email: string) {
  await page.goto('/beheer/');
  await page.getByLabel('E-mailadres').fill(email);
  await page.getByLabel('Wachtwoord').fill(PASSWORD);
  await page.getByRole('button', { name: 'Aanmelden' }).click();
}

test('visitors and other accounts cannot read or change orders', async () => {
  const anon = visitor();
  const placed = await anon.rpc('place_order', order());
  expect(placed.error).toBeNull();

  expect((await anon.from('orders').select('*')).error).not.toBeNull();
  expect((await anon.from('staff').select('*')).error).not.toBeNull();
  expect((await anon.from('orders').insert({ id: randomUUID() })).error).not.toBeNull();
  expect((await anon.auth.signUp({ email: `x-${run}@example.com`, password: PASSWORD })).error).not.toBeNull();

  const other = visitor();
  const { data: login } = await other.auth.signInWithPassword({ email: outsider, password: PASSWORD });
  expect((await other.from('orders').select('*')).data).toEqual([]);
  expect((await other.from('orders').update({ status: 'afgehaald' }).eq('code', placed.data).select('code')).data).toEqual([]);
  expect((await other.from('staff').insert({ user_id: login.user!.id })).error).not.toBeNull();

  const owner = visitor();
  await owner.auth.signInWithPassword({ email: boss, password: PASSWORD });
  expect((await owner.from('orders').select('status').eq('code', placed.data)).data).toEqual([{ status: 'nieuw' }]);
  expect((await owner.from('orders').update({ season: '2026-2027' }).eq('code', placed.data)).error).not.toBeNull();
  expect((await owner.from('staff').update({ role: 'baas' }).eq('user_id', login.user!.id)).error).not.toBeNull();
});

test('the database refuses broken and late orders, and stores a retry once', async () => {
  const anon = visitor();
  for (const lines of [[], [['s1']], [['s1', 'veel']], [['s1', 1000]], [['s1', 1], ['s1', 2]], [['k1', 6, 'ja']], [['b9', 1, null, '']], [['b9', 1, null, 'x'.repeat(201)]], [['b9', 1], ['b9', 2, null, 'dubbel']], [['<b>', 1]], null]) {
    expect((await anon.rpc('place_order', order({ p_lines: lines }))).error?.message).toBe('invalid_lines');
  }
  expect((await anon.rpc('place_order', order({ p_name: ' ' }))).error).not.toBeNull();

  await admin.from('pickup_days').upsert({ season: `oud-${run}`, day: '31/12', deadline: '2020-12-21T23:59:00Z' }).throwOnError();
  expect((await anon.rpc('place_order', order({ p_season: `oud-${run}` }))).error?.message).toBe('order_closed');

  const same = order();
  const first = await anon.rpc('place_order', same);
  expect(first.error).toBeNull();
  expect((await anon.rpc('place_order', same)).data).toBe(first.data);
});

test('an order from the website reaches the boss, who can process it', async ({ page, browser }) => {
  const name = `Webklant ${run}`;
  const customer = await (await browser.newContext()).newPage();
  await customer.goto('/feestdagen/');
  await customer.getByRole('tab', { name: /Soepen/ }).click();
  await customer.getByRole('button', { name: /Toevoegen/ }).first().click();
  await customer.getByRole('button', { name: 'Afhaling kiezen' }).click();
  await customer.getByRole('radio', { name: /24\/12/ }).click();
  await customer.getByRole('radio', { name: /Singelbeekstraat/ }).click();
  await customer.getByLabel(/Naam/).fill(name);
  await customer.getByLabel(/Telefoon/).fill('0470 98 76 54');

  // The first request fails: the customer keeps the order and can try again.
  await customer.route('**/rpc/place_order', (route) => route.abort(), { times: 1 });
  await customer.getByRole('button', { name: 'Bestelling plaatsen' }).click();
  await expect(customer.getByText(/niet verzonden/)).toBeVisible();
  await customer.getByRole('button', { name: 'Bestelling plaatsen' }).click();
  await expect(customer.getByRole('dialog')).toContainText('Testbestelling bewaard');
  await expect(customer.getByRole('dialog')).toContainText(/A24-\d+/);

  await signIn(page, boss);
  await page.getByLabel('Zoek een bestelling').fill(name);
  const row = page.getByRole('article');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('24/12');
  const saved = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.ok());
  await row.getByRole('combobox').selectOption('klaargezet');
  await saved;
  await page.reload();
  await page.getByLabel('Zoek een bestelling').fill(name);
  await expect(row.getByRole('combobox')).toHaveValue('klaargezet');

  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  await page.getByRole('tab', { name: 'Productielijst' }).click();
  await expect(page.getByRole('table', { name: /^Soepen/ })).toContainText('Consommé van bosduif');

  await page.getByRole('button', { name: /^Menu van/ }).click();
  await page.getByRole('menuitem', { name: 'Afmelden' }).click();
  await expect(page.getByRole('heading', { name: 'Aanmelden' })).toBeVisible();
  await expect(page.getByText(name)).toHaveCount(0);
});

test('a cancelled order leaves the production list and a strange line does not break the page', async ({ page }) => {
  const anon = visitor();
  const cancelled = await anon.rpc('place_order', order({ p_name: `Annulatie ${run}`, p_lines: [['h4', 7]] }));
  await anon.rpc('place_order', order({ p_name: `Vreemd ${run}`, p_lines: [['k1', 4.5, true], ['s1', 1]] }));
  await signIn(page, boss);
  await expect(page.getByRole('alert')).toContainText('staan nog op de kaart');
  await page.getByRole('tab', { name: 'Productielijst' }).click();
  const product = page.getByRole('rowgroup').filter({ hasText: 'Bolognaisehapjes' });
  const total = product.getByRole('row', { name: /^Totaal/ });
  const before = parseInt(await total.getByRole('cell').innerText());
  expect(before).toBeGreaterThanOrEqual(7);
  await page.getByRole('tab', { name: 'Bestellingen' }).click();
  const saved = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.ok());
  await page.getByLabel('Zoek een bestelling').fill(cancelled.data);
  await page.getByLabel(`Status van ${cancelled.data}`).selectOption('geannuleerd');
  await saved;
  await page.getByRole('tab', { name: 'Productielijst' }).click();
  if (before === 7) await expect(product).toHaveCount(0);
  else await expect(total).toContainText(`${before - 7} st.`);
});

test('orders are numbered per place and day, also when they arrive together', async () => {
  const season = `nummers-${run}`;
  await admin.from('pickup_days').insert(['24/12', '31/12'].map((day) => ({ season, day, deadline: '2099-01-01' }))).throwOnError();
  const place = (p_location: string, p_day: string) => visitor().rpc('place_order', order({ p_season: season, p_location, p_day })).then((r) => r.data);
  const together = await Promise.all(Array.from({ length: 8 }, () => place('M', '24/12')));
  expect(together.sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `W24-${n}`));
  expect(await place('S', '24/12')).toBe('A24-1');
  expect(await place('M', '31/12')).toBe('W31-1');
});

test('each turkey keeps its own choice to be roasted, up to the production list', async ({ page }) => {
  // Contrast is measured on the settled page, not while something is still fading in.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/feestdagen/');
  await page.getByRole('tab', { name: /Kalkoen/ }).click();
  const add = page.getByRole('button', { name: /(Toevoegen|Nog een) ?: Gevulde kalkoen/ });
  await add.click();
  await add.click();
  await page.getByRole('button', { name: 'Meer Gevulde kalkoen 2' }).click();
  await page.getByRole('listitem').filter({ hasText: 'Gevulde kalkoen 2' }).getByRole('checkbox').check();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  await page.getByRole('button', { name: 'Afhaling kiezen' }).click();
  await page.getByRole('radio', { name: /31\/12/ }).click();
  await page.getByRole('radio', { name: /Winkel/ }).click();
  await page.getByLabel(/Naam/).fill(`Kalkoen ${run}`);
  await page.getByLabel(/Telefoon/).fill('0470 98 76 54');
  await page.getByRole('button', { name: 'Bestelling plaatsen' }).click();
  await expect(page.getByRole('dialog')).toContainText('Testbestelling bewaard');

  await signIn(page, boss);
  await page.getByRole('tab', { name: 'Productielijst' }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  const mine = page.getByRole('row', { name: new RegExp(`Kalkoen ${run}`) });
  await expect(mine).toHaveCount(2);
  await expect(mine.filter({ hasText: '4 gasten' })).toContainText('Nee');
  await expect(mine.filter({ hasText: '5 gasten' })).toContainText('Ja');
});

test('the production list has one row per order for each item, from low to high', async ({ page }) => {
  const anon = visitor();
  for (const [name, qty] of [['Negen', 9], ['Twee', 2], ['Vijf', 5]]) {
    await anon.rpc('place_order', order({ p_name: `${name} ${run}`, p_lines: [['b9', qty], ['k3', qty === 9 ? 1.5 : 1, qty === 9]] })).throwOnError();
  }
  await signIn(page, boss);
  await page.getByRole('tab', { name: 'Productielijst' }).click();
  const names = (table: RegExp) => page.getByRole('table', { name: table }).getByRole('row', { name: new RegExp(run) }).locator('td:last-child').allInnerTexts();
  await expect(page.getByRole('table', { name: /^Bijgerechten, 24 en 31 december/ })).toBeVisible();
  expect((await names(/^Bijgerechten/)).filter((n) => /^(Twee|Vijf|Negen)/.test(n))).toEqual(['Twee', 'Vijf', 'Negen'].map((n) => `${n} ${run}`));
  await expect(page.getByRole('table', { name: /^Kalkoen/ }).getByRole('row', { name: new RegExp(`Negen ${run}`) })).toContainText('Ja');

  await page.getByRole('radio', { name: '31 december' }).click();
  await expect(page.getByRole('table', { name: 'Bijgerechten, 31 december' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download als pdf' }).click();
  expect((await download).suggestedFilename()).toBe('productielijst 31 december.pdf');
});

test('orders are listed as they came in, or by pick-up time', async ({ page }) => {
  for (const [name, time] of [['Eerste', '14:00'], ['Tweede', '09:00'], ['Derde', '11:00']]) await visitor().rpc('place_order', order({ p_name: `${name} volgorde ${run}`, p_time: time })).throwOnError();
  await signIn(page, boss);
  await page.getByLabel('Zoek een bestelling').fill(`volgorde ${run}`);
  await expect(page.getByRole('article')).toHaveText([/Eerste/, /Tweede/, /Derde/]);
  await page.getByLabel('Volgorde').selectOption('Op afhaalmoment');
  await expect(page.getByRole('article')).toHaveText([/Tweede/, /Derde/, /Eerste/]);
});

test('an order with an address gets one confirmation, and the shop can send it again', async ({ page }) => {
  const anon = visitor();
  const mailed = order({ p_name: `Mail ${run}`, p_email: `klant-${run}@example.com`, p_lines: [['h8', 2]] });
  const { data: code } = await anon.rpc('place_order', mailed).throwOnError();
  const claim = () => anon.rpc('claim_mail', { p_id: mailed.p_id }).throwOnError().then((r) => r.data);
  // Only one of two requests at the same moment gets the order, so a customer never receives it twice.
  const claims = await Promise.all([claim(), claim()]);
  expect(claims.filter(Boolean)).toEqual([expect.objectContaining({ code, email: `klant-${run}@example.com`, lines: [['h8', 2]], again: false })]);
  await anon.rpc('report_mail', { p_id: mailed.p_id }).throwOnError();
  expect(await claim()).toBeNull();

  for (const p_email of ['', 'a@example.com, b@example.com', 'geen adres']) {
    const without = order({ p_email });
    await anon.rpc('place_order', without).throwOnError();
    expect((await admin.from('order_mails').select('state').eq('order_id', without.p_id).throwOnError()).data).toEqual([]);
  }
  expect((await anon.from('order_mails').select('*')).error).not.toBeNull();
  expect((await anon.rpc('send_confirmation', { p_season: 'test', p_code: code })).error).not.toBeNull();
  const other = visitor();
  await other.auth.signInWithPassword({ email: outsider, password: PASSWORD });
  expect((await other.rpc('send_confirmation', { p_season: 'test', p_code: code })).error?.message).toBe('forbidden');

  await signIn(page, boss);
  await page.getByLabel('Zoek een bestelling').fill(`Mail ${run}`);
  const row = page.getByRole('article');
  await row.locator('summary').click();
  await expect(row).toContainText('Gemaild op');
  await expect(row.getByRole('combobox')).toHaveValue('bevestigd');

  // Stands in for our mail function, which the test site does not have.
  let taken: unknown;
  await page.route('**/.netlify/functions/bestelmail', async (route) => {
    taken = await claim();
    await anon.rpc('report_mail', { p_id: mailed.p_id });
    await route.fulfill({ body: '' });
  });
  await row.getByRole('button', { name: /^Bevestiging mailen/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(`klant-${run}@example.com`);
  expect((await new AxeBuilder({ page }).include('[role=dialog]').analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  await dialog.getByRole('button', { name: 'Annuleren' }).click();
  expect(await claim()).toBeNull();
  await row.getByRole('button', { name: /^Bevestiging mailen/ }).click();
  await dialog.getByLabel(/^Extra bericht/).fill('Tot donderdag!');
  await dialog.getByRole('button', { name: 'Mail versturen' }).click();
  await expect(dialog).toContainText('De mail is verzonden naar');
  expect(taken).toMatchObject({ code, again: true, message: 'Tot donderdag!' });
  await dialog.getByRole('button', { name: 'Sluiten' }).click();
  await expect(row).toContainText('Uw bericht bij de laatste mail: Tot donderdag!');
});

test('an account outside the shop sees no orders', async ({ page }) => {
  await signIn(page, outsider);
  await expect(page.getByRole('heading', { name: 'Geen toegang' })).toBeVisible();
});

test('the shop changes an order, gets a new number when it moves, and the boss removes it', async ({ page }) => {
  const placed = await visitor().rpc('place_order', order({ p_day: '24/12', p_name: `Wijzig ${run}`, p_lines: [['s1', 1], ['k1', 6, false]] }));
  await signIn(page, boss);
  await expect(page.getByRole('contentinfo')).toHaveCount(0);
  await page.getByLabel('Zoek een bestelling').fill(`Wijzig ${run}`);
  const row = page.getByRole('article');
  await row.locator('summary').click();
  await row.getByRole('button', { name: /^Aanpassen/ }).click();

  const editor = page.getByRole('dialog');
  expect((await new AxeBuilder({ page }).include('[role=dialog]').analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  await editor.getByLabel('Afhaalplaats').selectOption('S');
  await expect(editor).toContainText('nieuw nummer');
  await editor.getByLabel(/^Consommé/).fill('2.5');
  await editor.getByLabel('Afbakken').check();
  const dishes = editor.getByRole('combobox', { name: 'Gerecht toevoegen' });
  await dishes.fill('gekaram');
  await dishes.press('Enter');
  await page.keyboard.type('7');
  await page.keyboard.press('Enter');
  await expect(dishes).toBeFocused();
  await editor.getByLabel('Opmerking voor de hele bestelling').fill('Gebeld');
  await editor.getByRole('button', { name: 'Bewaren' }).click();
  await expect(editor).toHaveCount(0);
  await expect(row).toContainText(/A24-\d+/);

  const { data } = await admin.from('orders').select('code, location, time, note, lines').eq('name', `Wijzig ${run}`).single().throwOnError();
  expect(data).toMatchObject({ location: 'S', time: '11:00', note: 'Gebeld', lines: [['s1', 2.5], ['k1', 6, true], ['b9', 7]] });
  expect(data!.code).not.toBe(placed.data);

  await row.locator('summary').click();
  await row.getByRole('button', { name: /^Verwijderen/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Bestelling verwijderen' }).click();
  // The page behind an open dialog is hidden from roles, so wait for the dialog first: it closes once the order is gone.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(row).toHaveCount(0);
  expect((await admin.from('orders').select('code').eq('name', `Wijzig ${run}`)).data).toEqual([]);
  // A number is never given to a second customer.
  const next = await visitor().rpc('place_order', order({ p_day: '24/12', p_location: 'S' }));
  expect(Number(next.data.split('-')[1])).toBeGreaterThan(Number(data!.code.split('-')[1]));
});

test('the shop enters an order itself, also after the deadline', async ({ page }) => {
  const closed = order({ p_season: `dicht-${run}`, p_day: '24/12' });
  await admin.from('pickup_days').insert({ season: `dicht-${run}`, day: '24/12', deadline: '2020-01-01' }).throwOnError();
  expect((await visitor().rpc('place_order', closed)).error?.message).toBe('order_closed');
  const db = visitor();
  await db.auth.signInWithPassword({ email: outsider, password: PASSWORD });
  expect((await db.rpc('place_order', closed)).error?.message).toBe('order_closed');
  await db.auth.signInWithPassword({ email: helper, password: PASSWORD });
  expect((await db.rpc('place_order', closed)).data).toMatch(/^W24-/);

  await signIn(page, boss);
  await page.getByRole('radio', { name: '31 december' }).click();
  await page.getByRole('button', { name: 'Bestelling toevoegen' }).click();
  const editor = page.getByRole('dialog');
  expect((await new AxeBuilder({ page }).include('[role=dialog]').analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  await expect(editor.getByLabel('Afhaaldag')).toHaveValue('31/12');
  await editor.getByLabel('Naam').fill(`Telefoon ${run}`);
  await editor.getByLabel('Telefoonnummer').fill('0470 11 22 33');
  await editor.getByLabel('Afhaalplaats').selectOption('S');
  await editor.getByLabel('Afhaaluur').selectOption('11:30');
  await editor.getByLabel('Opmerking voor de hele bestelling').fill('Gebeld');
  await editor.getByRole('button', { name: 'Bestelling toevoegen' }).click();
  await expect(editor).toContainText('minstens één gerecht');
  const dishes = editor.getByRole('combobox', { name: 'Gerecht toevoegen' });
  await dishes.click();
  await expect(editor.getByRole('option', { name: 'Consommé van bosduif' })).toBeVisible();
  await dishes.fill('zzz');
  await expect(editor).toContainText('Geen gerecht gevonden');
  await dishes.fill('GEVULDE kalkoen');
  expect((await new AxeBuilder({ page }).include('[role=dialog]').analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  // Escape closes the list, not the form.
  await dishes.press('Escape');
  await expect(editor.getByRole('listbox')).toHaveCount(0);
  await dishes.click();
  await editor.getByRole('option', { name: /^Gevulde kalkoen$/ }).click();
  await editor.getByLabel('Afbakken').check();
  await editor.getByLabel('Opmerking bij Gevulde kalkoen').fill('niet ontbeend');
  await editor.getByRole('button', { name: 'Bestelling toevoegen' }).click();
  await expect(editor).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: `van Telefoon ${run} is toegevoegd` })).toContainText(/A31-\d+/);
  await expect(page.getByRole('article').filter({ hasText: `Telefoon ${run}` })).toBeVisible();
  const { data } = await admin.from('orders').select('season, day, location, time, status, note, note_done, lines').eq('name', `Telefoon ${run}`).single().throwOnError();
  expect(data).toMatchObject({ season: 'test', day: '31/12', location: 'S', time: '11:30', status: 'bevestigd', note: 'Gebeld', note_done: true, lines: [['k1', expect.any(Number), true, 'niet ontbeend']] });
});

test('staff can change orders, but not remove them, break them or manage profiles', async ({ page }) => {
  const placed = await visitor().rpc('place_order', order());
  const db = visitor();
  const { data: login } = await db.auth.signInWithPassword({ email: helper, password: PASSWORD });
  expect((await db.from('orders').update({ note: 'ok' }).eq('code', placed.data).eq('season', 'test').select('note')).data).toEqual([{ note: 'ok' }]);
  expect((await db.from('orders').update({ lines: [] }).eq('code', placed.data).eq('season', 'test')).error?.message).toBe('invalid_lines');
  expect((await db.from('orders').delete().eq('code', placed.data).select('code')).data).toEqual([]);

  const ask = async (client: typeof db, body: object) => (await client.functions.invoke('accounts', { body })).error?.context?.status;
  const own = { id: login.user!.id, name: 'Hulp', email: helper };
  expect(await ask(db, { action: 'list' })).toBe(403);
  expect(await ask(db, { action: 'create', name: 'X', email: `x-${run}@example.com`, password: PASSWORD, role: 'baas' })).toBe(403);
  expect(await ask(db, { action: 'remove', id: own.id })).toBe(403);
  expect(await ask(db, { action: 'update', ...own, password: 'nog-een-wachtwoord', current_password: 'fout-wachtwoord' })).toBe(400);
  expect(await ask(db, { action: 'update', ...own, name: `Hulp ${run}`, role: 'baas' })).toBeUndefined();
  expect((await admin.from('staff').select('role').eq('user_id', own.id).single()).data).toEqual({ role: 'medewerker' });
  expect((await db.from('staff').update({ role: 'baas' }).eq('user_id', own.id)).error).not.toBeNull();
  expect((await db.from('staff').update({ photo: '' }).eq('user_id', bossId).select('user_id')).data).toEqual([]);
  expect((await db.from('staff').update({ photo: 'https://example.com/x.jpg' }).eq('user_id', own.id)).error).not.toBeNull();
  expect(await ask(visitor(), { action: 'list' })).toBe(403);
  const other = visitor();
  const { data: stranger } = await other.auth.signInWithPassword({ email: outsider, password: PASSWORD });
  expect(await ask(other, { action: 'update', id: stranger.user!.id, name: 'X', email: outsider })).toBe(403);
  const chief = visitor();
  const { data: bossLogin } = await chief.auth.signInWithPassword({ email: boss, password: PASSWORD });
  expect(await ask(chief, { action: 'remove', id: bossLogin.user!.id })).toBe(400);
  expect(await ask(chief, { action: 'remove', id: stranger.user!.id })).toBe(404);

  await signIn(page, helper);
  await expect(page.getByRole('link', { name: 'Bestellingen' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Profielen' })).toHaveCount(0);
});

test('visits are counted without anything about the visitor, and only the boss sees the analysis', async ({ page }) => {
  const anon = visitor();
  const visit = (patch: Record<string, unknown> = {}) => anon.rpc('count_visit', { p_test: true, p_path: '/', p_device: 'Gsm', p_source: 'Google', p_starts: true, ...patch });
  await admin.from('site_counts').delete().eq('test', true).throwOnError();
  await Promise.all(Array.from({ length: 5 }, () => visit())).then((all) => expect(all.map((r) => r.error)).toEqual([null, null, null, null, null]));
  await visit({ p_path: '/feestdagen/', p_starts: false }).throwOnError();
  await visit({ p_test: false }).throwOnError();
  for (const patch of [{ p_path: '/<b>/' }, { p_path: null }, { p_device: 'Koelkast' }, { p_source: 'https://example.com' }]) expect((await visit(patch)).error?.message).toBe('invalid_visit');

  const { data } = await admin.from('site_counts').select('kind, value, count').eq('test', true).neq('kind', 'uur').order('kind').order('value').throwOnError();
  expect(data).toEqual([{ kind: 'bron', value: 'Google', count: 5 }, { kind: 'pagina', value: '/', count: 5 }, { kind: 'pagina', value: '/feestdagen/', count: 1 }, { kind: 'toestel', value: 'Gsm', count: 5 }]);

  expect((await anon.from('site_counts').select('*')).error).not.toBeNull();
  expect((await anon.rpc('site_summary', { p_test: true, p_days: 30 })).error).not.toBeNull();
  const db = visitor();
  await db.auth.signInWithPassword({ email: helper, password: PASSWORD });
  expect(await db.from('site_counts').select('*')).toMatchObject({ error: null, data: [] });
  expect((await db.rpc('site_summary', { p_test: true, p_days: 30 })).data).toMatchObject({ since: null, totals: [], days: [] });

  await anon.rpc('place_order', order()).throwOnError();
  await anon.rpc('place_order', order({ p_day: '24/12' })).throwOnError();
  await signIn(page, boss);
  const menu = page.getByRole('button', { name: 'Analyse' });
  await page.getByLabel('Zoek een bestelling').focus();
  await menu.hover();
  await expect(page.getByRole('menuitem', { name: 'Website' })).toBeVisible();
  await page.mouse.move(700, 500, { steps: 5 });
  await expect(page.getByRole('menuitem')).toHaveCount(0);
  await expect(page.getByLabel('Zoek een bestelling')).toBeFocused();
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Website' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  // Hovering opens it, the click right after leaves it open.
  await menu.click();
  await page.getByRole('menuitem', { name: 'Website' }).click();
  await expect(page.getByText('5bezoeken')).toBeVisible();
  await expect(page.getByRole('region', { name: /^Meest bekeken/ })).toContainText('Feestdagen (bestellen) 1');
  await page.getByRole('radio', { name: '7 dagen' }).click();
  await expect(page.getByRole('figure', { name: 'Bezoeken per dag' })).toBeVisible();
  // The old figures are dimmed until those of the new period are there.
  await expect(page.locator('[aria-busy=true]')).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);

  await page.getByRole('button', { name: 'Analyse' }).click();
  await page.getByRole('menuitem', { name: 'Bestellingen' }).click();
  await expect(page.getByRole('heading', { name: 'Analyse van de bestellingen' })).toBeVisible();
  await expect(page.getByRole('region', { name: /^Populairste gerechten/ })).toBeVisible();
  await expect(page.getByRole('figure', { name: /24 december/ })).not.toHaveCount(0);
  await page.getByRole('radio', { name: '31 december' }).click();
  await expect(page.getByRole('figure', { name: /24 december/ })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);

  await page.getByRole('button', { name: /^Menu van/ }).click();
  await expect(page.getByRole('menuitem', { name: /^Naar de website/ })).toHaveAttribute('href', '/');
});

test('the boss adds, changes and removes a profile', async ({ page, browser }) => {
  const email = `nieuw-${run}@example.com`;
  await signIn(page, boss);
  await page.getByRole('link', { name: 'Profielen' }).click();
  await page.getByRole('button', { name: 'Profiel toevoegen' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Naam').fill(`Nieuw ${run}`);
  await form.getByLabel(/^E-mailadres/).fill(helper);
  await form.getByLabel('Tijdelijk wachtwoord').fill(PASSWORD);
  await form.getByRole('button', { name: 'Bewaren' }).click();
  await expect(form).toContainText('bestaat al een account');
  await form.getByLabel(/^E-mailadres/).fill(email);
  await form.getByRole('button', { name: 'Bewaren' }).click();
  const row = page.getByRole('listitem').filter({ hasText: email });
  await expect(row).toContainText('medewerker');
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);

  const colleague = await (await browser.newContext()).newPage();
  await signIn(colleague, email);
  await expect(colleague.getByRole('heading', { name: 'Feestbestellingen' })).toBeVisible();

  await row.getByRole('button', { name: /^Aanpassen/ }).click();
  await form.getByLabel('Rol').selectOption('baas');
  await form.getByRole('button', { name: 'Bewaren' }).click();
  await expect(row).toContainText('baas');

  await row.getByRole('button', { name: /^Verwijderen/ }).click();
  await form.getByRole('button', { name: 'Profiel verwijderen' }).click();
  await expect(form).toHaveCount(0);
  await expect(row).toHaveCount(0);
  await colleague.reload();
  await expect(colleague.getByRole('heading', { name: 'Feestbestellingen' })).toHaveCount(0);
});

test('everyone changes their own name, address and password', async ({ page }) => {
  const email = `verhuisd-${run}@example.com`;
  await signIn(page, helper);
  await page.getByRole('button', { name: /^Menu van/ }).click();
  await expect(page.getByRole('menuitem', { name: 'Profielen beheren' })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  await page.getByRole('menuitem', { name: 'Profiel aanpassen' }).click();
  await page.getByLabel('Foto kiezen').setInputFiles('src/assets/logo.png');
  await expect(page.getByRole('button', { name: /^Menu van/ }).locator('img')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  await page.getByLabel(/^E-mailadres/).fill(email);
  await page.getByLabel('Nieuw wachtwoord').fill(`${PASSWORD}-nieuw`);
  await page.getByRole('button', { name: 'Bewaren' }).click();
  await expect(page.getByText('Uw huidige wachtwoord klopt niet.')).toBeVisible();
  await page.getByLabel('Huidig wachtwoord').fill(PASSWORD);
  await page.getByRole('button', { name: 'Bewaren' }).click();
  await expect(page.getByText('Uw profiel is bewaard.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/^E-mailadres/)).toHaveValue(email);
  const { error } = await visitor().auth.signInWithPassword({ email, password: `${PASSWORD}-nieuw` });
  expect(error).toBeNull();
});

test('a long list stays short on screen, complete on paper, and tells what just came in', async ({ page }) => {
  await Promise.all(Array.from({ length: 60 }, (_, i) => visitor().rpc('place_order', order({ p_name: `Rij-${run} ${i}` })).throwOnError()));
  await signIn(page, boss);
  await expect(page.getByRole('article').first()).toBeVisible();
  await page.getByLabel('Zoek een bestelling').fill(`Rij-${run}`);
  await expect(page.getByRole('button', { name: /^Toon meer/ })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(50);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('rowgroup').filter({ hasText: `Rij-${run}` })).toHaveCount(60);
  await page.emulateMedia({ media: 'screen' });
  await expect(page.getByRole('rowgroup')).toHaveCount(0);
  await page.getByRole('button', { name: /^Toon meer/ }).scrollIntoViewIfNeeded();
  await expect.poll(() => page.getByRole('article').count()).toBe(60);

  await visitor().rpc('place_order', order({ p_name: `Rij-${run} laatst` })).throwOnError();
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByText('Nieuwe bestelling', { exact: true })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  await page.getByRole('button', { name: 'Bekijken' }).click();
  await expect(page.getByRole('article').first()).toContainText(/laatst.*Net binnen/);

  await page.getByRole('button', { name: /^Bevestigd/ }).click();
  await expect(page.getByText('Geen bestelling gevonden.')).toBeVisible();
  await page.getByRole('tab', { name: 'Productielijst' }).click();
  await page.getByRole('button', { name: 'Soepen' }).click();
  await expect(page.getByRole('table')).toHaveCount(1);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download als pdf' }).click();
  expect((await download).suggestedFilename()).toBe('productielijst soepen 24 en 31 december.pdf');
});

test('orders and the pick-up list print as plain lists', async ({ page }) => {
  await visitor().rpc('place_order', order({ p_name: `Druk ${run}`, p_email: 'druk@example.com', p_lines: [['b9', 3], ['k1', 6, true], ['h1', 2]] })).throwOnError();
  await signIn(page, boss);
  await page.getByRole('radio', { name: '31 december' }).click();
  await page.evaluate(() => { window.print = () => {}; });
  await page.emulateMedia({ media: 'print' });
  const slip = page.getByRole('rowgroup').filter({ hasText: `Druk ${run}` });
  await expect(slip).toContainText(/W31-\d+.*0470 12 34 56.*druk@example.com.*31\/12 om 10:00/);
  await expect(slip).toContainText('afbakken');
  await expect(slip.getByRole('listitem')).toContainText(['Bladerdeeg', 'Gevulde kalkoen', 'Gekaramelliseerd']);
  await expect(slip).toContainText('Totaal ±');
  await expect(page.getByRole('navigation')).toBeHidden();

  await page.emulateMedia({ media: 'screen' });
  await page.getByRole('button', { name: 'Afhaallijst afdrukken' }).click();
  await page.emulateMedia({ media: 'print' });
  const list = page.getByRole('table', { name: '' }).filter({ hasText: 'Afhaallijst, Winkel, donderdag 31 december' });
  const numbers = (await list.locator('tbody td:first-child').allInnerTexts()).map((n) => Number(n.split('-')[1]));
  expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
  await expect(list).toContainText(`Druk ${run}`);
  await expect(slip.first()).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(list).toHaveCount(0);
});

test('a note goes to the kitchen with its own dish, typed by the customer or placed by the shop', async ({ page }) => {
  const name = `Nota ${run}`;
  // Contrast is measured on the settled order, not while a dish is still fading in.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/feestdagen/');
  await page.getByRole('tab', { name: /Soepen/ }).click();
  await page.getByRole('button', { name: /Toevoegen/ }).first().click();
  await page.getByRole('button', { name: /^Opmerking toevoegen/ }).click();
  await page.getByLabel(/^Opmerking bij Consommé/).fill('zonder groentjes');
  await page.getByRole('tab', { name: /Kalkoen/ }).click();
  await page.getByRole('button', { name: /Toevoegen ?: Gevulde kalkoen/ }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.getByRole('button', { name: 'Afhaling kiezen' }).click();
  await page.getByRole('radio', { name: /31\/12/ }).click();
  await page.getByRole('radio', { name: /Winkel/ }).click();
  await page.getByLabel(/Naam/).fill(name);
  await page.getByLabel(/Telefoon/).fill('0470 98 76 54');
  await page.getByLabel(/^Opmerking of allergieën/).fill('Kalkoen niet ontbeend');
  await page.getByRole('button', { name: 'Bestelling plaatsen' }).click();
  await expect(page.getByRole('dialog')).toContainText('Opmerking: zonder groentjes');

  await signIn(page, boss);
  await page.getByLabel('Zoek een bestelling').fill(name);
  const row = page.getByRole('article');
  await expect(row).toContainText('Opmerking te verdelen');
  await row.locator('summary').click();
  await row.getByRole('button', { name: /^Opmerkingen/ }).click();
  const dialog = page.getByRole('dialog');
  expect((await new AxeBuilder({ page }).include('[role=dialog]').analyze()).violations.map((v) => v.id)).toEqual([]);
  await dialog.getByRole('button', { name: /Hier zetten ?: Gevulde kalkoen/ }).click();
  await dialog.getByRole('button', { name: 'Bewaren' }).click();
  await expect(row).not.toContainText('Opmerking te verdelen');

  await page.getByRole('tab', { name: 'Productielijst' }).click();
  const under = (table: RegExp) => page.getByRole('table', { name: table }).locator('tr', { hasText: name }).locator('xpath=following-sibling::tr[1]');
  await expect(under(/^Kalkoen/)).toContainText('Opmerking: Kalkoen niet ontbeend');
  await expect(under(/^Soepen/)).toContainText('Opmerking: zonder groentjes');
  const { data } = await admin.from('orders').select('lines, note_done').eq('name', name).single().throwOnError();
  expect(data).toEqual({ note_done: true, lines: [['s1', 0.5, null, 'zonder groentjes'], ['k1', 4, false, 'Kalkoen niet ontbeend']] });
});

test('one connection can only place a limited number of orders per hour', async () => {
  const ip = address();
  for (let i = 0; i < 20; i++) expect((await visitor(ip).rpc('place_order', order())).error).toBeNull();
  expect((await visitor(ip).rpc('place_order', order())).error?.message).toBe('too_many_orders');
  expect((await visitor().rpc('place_order', order())).error).toBeNull();
  expect((await visitor().rpc('place_order', order({ p_phone: 'geen nummer' }))).error?.message).toBe('invalid_phone');
});

test('the customer reads why an order is refused', async ({ page }) => {
  await page.route('**/rpc/place_order', (route) => route.fulfill({ status: 400, json: { message: 'too_many_orders' } }));
  await page.goto('/feestdagen/');
  await page.getByRole('tab', { name: /Soepen/ }).click();
  await page.getByRole('button', { name: /Toevoegen/ }).first().click();
  await page.getByRole('button', { name: 'Afhaling kiezen' }).click();
  await page.getByRole('radio', { name: /31\/12/ }).click();
  await page.getByRole('radio', { name: /Winkel/ }).click();
  await page.getByLabel(/Naam/).fill('Veel');
  await page.getByLabel(/Telefoon/).fill('0470 98 76 54');
  await page.getByRole('button', { name: 'Bestelling plaatsen' }).click();
  await expect(page.getByText(/veel bestellingen vanaf uw internetverbinding/)).toBeVisible();
});

test('with the extra code on, a password alone opens nothing, and the boss can turn it off for a lost phone', async ({ page }) => {
  const email = `code-${run}@example.com`;
  const { data: made } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  await admin.from('staff').insert({ user_id: made.user!.id, name: `Code ${run}`, role: 'baas' }).throwOnError();
  const placed = await visitor().rpc('place_order', order({ p_name: `Geheim ${run}` }));

  await signIn(page, email);
  await page.getByRole('button', { name: /^Menu van/ }).click();
  await page.getByRole('menuitem', { name: 'Profiel aanpassen' }).click();
  await page.getByRole('button', { name: 'Extra code instellen' }).click();
  await expect(page.getByRole('img', { name: 'QR-code voor de app' })).toBeVisible();
  expect(await page.getByRole('img', { name: 'QR-code voor de app' }).evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  const secret = await page.getByText(/^[A-Z2-7]{32}$/).innerText();
  await page.getByLabel('Code uit de app').fill('000000');
  await page.getByRole('button', { name: 'Aanzetten' }).click();
  await expect(page.getByText('Deze code klopt niet')).toBeVisible();
  await page.getByLabel('Code uit de app').fill(totp(secret));
  await page.getByRole('button', { name: 'Aanzetten' }).click();
  await expect(page.getByText('De extra code staat aan')).toBeVisible();

  // The database itself refuses a login without the code.
  const thief = visitor();
  await thief.auth.signInWithPassword({ email, password: PASSWORD });
  expect((await thief.from('orders').select('code')).data).toEqual([]);
  expect((await thief.from('orders').delete().eq('code', placed.data).select('code')).data).toEqual([]);
  expect((await thief.functions.invoke('accounts', { body: { action: 'list' } })).error?.context?.status).toBe(403);
  const { data: factors } = await thief.auth.mfa.listFactors();
  expect((await thief.auth.mfa.unenroll({ factorId: factors!.totp[0].id })).error).not.toBeNull();

  await page.getByRole('button', { name: /^Menu van/ }).click();
  await page.getByRole('menuitem', { name: 'Afmelden' }).click();
  await signIn(page, email);
  await expect(page.getByRole('heading', { name: 'Extra code' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.getByLabel('Code uit de app').fill(totp(secret, 1));
  await page.getByRole('button', { name: 'Verder' }).click();
  await page.getByLabel('Zoek een bestelling').fill(`Geheim ${run}`);
  await expect(page.getByRole('article')).toHaveCount(1);

  await page.getByRole('button', { name: /^Menu van/ }).click();
  await page.getByRole('menuitem', { name: 'Afmelden' }).click();
  await signIn(page, boss);
  await page.getByRole('link', { name: 'Profielen' }).click();
  const row = page.getByRole('listitem').filter({ hasText: email });
  await expect(row).toContainText('met extra code');
  await row.getByRole('button', { name: /^Extra code uitzetten/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Extra code uitzetten' }).click();
  await expect(row).not.toContainText('met extra code');
  const again = visitor();
  await again.auth.signInWithPassword({ email, password: PASSWORD });
  expect((await again.from('orders').select('code').eq('code', placed.data).eq('season', 'test')).data).toHaveLength(1);
});

test('the shop downloads a spare copy, and the history stays out of reach of the browser', async ({ page }) => {
  await signIn(page, boss);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Reservekopie downloaden' }).click();
  expect((await download).suggestedFilename()).toMatch(/^reservekopie bestellingen \d{4}-\d\d-\d\d\.csv$/);
  const db = visitor();
  await db.auth.signInWithPassword({ email: boss, password: PASSWORD });
  for (const table of ['order_history', 'order_attempts']) {
    expect((await db.schema('private').from(table).select('*')).error).not.toBeNull();
    expect((await db.from(table).select('*')).error).not.toBeNull();
  }
});
