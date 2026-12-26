import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const url = process.env.TEST_SUPABASE_URL!;
const key = process.env.TEST_SUPABASE_KEY!;
const options = { auth: { persistSession: false } };
const admin = createClient(url, process.env.TEST_SUPABASE_SECRET!, options);
const visitor = () => createClient(url, key, options);

const PASSWORD = 'een-lang-testwachtwoord';
const run = randomUUID().slice(0, 8);
const boss = `baas-${run}@example.com`;
const outsider = `ander-${run}@example.com`;

const order = (patch: Record<string, unknown> = {}) => ({
  p_id: randomUUID(), p_season: '2026-2027', p_day: '31/12', p_location: 'M', p_time: '10:00',
  p_name: `Klant ${run}`, p_phone: '0470 12 34 56', p_email: '', p_note: '', p_lines: [['s1', 1.5]], ...patch,
});

test.beforeAll(async () => {
  for (const email of [boss, outsider]) {
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    if (email === boss) {
      const added = await admin.from('staff').insert({ user_id: data.user.id });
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
  expect((await other.from('orders').update({ status: 'afgehaald' }).eq('no', placed.data).select('no')).data).toEqual([]);
  expect((await other.from('staff').insert({ user_id: login.user!.id })).error).not.toBeNull();

  const owner = visitor();
  await owner.auth.signInWithPassword({ email: boss, password: PASSWORD });
  expect((await owner.from('orders').select('status').eq('no', placed.data)).data).toEqual([{ status: 'nieuw' }]);
  expect((await owner.from('orders').update({ name: 'Iemand anders' }).eq('no', placed.data)).error).not.toBeNull();
});

test('the database refuses broken and late orders, and stores a retry once', async () => {
  const anon = visitor();
  for (const lines of [[], [['s1']], [['s1', 'veel']], [['s1', 1000]], [['s1', 1], ['s1', 2]], [['<b>', 1]], null]) {
    expect((await anon.rpc('place_order', order({ p_lines: lines }))).error?.message).toBe('invalid_lines');
  }
  expect((await anon.rpc('place_order', order({ p_name: ' ' }))).error).not.toBeNull();

  const { error } = await admin.from('pickup_days').upsert({ season: `oud-${run}`, day: '31/12', deadline: '2020-12-21T23:59:00Z' });
  expect(error).toBeNull();
  expect((await anon.rpc('place_order', order({ p_season: `oud-${run}` }))).error?.message).toBe('order_closed');

  const same = order();
  const first = await anon.rpc('place_order', same);
  expect(first.error).toBeNull();
  expect((await anon.rpc('place_order', same)).data).toBe(first.data);
});

test('an order from the website reaches the boss, who can process it', async ({ page, browser }) => {
  const name = `Webklant ${run}`;
  const customer = await (await browser.newContext()).newPage();
  await customer.clock.setFixedTime('2026-12-10T10:00:00+01:00');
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
  await expect(customer.getByRole('dialog')).toContainText('Uw bestelling is ontvangen');
  await expect(customer.getByRole('dialog')).toContainText(/Q-\d+/);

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

  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.getByRole('tab', { name: 'Productielijst' }).click();
  await expect(page.getByRole('table')).toContainText('Consommé van bosduif');

  await page.getByRole('button', { name: 'Afmelden' }).click();
  await expect(page.getByRole('heading', { name: 'Aanmelden' })).toBeVisible();
  await expect(page.getByText(name)).toHaveCount(0);
});

test('a cancelled order leaves the production list and a strange line does not break the page', async ({ page }) => {
  const anon = visitor();
  const cancelled = await anon.rpc('place_order', order({ p_name: `Annulatie ${run}`, p_lines: [['h4', 7]] }));
  await anon.rpc('place_order', order({ p_name: `Vreemd ${run}`, p_lines: [['k1', 4.5], ['s1', 1]] }));
  await signIn(page, boss);
  await expect(page.getByRole('alert')).toContainText('staan nog op de kaart');
  await page.getByRole('tab', { name: 'Productielijst' }).click();
  const product = page.getByRole('row', { name: /Bolognaisehapjes/ });
  const before = (await product.count()) ? Number((await product.getByRole('cell').last().innerText()).replace(/\D/g, '')) : 0;
  expect(before).toBeGreaterThanOrEqual(7);
  await page.getByRole('tab', { name: 'Bestellingen' }).click();
  const saved = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.ok());
  await page.getByLabel(`Status van Q-${cancelled.data}`).selectOption('geannuleerd');
  await saved;
  await page.getByRole('tab', { name: 'Productielijst' }).click();
  if (before === 7) await expect(product).toHaveCount(0);
  else await expect(product.getByRole('cell').last()).toContainText(String(before - 7));
});

test('an account outside the shop sees no orders', async ({ page }) => {
  await signIn(page, outsider);
  await expect(page.getByRole('heading', { name: 'Geen toegang' })).toBeVisible();
});

test('the boss can choose a new password', async ({ page }) => {
  await signIn(page, boss);
  await page.getByRole('button', { name: 'Wachtwoord wijzigen' }).click();
  await page.getByLabel('Nieuw wachtwoord').fill(`${PASSWORD}-nieuw`);
  await page.getByRole('button', { name: 'Bewaren' }).click();
  await expect(page.getByText('Uw nieuwe wachtwoord is bewaard.')).toBeVisible();
  const { error } = await visitor().auth.signInWithPassword({ email: boss, password: `${PASSWORD}-nieuw` });
  expect(error).toBeNull();
});
