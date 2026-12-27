import { Fragment } from 'react';
import { ITEMS, MENU, type MenuItem } from '../../data/menu';
import { LOCATIONS, PICKUP_DAYS, type LocationId, type PickupDay } from '../../data/shop';
import { num } from '../../lib/format';
import { birdLabel, type Line } from '../../lib/pricing';
import type { Order } from '../../store/orders';
import s from './Admin.module.css';

interface Row { key: string; label: string; item: MenuItem; size: number; amounts: Record<string, number> }

function amount(item: MenuItem, v: number) {
  if (!v) return '';
  if (item.bird) return `${v} st.`;
  switch (item.unit) {
    case 'kg': return `${num(v)} kg`;
    case 'litre': return `${num(v)} l`;
    case 'halfLitre': return `${num(v / 2)} l`;
    case 'person': return `${v} pers.`;
    default: return `${v} st.`;
  }
}

const roast = (line: Line) => (line[2] ? 'AFBAKKEN' : 'niet afbakken');
const columnKey = (day: PickupDay, loc: LocationId) => `${day} ${loc}`;

/** What the kitchen has to prepare: totals per product, then every turkey with its order. A plain table, made to print. */
export function ProductionTable({ orders, days, locations }: { orders: Order[]; days: PickupDay[]; locations: LocationId[] }) {
  const columns = days.flatMap((day) => locations.map((loc) => ({ key: columnKey(day, loc), day, loc })));
  const rows = new Map<string, Row>();
  const birds: { order: Order; line: Line }[] = [];

  for (const o of orders) {
    for (const line of o.lines) {
      const [id, qty] = line;
      const item = ITEMS[id];
      const key = item.bird ? `${id} ${qty} ${roast(line)}` : id;
      const label = item.bird ? `${item.name} ${birdLabel(line)}, ${roast(line)}` : [item.name, item.unit === 'pack' && item.detail].filter(Boolean).join(', ');
      const row = rows.get(key) ?? { key, label, item, size: item.bird ? qty : 0, amounts: {} };
      const column = columnKey(o.date, o.loc);
      row.amounts[column] = (row.amounts[column] ?? 0) + (item.bird ? 1 : qty);
      rows.set(key, row);
      if (item.bird) birds.push({ order: o, line });
    }
  }
  if (!rows.size) return <p className={s.empty}>Niets te bereiden voor deze keuze.</p>;

  birds.sort((a, b) => a.order.date.localeCompare(b.order.date) || a.order.loc.localeCompare(b.order.loc) || a.order.no.localeCompare(b.order.no, 'nl', { numeric: true }));

  return (
    <div className={s.production}>
      <table className={s.table}>
        <caption>Aantallen per product</caption>
        <thead>
          <tr>
            <th scope="col">Product</th>
            {columns.map((c) => <th key={c.key} scope="col" className={s.n}>{c.day} <span>{c.loc === 'M' ? 'winkel' : 'afhaal\u00adpunt'}</span></th>)}
            {columns.length > 1 && <th scope="col" className={s.n}>Totaal</th>}
          </tr>
        </thead>
        <tbody>
          {MENU.map((c) => {
            const list = c.items.flatMap((item) => [...rows.values()].filter((r) => r.item.id === item.id).sort((a, b) => a.size - b.size || a.key.localeCompare(b.key)));
            if (!list.length) return null;
            return (
              <Fragment key={c.id}>
                <tr className={s.group}><th scope="colgroup" colSpan={columns.length + (columns.length > 1 ? 2 : 1)}>{c.title}</th></tr>
                {list.map((r) => (
                  <tr key={r.key}>
                    <td>{r.label}</td>
                    {columns.map((col) => <td key={col.key} className={s.n}>{amount(r.item, r.amounts[col.key] ?? 0)}</td>)}
                    {columns.length > 1 && <td className={s.n}><b>{amount(r.item, Object.values(r.amounts).reduce((a, b) => a + b, 0))}</b></td>}
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>

      {birds.length > 0 && (
        <table className={s.table}>
          <caption>Kalkoenen per bestelling</caption>
          <thead><tr><th scope="col">Nr.</th><th scope="col">Kalkoen</th><th scope="col">Af&shy;bakken</th><th scope="col">Afhalen</th><th scope="col">Naam</th></tr></thead>
          <tbody>
            {birds.map(({ order, line }, i) => (
              <tr key={i} className={line[2] ? s.roast : undefined}>
                <td className={s.code}><b>{order.no}</b></td>
                <td>{ITEMS[line[0]].name} {birdLabel(line)}</td>
                <td>{line[2] ? <b>JA</b> : 'nee'}</td>
                <td>{order.date} {order.time}</td>
                <td>{order.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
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
