import { ITEMS, MENU, type MenuItem } from '../../data/menu';
import { LOCATIONS, PICKUP_DAYS, type LocationId, type PickupDay } from '../../data/shop';
import { num } from '../../lib/format';
import { qtyLabel, sizeLabel, type Line } from '../../lib/pricing';
import type { Order } from '../../store/orders';
import s from './Admin.module.css';

interface Entry { order: Order; line: Line }

function total(item: MenuItem, entries: Entry[]) {
  if (item.roastable) return `${entries.length} st., waarvan ${entries.filter((e) => e.line[2]).length} afbakken`;
  const sum = entries.reduce((t, e) => t + e.line[1], 0);
  switch (item.unit) {
    case 'kg': return `${num(sum)} kg`;
    case 'litre': return `${num(sum)} l`;
    case 'halfLitre': return `${num(sum / 2)} l`;
    case 'person': return `${sum} pers.`;
    default: return `${sum} st.`;
  }
}

/** From low to high; the same quantity goes by order number. */
const byQuantity = (a: Entry, b: Entry) => a.line[1] - b.line[1] || a.order.no.localeCompare(b.order.no, 'nl', { numeric: true });

function entriesFor(item: MenuItem, orders: Order[]): Entry[] {
  return orders.flatMap((order) => order.lines.filter(([id]) => id === item.id).map((line) => ({ order, line }))).sort(byQuantity);
}

/**
 * What the kitchen has to prepare, the way the shop already works: per item one row per order.
 * One table per pick-up day and category; on paper each starts on its own sheet.
 */
export function ProductionTable({ orders, days }: { orders: Order[]; days: PickupDay[] }) {
  const sheets = days.flatMap((day) => {
    const ofDay = orders.filter((o) => o.date === day);
    return MENU.map((category) => ({
      day,
      category,
      items: category.items.map((item) => ({ item: ITEMS[item.id], entries: entriesFor(item, ofDay) })).filter((i) => i.entries.length),
    })).filter((sheet) => sheet.items.length);
  });
  if (!sheets.length) return <p className={s.empty}>Niets te bereiden voor deze keuze.</p>;

  return (
    <div className={s.production}>
      {sheets.map(({ day, category, items }) => {
        const roasting = items.some((i) => i.item.roastable);
        const columns = roasting ? 5 : 4;
        const title = `${category.title}, ${PICKUP_DAYS[day].label}`;
        return (
          <table key={`${day} ${category.id}`} className={s.table} aria-label={title}>
            <thead>
              <tr className={s.category}><th scope="colgroup" colSpan={columns}>{title}</th></tr>
              <tr><th scope="col">Nr.</th><th scope="col">Hoeveelheid</th>{roasting && <th scope="col">Afbakken</th>}<th scope="col">Uur</th><th scope="col">Naam</th></tr>
            </thead>
            {items.map(({ item, entries }) => (
              <tbody key={item.id}>
                <tr className={s.item}>
                  <th scope="rowgroup" colSpan={columns}>
                    {item.name}{item.unit === 'pack' && item.detail ? `, ${item.detail}` : ''} <span>Totaal: {total(item, entries)}</span>
                  </th>
                </tr>
                {entries.map(({ order, line }, i) => (
                  <tr key={i} className={line[2] ? s.roast : undefined}>
                    <td className={s.code}><b>{order.no}</b></td>
                    <td>{item.roastable ? sizeLabel(line) : qtyLabel(item, line[1])}</td>
                    {roasting && <td>{item.roastable && (line[2] ? <b>JA</b> : 'nee')}</td>}
                    <td>{order.time}</td>
                    <td>{order.name}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        );
      })}
    </div>
  );
}

/** Only on paper: which list this is and for which pick-up. */
export function PrintHeading({ title, days, locations }: { title: string; days: PickupDay[]; locations: LocationId[] }) {
  return (
    <p className={s.printOnly}>
      <b>{title}</b>: {days.map((d) => PICKUP_DAYS[d].label).join(' en ')}, {locations.map((l) => LOCATIONS[l].label.toLowerCase()).join(' en ')}. Afgedrukt op {new Date().toLocaleString('nl-BE', { dateStyle: 'short', timeStyle: 'short' })}.
    </p>
  );
}
