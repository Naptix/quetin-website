import { TURKEY_SIZES, type MenuItem } from '../../data/menu';
import { euro, num } from '../../lib/format';
import { qtyLabel, unitLabel } from '../../lib/pricing';
import { useCart } from '../../store/cart';
import s from './MenuRow.module.css';

function QuantityControl({ item }: { item: MenuItem }) {
  const { cart, step } = useCart();
  const qty = cart[item.id] ?? 0;
  if (!qty) {
    return (
      <button type="button" className={s.add} onClick={() => step(item.id, 1)}>
        Toevoegen<span className="vh">: {item.name}</span>
      </button>
    );
  }
  return (
    <div className={s.qty}>
      <button type="button" onClick={() => step(item.id, -1)} aria-label={`Minder ${item.name}`}>−</button>
      <output aria-live="polite">{qtyLabel(item, qty)}</output>
      <button type="button" onClick={() => step(item.id, 1)} aria-label={`Meer ${item.name}`}>+</button>
    </div>
  );
}

function TurkeyGuide({ guests }: { guests: number }) {
  return (
    <div className={s.guide}>
      <p>Richtgewicht: kalkoen plus vulling</p>
      {Object.entries(TURKEY_SIZES).map(([n, size]) => (
        <span key={n} className={Number(n) === guests ? s.on : undefined}>
          <span>{n} gasten</span>
          <span>{num(size.turkeyKg)} kg + {size.stuffingKg * 1000} g</span>
        </span>
      ))}
    </div>
  );
}

export function MenuRow({ item }: { item: MenuItem }) {
  const { cart } = useCart();
  const sub = [item.detail, unitLabel[item.unit]].filter(Boolean).join(', ');
  return (
    <>
      <div className={s.row}>
        <div className={s.line}>
          <h3>{item.name}</h3>
          <span className={s.dots} aria-hidden="true" />
          <span className={s.price}>{euro(item.price)}</span>
        </div>
        {sub && <p className={s.detail}>{sub.charAt(0).toUpperCase() + sub.slice(1)}</p>}
        <div className={s.ctl}><QuantityControl item={item} /></div>
      </div>
      {item.unit === 'stuffedTurkey' && <TurkeyGuide guests={cart[item.id] ?? 0} />}
    </>
  );
}
