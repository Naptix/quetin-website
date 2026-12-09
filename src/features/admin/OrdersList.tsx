import clsx from 'clsx';
import { ITEMS, TURKEY_SIZES } from '../../data/menu';
import { LOCATIONS } from '../../data/shop';
import { euro, num } from '../../lib/format';
import { hasWeighed, orderTotal, qtyLabel } from '../../lib/pricing';
import { STATUSES, type Order, type Status } from '../../store/orders';
import s from './Admin.module.css';

export function OrdersList({ orders, onStatus }: { orders: Order[]; onStatus: (no: string, s: Status) => void }) {
  if (!orders.length) return <p className={s.empty}>Geen bestellingen voor deze keuze.</p>;
  const sorted = [...orders].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return (
    <div>
      {sorted.map((o) => (
        <details className={s.ord} key={o.no}>
          <summary>
            <span className={s.no}>{o.no}</span>
            <span><b>{o.name}</b>{o.sample && <span className={s.tag}>voorbeeld</span>}<br /><span className="small">{o.tel}</span></span>
            <span className={s.when}><b>{o.date} om {o.time}</b><br /><span className="small">{LOCATIONS[o.loc].label}, {o.lines.length} gerechten</span></span>
            <span className={s.tot}>{hasWeighed(o.lines) ? '± ' : ''}{euro(orderTotal(o.lines))}</span>
            <span className={s.st}>
              <select className={clsx(o.status === 'nieuw' && s.new)} value={o.status} aria-label={`Status van ${o.no}`} onClick={(e) => e.stopPropagation()} onChange={(e) => onStatus(o.no, e.target.value as Status)}>
                {STATUSES.map((st) => <option key={st}>{st}</option>)}
              </select>
            </span>
          </summary>
          <div className={s.det}>
            <ul>
              {o.lines.filter(([id]) => ITEMS[id]).map(([id, q]) => (
                <li key={id}>{qtyLabel(ITEMS[id], q)} {ITEMS[id].name}{ITEMS[id].unit === 'stuffedTurkey' ? `, ongeveer ${num(TURKEY_SIZES[q].turkeyKg)} kg` : ''}</li>
              ))}
            </ul>
            {o.note && <p>Opmerking: {o.note}</p>}
          </div>
        </details>
      ))}
    </div>
  );
}
