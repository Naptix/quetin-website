import clsx from 'clsx';
import { useState } from 'react';
import { ITEMS } from '../../data/menu';
import { LOCATIONS } from '../../data/shop';
import { euro } from '../../lib/format';
import { sizeLabel, hasWeighed, orderTotal, qtyLabel } from '../../lib/pricing';
import { hasOpenNote, STATUSES, type Order, type OrderChanges, type Status } from '../../store/orders';
import { Confirm, Modal } from './Modal';
import { NotesForm } from './NotesForm';
import { OrderEditor } from './OrderEditor';
import { RowButton } from './RowButton';
import s from './Admin.module.css';

export interface OrderActions {
  onStatus: (no: string, s: Status) => void;
  onSave: (no: string, changes: OrderChanges) => Promise<void>;
  onDelete?: (no: string) => Promise<void>;
  onMail?: (no: string) => Promise<void>;
}

const placedAt = new Intl.DateTimeFormat('nl-BE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Whether the customer got the confirmation, so the shop knows whom to call. */
function MailState({ confirmation: c }: Pick<Order, 'confirmation'>) {
  if (c?.state === 'mislukt') return <p className={s.problem}>De bevestigingsmail is niet vertrokken. Kijk het e-mailadres na en mail ze opnieuw, of bel de klant.</p>;
  if (c?.state === 'wacht') return <p>De bevestigingsmail vertrekt zo dadelijk.</p>;
  return <p>{c?.sentAt ? `Bevestiging gemaild op ${placedAt.format(new Date(c.sentAt))}.` : 'Nog geen bevestiging gemaild.'}</p>;
}

function Details({ order: o, onSave, onDelete, onMail }: { order: Order } & Omit<OrderActions, 'onStatus'>) {
  const [mailing, setMailing] = useState(false);
  return (
    <div className={s.det}>
      <div className={s.rowActions}>
        <Modal wide trigger={<RowButton action="edit" of={o.no} />} title={`Bestelling ${o.no} aanpassen`}>
          {(close) => <OrderEditor order={o} onSave={({ lines, ...rest }, linesChanged) => onSave(o.no, { ...rest, ...(linesChanged && { lines }) })} onClose={close} />}
        </Modal>
        <Modal wide trigger={<RowButton action="note" of={o.no} />} title={`Opmerkingen bij ${o.no}`}>
          {(close) => <NotesForm order={o} onSave={(changes) => onSave(o.no, changes)} onClose={close} />}
        </Modal>
        {onMail && o.mail && o.status !== 'geannuleerd' && (
          <RowButton action="mail" of={o.no} disabled={mailing || o.confirmation?.state === 'wacht'} onClick={() => { setMailing(true); void onMail(o.no).finally(() => setMailing(false)); }} />
        )}
        {onDelete && (
          <Confirm
            trigger={<RowButton action="remove" of={o.no} />}
            title={`Bestelling ${o.no} verwijderen?`}
            description={`De bestelling van ${o.name} verdwijnt voorgoed. Wilt u ze nog kunnen terugzien, kies dan de status geannuleerd.`}
            action="Bestelling verwijderen"
            onConfirm={() => onDelete(o.no)}
          />
        )}
      </div>
      <ul>
        {o.lines.map((line, i) => {
          const [id, qty, precooked, note] = line;
          const item = ITEMS[id];
          const about = note && <mark className={s.lineNote}>{note}</mark>;
          if (!item.roastable) return <li key={i}>{qtyLabel(item, qty)} {item.name}{about}</li>;
          return <li key={i}>{item.name}, {sizeLabel(line)}: {precooked ? <b>afbakken</b> : 'niet afbakken'}{about}</li>;
        })}
      </ul>
      {!!o.unreadable?.length && <p className={s.problem}>{o.unreadable.length} {o.unreadable.length === 1 ? 'gerecht staat' : 'gerechten staan'} niet meer op de kaart.</p>}
      {o.note && <p>Opmerking: {o.note}</p>}
      <p>
        Contact: <a href={`tel:${o.tel.replace(/[^\d+]/g, '')}`}>{o.tel}</a>{o.mail && <>, <a href={`mailto:${encodeURIComponent(o.mail)}`}>{o.mail}</a></>}
        {o.createdAt && <>. Besteld op {new Date(o.createdAt).toLocaleString('nl-BE', { dateStyle: 'short', timeStyle: 'short' })}</>}
      </p>
      {onMail && o.mail && o.status !== 'geannuleerd' && <MailState confirmation={o.confirmation} />}
    </div>
  );
}

/** One order: a line with the essentials, which opens to show the rest. `fresh` came in while the page was open. */
export function OrderRow({ order: o, fresh, onStatus, ...actions }: { order: Order; fresh: boolean } & OrderActions) {
  // The contents are made the first time a row opens. With a thousand orders that is the difference between waiting and not waiting.
  const [opened, setOpened] = useState(false);
  return (
    <article className={clsx(s.ord, o.status === 'geannuleerd' && s.cancelled, fresh && s.fresh)} aria-label={`Bestelling ${o.no}`}>
      <details>
        <summary onClick={() => setOpened(true)}>
          <span className={s.no}>{o.no}</span>
          <span><b>{o.name}</b>{o.sample && <span className={s.tag}>voorbeeld</span>}{fresh && <span className={s.newTag}>Net binnen</span>}<br /><span className="small">{o.tel}{o.createdAt && `, besteld op ${placedAt.format(new Date(o.createdAt))}`}</span>{hasOpenNote(o) && <><br /><span className={s.openNote}>Opmerking te verdelen</span></>}</span>
          <span className={s.when}><b>{o.date} om {o.time}</b><br /><span className="small">{LOCATIONS[o.loc].label}, {o.lines.length} {o.lines.length === 1 ? 'gerecht' : 'gerechten'}</span></span>
          <span className={s.tot}>{hasWeighed(o.lines) ? '± ' : ''}{euro(orderTotal(o.lines))}</span>
        </summary>
        {opened && <Details order={o} {...actions} />}
      </details>
      <div className={s.st}>
        <select data-status={o.status} value={o.status} aria-label={`Status van ${o.no}`} onChange={(e) => onStatus(o.no, e.target.value as Status)}>
          {STATUSES.map((st) => <option key={st}>{st}</option>)}
        </select>
      </div>
    </article>
  );
}
