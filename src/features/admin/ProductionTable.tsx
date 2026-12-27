import type { CSSProperties } from 'react';
import type { LocationId, PickupDay } from '../../data/shop';
import { categoryColors, productionList, ROAST_COLORS, scopeLabel } from '../../lib/production';
import type { Order } from '../../store/orders';
import s from './Admin.module.css';

const paint = (id: string) => {
  const { bar, item, total } = categoryColors(id);
  return { '--bar': bar, '--item': item, '--total': total, '--yes': ROAST_COLORS.yes, '--no': ROAST_COLORS.no } as CSSProperties;
};

/** What the kitchen has to prepare. One table per category; on paper each starts on its own sheet. */
export function ProductionTable({ orders, days, locations }: { orders: Order[]; days: PickupDay[]; locations: LocationId[] }) {
  const categories = productionList(orders);
  const scope = scopeLabel(days, locations);
  if (!categories.length) return <p className={s.empty}>Niets te bereiden voor deze keuze.</p>;

  return (
    <div className={s.production}>
      {categories.map((category) => {
        const columns = category.hasRoast ? 5 : 4;
        return (
          <table key={category.id} className={`${s.table} ${category.hasRoast ? s.withRoast : ''}`} style={paint(category.id)} aria-label={`${category.title}, ${scope}`}>
            <thead>
              <tr className={s.category}><th scope="colgroup" colSpan={columns}><span>{category.title}</span> <span className={s.scope}>{scope}</span></th></tr>
              <tr><th scope="col" className={s.colNo}>Nr.</th><th scope="col">Hoeveelheid</th>{category.hasRoast && <th scope="col" className={s.colRoast}>Afbakken</th>}<th scope="col" className={s.colPickup}>Afhalen</th><th scope="col" className={s.colName}>Naam</th></tr>
            </thead>
            {category.items.map((item) => (
              <tbody key={item.id}>
                <tr className={s.item}><th scope="rowgroup" colSpan={columns}>{item.name}</th></tr>
                {item.rows.map((r, i) => (
                  <tr key={i}>
                    <td className={s.code}><b>{r.no}</b></td>
                    <td>{r.quantity}</td>
                    {category.hasRoast && <td className={r.roast === null ? undefined : r.roast ? s.yes : s.not}>{r.roast === null ? '' : r.roast ? 'Ja' : 'Nee'}</td>}
                    <td>{r.pickup}</td>
                    <td>{r.name}</td>
                  </tr>
                ))}
                <tr className={s.total}>
                  <th scope="row">Totaal</th>
                  <td colSpan={category.hasRoast ? 1 : columns - 1}>{item.total}</td>
                  {category.hasRoast && <td colSpan={3}>{item.roastTotal}</td>}
                </tr>
              </tbody>
            ))}
          </table>
        );
      })}
    </div>
  );
}
