import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { MailOrder } from './order';
import { orderMail } from './orderMail';
import { orderSlip } from './orderSlip';

const order: MailOrder = {
  code: 'W24-7', season: '2026-2027', day: '24/12', location: 'M', time: '11:00', name: 'Şule <b>Peeters</b>', phone: '0470 12 34 56', email: 'klant@example.com',
  note: 'Allergie: noten\nGraag een tas', again: false,
  lines: [['b1', 2], ['k1', 8, true, 'niet ontbeend'], ['h8', 1]],
};
const file = (path: string) => readFileSync(path, 'base64');
const fonts = 'node_modules/@expo-google-fonts';

it('tells the customer what, when, where and how much', () => {
  const { subject, text, html } = orderMail(order, 'https://quetin.be');
  expect(subject).toBe('Uw feestbestelling W24-7 bij Quetin');
  for (const part of ['W24-7', 'donderdag 24 december om 11:00', 'Maastrichterstraat 14', 'Vooraf gegaard', 'niet ontbeend', 'Keizerlijke coquilleschelp', 'prachtig 2027']) {
    expect(text).toContain(part);
    expect(html).toContain(part);
  }
  // 2 × 5,60 + 4,8 kg × 32,95 + 10 + 4,70
  expect(text.replace(/\s/g, ' ')).toContain('± € 184,06');
  expect(text.indexOf('Keizerlijke')).toBeLessThan(text.indexOf('Aardappelgratin'));
  expect(html).toContain('hangt de prijs af van het gewicht');
  expect(html).not.toContain('<b>Peeters');
  expect(html + subject).not.toMatch(/test van de nieuwe website|undefined|NaN/);
});

it('says so when it is a test or a newer version', () => {
  const { subject, html } = orderMail({ ...order, season: 'test', again: true, lines: [['h8', 1]] }, 'https://quetin.be');
  expect(subject).toBe('[Test] Uw aangepaste feestbestelling W24-7 bij Quetin');
  expect(html).toContain('De winkel maakt deze bestelling niet klaar');
  expect(html).not.toContain('hangt de prijs af');
});

it('refuses an order it cannot read, instead of mailing a wrong one', () => {
  expect(() => orderMail({ ...order, lines: [['x9', 1]] }, '')).toThrow('niet op de kaart');
});

it('makes a slip as a pdf, also for a long order', () => {
  const assets = {
    serif: file(`${fonts}/libre-caslon-text/400Regular/LibreCaslonText_400Regular.ttf`), regular: file(`${fonts}/libre-franklin/400Regular/LibreFranklin_400Regular.ttf`),
    bold: file(`${fonts}/libre-franklin/700Bold/LibreFranklin_700Bold.ttf`), logo: file('src/assets/logo.png'),
  };
  const pages = (o: MailOrder) => orderSlip(o, assets).toString('latin1').match(/\/Type \/Page\b(?!s)/g)?.length;
  expect(pages(order)).toBe(1);
  expect(pages({ ...order, lines: Array.from({ length: 40 }, () => ['h8', 1]) })).toBe(2);
});
