import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '../../components/Button';
import { ITEMS, type MenuItem } from '../../data/menu';
import { LOCATIONS, PICKUP_DAYS, type LocationId, type PickupDay } from '../../data/shop';
import { euro } from '../../lib/format';
import { fullName, hasWeighed, isValidLine, MAX_NOTE, maxOf, minOf, orderTotal, stepOf, toLine } from '../../lib/pricing';
import type { CartLine } from '../../store/cart';
import type { NewOrder } from '../../store/orders';
import f from '../order/Checkout.module.css';
import d from '../order/ConfirmDialog.module.css';
import { DishPicker } from './DishPicker';
import { useAction } from './Modal';
import s from './OrderEditor.module.css';

const UNITS: Record<MenuItem['unit'], string> = {
  pack: '×', piece: 'stuks', litre: 'liter', halfLitre: '× ½ liter', person: 'personen', kg: 'kg', wholeBird: 'stuks', stuffedTurkey: 'gasten',
};

/** What the form starts from. A new order has no number yet, and its day and place may still have to be chosen. */
export type Draft = Omit<NewOrder, 'date' | 'loc'> & { no?: string; date: PickupDay | ''; loc: LocationId | '' };

interface Props {
  order: Draft;
  onSave: (order: NewOrder, linesChanged: boolean) => Promise<void>;
  onClose: () => void;
}

