import { ITEMS, TURKEY_SIZES } from '../../data/menu';
import { euro, num } from '../../lib/format';
import { isWeighed, linePrice, qtyLabel } from '../../lib/pricing';
import s from './OrderPanel.module.css';

export function OrderLine({ id, qty, onRemove }: { id: string; qty: number; onRemove?: () => void }) {
  const item = ITEMS[id];
  const turkey = item.unit === 'stuffedTurkey' ? `, ongeveer ${num(TURKEY_SIZES[qty].turkeyKg)} kg` : '';
  return (
    <div className={s.ln}>
      <div><span>{item.name}</span><span className={s.q}>{qtyLabel(item, qty)}{turkey}</span></div>
      <span className={s.v}>{isWeighed(item) ? '± ' : ''}{euro(linePrice(item, qty))}</span>
      {onRemove && <button type="button" onClick={onRemove}>Verwijderen</button>}
    </div>
  );
}
