import { Fragment, memo, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { categoryColors, NOTE_COLOR, ROAST_COLOR, type ProductionCategory } from '../../lib/production';
import { byNumber, hasOpenNote, type Order } from '../../store/orders';
import { Chips } from './Chips';
import { usePrinting } from './usePrinting';
import s from './Admin.module.css';

const paint = (id: string) => {
  const { bar, item } = categoryColors(id);
  return { '--bar': bar, '--item': item, '--yes': ROAST_COLOR, '--note': NOTE_COLOR } as CSSProperties;
};

const CategoryTable = memo(function CategoryTable({ category, scope }: { category: ProductionCategory; scope: string }) {
  const columns = category.hasRoast ? 5 : 4;
  return (
    <table className={`${s.table} ${category.hasRoast ? s.withRoast : ''}`} style={paint(category.id)} aria-label={`${category.title}, ${scope}`}>
      <thead>
        <tr className={s.category}><th scope="colgroup" colSpan={columns}><span>{category.title}</span> <span className={s.scope}>{scope}</span></th></tr>
        <tr><th scope="col" className={s.colNo}>Nr.</th><th scope="col">Hoeveelheid</th>{category.hasRoast && <th scope="col" className={s.colRoast}>Afbakken</th>}<th scope="col" className={s.colPickup}>Afhalen</th><th scope="col" className={s.colName}>Naam</th></tr>
      </thead>
      {category.items.map((item) => (
        <tbody key={item.id}>
          <tr className={s.item}><th scope="rowgroup" colSpan={columns}>{item.name}</th></tr>
          {item.rows.map((r, i) => (
            <Fragment key={i}>
            <tr className={r.note ? s.noted : undefined}>
              <td className={s.code}><b>{r.no}</b></td>
              <td>{r.quantity}</td>
              {category.hasRoast && <td>{r.roast === null ? '' : r.roast ? <mark className={s.yes}>Ja</mark> : 'Nee'}</td>}
              <td>{r.pickup}</td>
              <td>{r.name}</td>
            </tr>
            {r.note && <tr className={s.remark}><td /><td colSpan={columns - 1}><mark>Opmerking: {r.note}</mark></td></tr>}
            </Fragment>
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
});

interface Props {
  /** The orders this list is made of. */
  orders: Order[];
  categories: ProductionCategory[];
  scope: string;
  chosen: string;
  onChoose: (category: string) => void;
}

/** What the kitchen has to prepare. One table per category; on paper each starts on its own sheet. */
export function ProductionTable({ orders, categories, scope, chosen, onChoose }: Props) {
  const open = useMemo(() => orders.filter(hasOpenNote).sort(byNumber), [orders]);
  const list = chosen === 'alle' ? categories : categories.filter((c) => c.id === chosen);
  // On a busy day the list has thousands of rows. The first tables are there at once, the rest follows right behind them.
  const [ready, setReady] = useState(1);
  const printing = usePrinting();
  useEffect(() => {
    if (ready >= categories.length) return;
    const next = setTimeout(() => setReady((n) => n + 1), 30);
    return () => clearTimeout(next);
  }, [ready, categories.length]);
  if (!categories.length) return <p className={s.empty}>Niets te bereiden voor deze keuze.</p>;

  return (
    <div className={s.production}>
      {open.length > 0 && <p className={s.problem}>{open.length === 1 ? 'Een opmerking is' : `${open.length} opmerkingen zijn`} nog niet verdeeld en {open.length === 1 ? 'staat' : 'staan'} dus niet op deze lijst: {open.slice(0, 8).map((o) => o.no).join(', ')}{open.length > 8 && ` en nog ${open.length - 8}`}.</p>}
      <Chips
        label="Categorie" value={chosen} onChange={onChoose}
        chips={[{ id: 'alle', label: 'Alles' }, ...categories.map((c) => ({ id: c.id, label: c.title, dot: categoryColors(c.id).bar }))]}
      />
      {list.slice(0, printing || chosen !== 'alle' ? undefined : ready).map((category) => <CategoryTable key={category.id} category={category} scope={scope} />)}
    </div>
  );
}
