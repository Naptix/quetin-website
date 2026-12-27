import { ITEMS } from '../../data/menu';
import { LOCATIONS } from '../../data/shop';
import { fullName, qtyLabel } from '../../lib/pricing';
import type { Order } from '../../store/orders';

/** Excel runs a cell that starts with one of these as a formula. Customers choose this text, so it must stay text. */
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

/** All orders as a table for Excel. The last column holds the dishes the way the database stores them, to put an order back exactly. */
export function backupCsv(orders: Order[]): string {
  const rows = orders.map((o) => [
    o.no, o.status, o.date, o.time, LOCATIONS[o.loc].label, o.name, o.tel, o.mail, o.note,
    o.lines.map((l) => `${qtyLabel(ITEMS[l[0]], l[1])} ${fullName(ITEMS[l[0]])}${l[2] ? ', afbakken' : ''}${l[3] ? ` (${l[3]})` : ''}`).join('\n'),
    o.createdAt ?? '', JSON.stringify([...o.lines, ...(o.unreadable ?? [])]),
  ]);
  return [['Nummer', 'Status', 'Dag', 'Uur', 'Afhaalplaats', 'Naam', 'Telefoon', 'E-mail', 'Opmerking', 'Gerechten', 'Besteld op', 'Gerechten (code)'], ...rows]
    .map((row) => row.map(cell).join(';')).join('\r\n');
}

export function downloadBackup(orders: Order[]) {
  const link = document.createElement('a');
  // The mark at the start tells Excel that accents are UTF-8.
  link.href = URL.createObjectURL(new Blob(['\ufeff', backupCsv(orders)], { type: 'text/csv;charset=utf-8' }));
  link.download = `reservekopie bestellingen ${new Date().toLocaleDateString('sv-SE')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
