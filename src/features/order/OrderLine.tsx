import { ITEMS, TURKEY_SIZES } from '../../data/menu';
import { euro, num } from '../../lib/format';
import { isWeighed, linePrice, qtyLabel, type Line } from '../../lib/pricing';
import s from './OrderPanel.module.css';

export function OrderLine({ line, onRemove }: { line: Line; onRemove?: () => void }) {
  const [id, qty, precooked] = line;
  const item = ITEMS[id];
  const turkey = item.unit === 'stuffedTurkey' ? `, ongeveer ${num(TURKEY_SIZES[qty].turkeyKg)} kg` : '';
  return (
    <div className={s.ln}>
      <div>
        <span>{item.name}</span>
        <span className={s.q}>{qtyLabel(item, qty)}{turkey}</span>
        {item.roastable && <span className={s.q}>{precooked ? 'Vooraf gegaard' : 'Niet vooraf gegaard'}</span>}
      </div>
      <span className={s.v}>{isWeighed(item) ? '± ' : ''}{euro(linePrice(line))}</span>
      {onRemove && <button type="button" onClick={onRemove}>Verwijderen</button>}
    </div>
  );
}
