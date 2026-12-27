import clsx from 'clsx';
import { useState } from 'react';
import { ITEMS } from '../../data/menu';
import { LOCATIONS } from '../../data/shop';
import { euro } from '../../lib/format';
import { sizeLabel, hasWeighed, orderTotal, qtyLabel } from '../../lib/pricing';
import { STATUSES, type Order, type OrderChanges, type Status } from '../../store/orders';
import { Confirm, Modal } from './Modal';
import { OrderEditor } from './OrderEditor';
import { OrdersPrint } from './PrintLists';
import s from './Admin.module.css';

interface Props {
  orders: Order[];
  /** The chosen days and place, for the heading on paper. */
  scope: string;
  onStatus: (no: string, s: Status) => void;
  onSave: (no: string, changes: OrderChanges) => Promise<void>;
  onDelete?: (no: string) => Promise<void>;
}

export function OrdersList({ orders, scope, onStatus, onSave, onDelete }: Props) {
  const [query, setQuery] = useState('');
  if (!orders.length) return <p className={s.empty}>Geen bestellingen voor deze keuze.</p>;
  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  const found = orders.filter((o) => !q || `${o.no} ${o.name}`.toLowerCase().includes(q) || (digits.length >= 3 && o.tel.replace(/\D/g, '').includes(digits)));
  const sorted = [...found].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) || a.no.localeCompare(b.no, 'nl', { numeric: true }));
  return (
    <>
    <div className={s.printOnly}><OrdersPrint orders={found} scope={scope} /></div>
    <div className={s.screenOnly}>
      <input type="search" className={s.search} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Zoek een bestelling" placeholder="Zoek op naam, telefoon of nummer" />
      {!sorted.length && <p className={s.empty}>Geen bestelling gevonden.</p>}
      {sorted.map((o) => (
        <article className={clsx(s.ord, o.status === 'geannuleerd' && s.cancelled)} key={o.no} aria-label={`Bestelling ${o.no}`}>
          <details>
            <summary>
              <span className={s.no}>{o.no}</span>
              <span><b>{o.name}</b>{o.sample && <span className={s.tag}>voorbeeld</span>}<br /><span className="small">{o.tel}</span></span>
              <span className={s.when}><b>{o.date} om {o.time}</b><br /><span className="small">{LOCATIONS[o.loc].label}, {o.lines.length} gerechten</span></span>
              <span className={s.tot}>{hasWeighed(o.lines) ? '± ' : ''}{euro(orderTotal(o.lines))}</span>
            </summary>
            <div className={s.det}>
              <ul>
                {o.lines.map((line, i) => {
                  const [id, qty, precooked] = line;
                  const item = ITEMS[id];
                  if (!item.roastable) return <li key={i}>{qtyLabel(item, qty)} {item.name}</li>;
                  return <li key={i}>{item.name}, {sizeLabel(line)}: {precooked ? <b>afbakken</b> : 'niet afbakken'}</li>;
                })}
              </ul>
              {!!o.unreadable && <p className={s.problem}>{o.unreadable} {o.unreadable === 1 ? 'gerecht staat' : 'gerechten staan'} niet meer op de kaart.</p>}
              {o.note && <p>Opmerking: {o.note}</p>}
              <p>
                Contact: <a href={`tel:${o.tel.replace(/[^\d+]/g, '')}`}>{o.tel}</a>{o.mail && <>, <a href={`mailto:${encodeURIComponent(o.mail)}`}>{o.mail}</a></>}
                {o.createdAt && <>. Besteld op {new Date(o.createdAt).toLocaleString('nl-BE', { dateStyle: 'short', timeStyle: 'short' })}</>}
              </p>
              <div className={s.rowActions}>
                <Modal wide trigger={<button type="button" className={s.linkBtn}>Aanpassen<span className="vh">: {o.no}</span></button>} title={`Bestelling ${o.no} aanpassen`}>
                  {(close) => <OrderEditor order={o} onSave={(changes) => onSave(o.no, changes)} onClose={close} />}
                </Modal>
                {onDelete && (
                  <Confirm
                    trigger={<button type="button" className={s.linkBtn}>Verwijderen<span className="vh">: {o.no}</span></button>}
                    title={`Bestelling ${o.no} verwijderen?`}
                    description={`De bestelling van ${o.name} verdwijnt voorgoed. Wilt u ze nog kunnen terugzien, kies dan de status geannuleerd.`}
                    action="Bestelling verwijderen"
                    onConfirm={() => onDelete(o.no)}
                  />
                )}
              </div>
            </div>
          </details>
          <div className={s.st}>
            <select className={clsx(o.status === 'nieuw' && s.new)} value={o.status} aria-label={`Status van ${o.no}`} onChange={(e) => onStatus(o.no, e.target.value as Status)}>
              {STATUSES.map((st) => <option key={st}>{st}</option>)}
            </select>
          </div>
        </article>
      ))}
    </div>
    </>
  );
}