/** The shop changes an order or enters a new one, for example after a phone call. */
export function OrderEditor({ order, onSave, onClose }: Props) {
  const id = useId();
  const { busy, error, run } = useAction();
  const [date, setDate] = useState(order.date);
  const [loc, setLoc] = useState(order.loc);
  const [time, setTime] = useState(order.time);
  const nextKey = useRef(order.lines.length);
  const [rows, setRows] = useState<CartLine[]>(() => order.lines.map(([item, qty, precooked, note], i) => ({ key: String(i), id: item, qty, precooked: !!precooked, note })));
  const lines = rows.map((r) => toLine(r.id, r.qty, r.precooked, r.note));
  const changed = JSON.stringify(lines) !== JSON.stringify(order.lines);
  const slots = loc ? LOCATIONS[loc].slots : [];
  const choose = <option value="" disabled>Kies</option>;

  const change = (key: string, patch: Partial<CartLine>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const picker = useRef<HTMLInputElement>(null);
  const chosenRow = (item: MenuItem) => (item.roastable ? undefined : rows.find((r) => r.id === item.id));
  /** Adds a dish, or goes to the one that is already there, ready to type the quantity. */
  const add = (item: MenuItem) => {
    const key = chosenRow(item)?.key ?? String(nextKey.current++);
    if (!chosenRow(item)) flushSync(() => setRows((all) => [...all, { key, id: item.id, qty: minOf(item), precooked: false }]));
    (document.getElementById(`${id}-${key}`) as HTMLInputElement | null)?.select();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const text = (name: string) => String(data.get(name)).trim();
        void run(async () => {
          if (!lines.length) throw new Error(`Een bestelling heeft minstens één gerecht nodig.${order.no ? ' Wilt u ze schrappen, zet ze dan op geannuleerd.' : ''}`);
          if (changed && !lines.every(isValidLine)) throw new Error('Kijk de hoeveelheden na.');
          if (!text('name')) throw new Error('Vul een naam in.');
          if (!date || !loc || !time) throw new Error('Kies een afhaaldag, afhaalplaats en afhaaluur.');
          await onSave({ name: text('name'), tel: text('tel'), mail: text('mail'), note: text('note'), date, loc, time, lines }, changed);
          onClose();
        });
      }}
    >
      <div className={s.pair}>
        <div>
          <label className={f.label} htmlFor={`${id}-name`}>Naam</label>
          <input className={f.field} id={`${id}-name`} name="name" maxLength={120} defaultValue={order.name} required />
        </div>
        <div>
          <label className={f.label} htmlFor={`${id}-tel`}>Telefoonnummer</label>
          <input className={f.field} id={`${id}-tel`} name="tel" type="tel" minLength={9} maxLength={40} defaultValue={order.tel} required />
        </div>
      </div>
      <label className={f.label} htmlFor={`${id}-mail`}>E-mail</label>
      <input className={f.field} id={`${id}-mail`} name="mail" type="email" maxLength={200} defaultValue={order.mail} />
      <div className={s.trio}>
        <div>
          <label className={f.label} htmlFor={`${id}-day`}>Afhaaldag</label>
          <select className={f.field} id={`${id}-day`} required value={date} onChange={(e) => setDate(e.target.value as PickupDay)}>
            {!order.date && choose}
            {(Object.keys(PICKUP_DAYS) as PickupDay[]).map((day) => <option key={day}>{day}</option>)}
          </select>
        </div>
        <div>
          <label className={f.label} htmlFor={`${id}-loc`}>Afhaalplaats</label>
          <select
            className={f.field}
            id={`${id}-loc`}
            required
            value={loc}
            onChange={(e) => {
              const next = e.target.value as LocationId;
              setLoc(next);
              if (time && !LOCATIONS[next].slots.includes(time)) setTime(LOCATIONS[next].slots[0]);
            }}
          >
            {!order.loc && choose}
            {(Object.keys(LOCATIONS) as LocationId[]).map((l) => <option key={l} value={l}>{l === 'M' ? 'Winkel' : 'Afhaalpunt'}</option>)}
          </select>
        </div>
        <div>
          <label className={f.label} htmlFor={`${id}-time`}>Afhaaluur</label>
          <select className={f.field} id={`${id}-time`} required value={time} onChange={(e) => setTime(e.target.value)}>
            {!order.time && choose}
            {(!time || slots.includes(time) ? slots : [time, ...slots]).map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>
      {order.no && (date !== order.date || loc !== order.loc) && <p className="small" role="status">De bestelling krijgt een nieuw nummer, omdat de dag en de plaats in het nummer staan.</p>}

      <h3 className={s.title}>Gerechten</h3>
      {!!order.unreadable?.length && <p className={s.warn}>{order.unreadable.length === 1 ? '1 gerecht staat' : `${order.unreadable.length} gerechten staan`} niet meer op de kaart en valt weg als u de gerechten hieronder wijzigt.</p>}
      <ul className={s.lines}>
        {rows.map(({ key, id: itemId, qty, precooked, note }) => {
          const item = ITEMS[itemId];
          return (
            <li key={key}>
              <label htmlFor={`${id}-${key}`}>{fullName(item)}</label>
              <span className={s.qty}>
                <input
                  id={`${id}-${key}`} type="number" inputMode="decimal" required
                  min={minOf(item)} max={maxOf(item)} step={item.unit === 'kg' ? 0.01 : stepOf(item)}
                  value={Number.isNaN(qty) ? '' : qty}
                  onChange={(e) => change(key, { qty: e.target.valueAsNumber })}
                  onKeyDown={(e) => {
                    // Enter goes on to the next dish instead of saving a half-finished order.
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    picker.current?.focus();
                  }}
                />
                {UNITS[item.unit]}
              </span>
              {item.roastable && (
                <label className={s.roast}>
                  <input type="checkbox" checked={precooked} onChange={(e) => change(key, { precooked: e.target.checked })} /> Afbakken
                </label>
              )}
              <button type="button" className={s.drop} onClick={() => setRows((all) => all.filter((r) => r.key !== key))}>Verwijderen<span className="vh">: {item.name}</span></button>
              <input className={s.note} aria-label={`Opmerking bij ${item.name}`} placeholder="Opmerking bij dit gerecht" maxLength={MAX_NOTE} value={note ?? ''} onChange={(e) => change(key, { note: e.target.value })} />
            </li>
          );
        })}
      </ul>
      <label className={f.label} htmlFor={`${id}-add`}>Gerecht toevoegen</label>
      <DishPicker id={`${id}-add`} ref={picker} isChosen={(item) => !!chosenRow(item)} onPick={add} />

      <label className={f.label} htmlFor={`${id}-note`}>Opmerking voor de hele bestelling</label>
      <textarea className={f.field} id={`${id}-note`} name="note" maxLength={2000} rows={3} defaultValue={order.note} />

      <p className={s.total}><span>Totaal</span><strong>{hasWeighed(lines) ? '± ' : ''}{euro(orderTotal(lines.map(([i, q, p]) => [i, q || 0, p])))}</strong></p>
      <p className={f.err} aria-live="polite">{error}</p>
      <div className={d.acts}>
        <Button type="submit" disabled={busy}>{busy ? 'Even geduld' : order.no ? 'Bewaren' : 'Bestelling toevoegen'}</Button>
        <Button variant="line" onClick={onClose}>Annuleren</Button>
      </div>
    </form>
  );
}
