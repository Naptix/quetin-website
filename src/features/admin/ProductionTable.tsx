import { Fragment } from 'react';
import { ITEMS, MENU, TURKEY_SIZES, type MenuItem } from '../../data/menu';
import type { PickupDay } from '../../data/shop';
import { num } from '../../lib/format';
import { isWeighed } from '../../lib/pricing';
import type { Order } from '../../store/orders';
import s from './Admin.module.css';

interface Row { item: MenuItem & { categoryId: string }; guests: number; total: number; byDay: Record<PickupDay, number> }

function amount(row: Row, v: number) {
  if (!v) return '';
  const { unit } = row.item;
  if (unit === 'stuffedTurkey') return `${v} st.`;
  if (isWeighed(row.item)) return `${num(v)} kg`;
  if (unit === 'litre') return `${num(v)} l`;
  if (unit === 'halfLitre') return `${num(v / 2)} l`;
  if (unit === 'person') return `${v} pers.`;
  return `${v} ×`;
}

/** Totals per product and pick-up day: what the kitchen has to prepare. */
export function ProductionTable({ orders }: { orders: Order[] }) {
  const rows = new Map<string, Row>();
  for (const o of orders) {
    for (const [id, q] of o.lines) {
      const item = ITEMS[id];
      if (!item) continue;
      const turkey = item.unit === 'stuffedTurkey';
      const key = turkey ? `${id}-${q}` : id;
      const row = rows.get(key) ?? { item, guests: turkey ? q : 0, total: 0, byDay: { '24/12': 0, '31/12': 0 } };
      const add = turkey ? 1 : q;
      row.total += add;
      row.byDay[o.date] += add;
      rows.set(key, row);
    }
  }
  if (!rows.size) return <p className={s.empty}>Niets te bereiden voor deze keuze.</p>;

  return (
    <table className={s.table}>
      <thead><tr><th scope="col">Product</th><th scope="col" className={s.n}>24 dec</th><th scope="col" className={s.n}>31 dec</th><th scope="col" className={s.n}>Totaal</th></tr></thead>
      <tbody>
        {MENU.map((c) => {
          const list = [...rows.values()].filter((r) => r.item.categoryId === c.id).sort((a, b) => a.guests - b.guests);
          if (!list.length) return null;
          return (
            <Fragment key={c.id}>
              <tr className={s.group}><td colSpan={4}>{c.title}</td></tr>
              {list.map((r) => (
                <tr key={r.item.id + r.guests}>
                  <td>
                    {r.item.name}
                    {r.guests ? ` voor ${r.guests} gasten (${num(TURKEY_SIZES[r.guests].turkeyKg)} kg + ${TURKEY_SIZES[r.guests].stuffingKg * 1000} g vulling)` : ''}
                    {r.item.detail && r.item.unit === 'pack' ? `, ${r.item.detail}` : ''}
                  </td>
                  <td className={s.n}>{amount(r, r.byDay['24/12'])}</td>
                  <td className={s.n}>{amount(r, r.byDay['31/12'])}</td>
                  <td className={s.n}><b>{amount(r, r.total)}</b></td>
                </tr>
              ))}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
