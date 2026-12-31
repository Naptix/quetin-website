import { useCallback, useMemo, useState } from 'react';
import { num } from '../../lib/format';
import { byPickup, byPlaced, hasOpenNote, STATUSES, type Order, type Status } from '../../store/orders';
import { Chips } from './Chips';
import { OrderRow, type OrderActions } from './OrderRow';
import { OrdersPrint } from './PrintLists';
import { usePrinting } from './usePrinting';
import s from './Admin.module.css';

const SORTS = {
  besteld: { label: 'Eerst besteld bovenaan', compare: byPlaced },
  laatst: { label: 'Laatst besteld bovenaan', compare: (a: Order, b: Order) => byPlaced(b, a) },
  afhalen: { label: 'Op afhaalmoment', compare: byPickup },
};
export type Sort = keyof typeof SORTS;

const STATUS_DOTS: Record<Status, string> = { nieuw: '#d97706', bevestigd: '#2563eb', klaargezet: '#7c3aed', afgehaald: '#15803d', geannuleerd: '#9097a1' };
/** Rows on screen at first; more follow while scrolling. */
const PAGE = 50;

/** Shows more rows as soon as the end of the list comes near. The button does the same for whoever does not scroll. */
function More({ left, onMore }: { left: number; onMore: () => void }) {
  const near = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) onMore(); }, { rootMargin: '800px' });
    watch.observe(el);
    return () => watch.disconnect();
  }, [onMore]);
  return <button type="button" ref={near} className={s.more} onClick={onMore}>Toon meer ({num(left)})</button>;
}

interface Props extends OrderActions {
  orders: Order[];
  /** The chosen days and place, for the heading on paper. */
  scope: string;
  /** Orders that came in while the page was open. */
  fresh: string[];
  sort: Sort;
  onSort: (sort: Sort) => void;
}

export function OrdersList({ orders, scope, fresh, sort, onSort, onStatus, onSave, onDelete, onMail }: Props) {
  const [query, setQuery] = useState('');
  const [onlyNotes, setOnlyNotes] = useState(false);
  const [status, setStatus] = useState<'alle' | Status>('alle');
  const [shown, setShown] = useState({ of: '', count: PAGE });
  const printing = usePrinting();
  const q = query.trim().toLowerCase();
  const openNotes = useMemo(() => orders.filter(hasOpenNote).length, [orders]);
  const sorted = useMemo(() => {
    const digits = q.replace(/\D/g, '');
    return orders
      // Leaves the filter by itself once the last note is handled.
      .filter((o) => (!onlyNotes || !openNotes || hasOpenNote(o)) && (status === 'alle' || o.status === status)
        && (!q || `${o.no} ${o.name}`.toLowerCase().includes(q) || (digits.length >= 3 && o.tel.replace(/\D/g, '').includes(digits))))
      .sort(SORTS[sort].compare);
  }, [orders, q, onlyNotes, openNotes, status, sort]);

  // Another choice starts at the top again.
  const choice = [scope, q, onlyNotes, status, sort].join('|');
  const count = shown.of === choice ? shown.count : PAGE;

  if (!orders.length) return <p className={s.empty}>Geen bestellingen voor deze keuze.</p>;
  return (
    <>
    {printing && <div className={s.printOnly}><OrdersPrint orders={sorted} scope={scope} /></div>}
    <div className={s.screenOnly}>
      <div className={s.listTools}>
        <input type="search" className={s.search} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Zoek een bestelling" placeholder="Zoek op naam, telefoon of nummer" />
        {openNotes > 0 && <button type="button" className={s.noteFilter} aria-pressed={onlyNotes} onClick={() => setOnlyNotes(!onlyNotes)}>Opmerkingen te verdelen ({openNotes})</button>}
        <label className={s.sort}>Volgorde
          <select value={sort} onChange={(e) => onSort(e.target.value as Sort)}>
            {Object.entries(SORTS).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      </div>
      <Chips
        label="Status" value={status} onChange={setStatus}
        chips={[{ id: 'alle', label: 'Alle', count: orders.length }, ...STATUSES.map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1), count: orders.filter((o) => o.status === id).length, dot: STATUS_DOTS[id] }))]}
      />
      <p className="vh" role="status">{q || status !== 'alle' || onlyNotes ? `${sorted.length} gevonden` : ''}</p>
      {!sorted.length && <p className={s.empty}>Geen bestelling gevonden.</p>}
      <div className={s.rows}>
        {sorted.slice(0, count).map((o) => <OrderRow key={o.no} order={o} fresh={fresh.includes(o.no)} onStatus={onStatus} onSave={onSave} onDelete={onDelete} onMail={onMail} />)}
      </div>
      {count < sorted.length && <More key={choice + count} left={sorted.length - count} onMore={() => setShown({ of: choice, count: count + PAGE })} />}
    </div>
    </>
  );
}
