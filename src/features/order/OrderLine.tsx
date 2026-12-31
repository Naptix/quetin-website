import { useId, useState } from 'react';
import { ITEMS, TURKEY_SIZES } from '../../data/menu';
import { euro, num } from '../../lib/format';
import { isWeighed, linePrice, MAX_NOTE, qtyLabel, type Line } from '../../lib/pricing';
import s from './OrderPanel.module.css';

interface Props {
  line: Line;
  /** While the customer is still choosing: what they typed, the way to change it and to drop the dish. */
  note?: string;
  onNote?: (note: string) => void;
  onRemove?: () => void;
}

export function OrderLine({ line, note = '', onNote, onRemove }: Props) {
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [id, qty, precooked, saved] = line;
  const item = ITEMS[id];
  const turkey = item.unit === 'stuffedTurkey' ? `, ongeveer ${num(TURKEY_SIZES[qty].turkeyKg)} kg` : '';
  const writing = onNote && (open || !!note);
  return (
    <div className={s.ln}>
      <div>
        <span>{item.name}</span>
        <span className={s.q}>{qtyLabel(item, qty)}{turkey}</span>
        {item.roastable && <span className={s.q}>{precooked ? 'Vooraf gegaard' : 'Niet vooraf gegaard'}</span>}
        {!onNote && saved && <span className={s.q}>Opmerking: {saved}</span>}
      </div>
      {/* No amounts once the order is placed: customers would bring exactly that, while the scales decide at pick-up. */}
      {onNote && <span className={s.v}>{isWeighed(item) ? '± ' : ''}{euro(linePrice(line))}</span>}
      {writing && (
        <div className={s.note}>
          <label htmlFor={inputId}>Opmerking bij {item.name}</label>
          <input id={inputId} maxLength={MAX_NOTE} value={note} autoFocus={open && !note} onChange={(e) => { setOpen(true); onNote(e.target.value); }} />
        </div>
      )}
      {onNote && !writing && <button type="button" className={s.addNote} onClick={() => setOpen(true)}>Opmerking toevoegen<span className="vh">: {item.name}</span></button>}
      {onRemove && <button type="button" onClick={onRemove}>Verwijderen<span className="vh">: {item.name}</span></button>}
    </div>
  );
}
