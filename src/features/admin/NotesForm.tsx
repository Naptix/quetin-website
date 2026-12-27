import { useId, useState } from 'react';
import { Button } from '../../components/Button';
import { ITEMS } from '../../data/menu';
import { MAX_NOTE, qtyLabel, sizeLabel, toLine } from '../../lib/pricing';
import type { Order, OrderChanges } from '../../store/orders';
import f from '../order/Checkout.module.css';
import d from '../order/ConfirmDialog.module.css';
import { useAction } from './Modal';
import s from './NotesForm.module.css';

/** The shop puts the customer's general note with the dishes it is about, so it shows up in the production list. */
export function NotesForm({ order, onSave, onClose }: { order: Order; onSave: (changes: OrderChanges) => Promise<void>; onClose: () => void }) {
  const id = useId();
  const { busy, error, run } = useAction();
  const [notes, setNotes] = useState(() => order.lines.map((line) => line[3] ?? ''));
  const set = (index: number, note: string) => setNotes((all) => all.map((n, i) => (i === index ? note : n)));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const lines = [...order.lines.map(([item, qty, precooked], i) => toLine(item, qty, precooked, notes[i])), ...(order.unreadable ?? [])];
        void run(async () => {
          await onSave({ lines, noteDone: true });
          onClose();
        });
      }}
    >
      {order.note && (
        <blockquote className={s.note}>
          <span className="small">Opmerking van de klant</span>
          <p>{order.note}</p>
        </blockquote>
      )}
      <p className={s.help}>Wat u bij een gerecht zet, staat op de productielijst bij dat gerecht.{order.note && ' Gaat de opmerking over de hele bestelling, laat de velden dan leeg en bewaar.'}</p>
      <ul className={s.lines}>
        {order.lines.map((line, i) => {
          const item = ITEMS[line[0]];
          return (
            <li key={i}>
              <label htmlFor={`${id}-${i}`}>{item.name}, {item.roastable ? sizeLabel(line) : qtyLabel(item, line[1])}</label>
              <div>
                <input className={f.field} id={`${id}-${i}`} maxLength={MAX_NOTE} value={notes[i]} onChange={(e) => set(i, e.target.value)} />
                {order.note && order.note.length <= MAX_NOTE && !notes[i] && (
                  <button type="button" onClick={() => set(i, order.note.replace(/\s+/g, ' '))}>Hier zetten<span className="vh">: {item.name}</span></button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className={f.err} aria-live="polite">{error}</p>
      <div className={d.acts}>
        <Button type="submit" disabled={busy}>{busy ? 'Even geduld' : 'Bewaren'}</Button>
        <Button variant="line" onClick={onClose}>Annuleren</Button>
      </div>
    </form>
  );
}
