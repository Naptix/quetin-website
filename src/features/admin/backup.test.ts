import { expect, it } from 'vitest';
import type { Order } from '../../store/orders';
import { backupCsv } from './backup';

const order: Order = { no: 'W24-1', name: 'Jan "Jef" Peeters', tel: '0470 12 34 56', mail: '', date: '24/12', loc: 'M', time: '10:00', note: '', status: 'nieuw', lines: [['k1', 5, true, 'niet ontbeend']] };

it('keeps text of a customer as text, never as an Excel formula', () => {
  const csv = backupCsv([{ ...order, name: '=HYPERLINK("https://example.com")', note: '@SUM(A1)' }]);
  expect(csv).toContain(`"'=HYPERLINK(""https://example.com"")"`);
  expect(csv).toContain(`"'@SUM(A1)"`);
});

it('holds the order in words and in the form the database stores', () => {
  const csv = backupCsv([order]);
  expect(csv).toContain('"Jan ""Jef"" Peeters"');
  expect(csv).toContain('Gevulde kalkoen, afbakken (niet ontbeend)');
  expect(csv).toContain('"[[""k1"",5,true,""niet ontbeend""]]"');
});
