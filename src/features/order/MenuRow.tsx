import { PRECOOK_PRICE, TURKEY_SIZES, type MenuItem } from '../../data/menu';
import { euro, num } from '../../lib/format';
import { qtyLabel, unitLabel } from '../../lib/pricing';
import { useCart, type CartLine } from '../../store/cart';
import s from './MenuRow.module.css';

function Stepper({ line, item, name = item.name }: { line: CartLine; item: MenuItem; name?: string }) {
  const { step } = useCart();
  return (
    <div className={s.qty}>
      <button type="button" onClick={() => step(line.key, -1)} aria-label={`Minder ${name}`}>−</button>
      <output aria-live="polite">{qtyLabel(item, line.qty)}</output>
      <button type="button" onClick={() => step(line.key, 1)} aria-label={`Meer ${name}`}>+</button>
    </div>
  );
}

/** Every turkey is chosen on its own: its size, and whether the shop roasts it beforehand. */
function Birds({ item, birds }: { item: MenuItem; birds: CartLine[] }) {
  const { precook, remove } = useCart();
  return (
    <ul className={s.birds} aria-label={`Gekozen: ${item.name}`}>
      {birds.map((bird, i) => {
        const name = `${item.name} ${i + 1}`;
        return (
          <li key={bird.key}>
            <strong>{name}</strong>
            <Stepper line={bird} item={item} name={name} />
            <label>
              <input type="checkbox" checked={bird.precooked} onChange={(e) => precook(bird.key, e.target.checked)} />
              Vooraf laten garen (+ {euro(PRECOOK_PRICE)})
            </label>
            <button type="button" className={s.drop} onClick={() => remove(bird.key)}>Verwijderen<span className="vh">: {name}</span></button>
          </li>
        );
      })}
    </ul>
  );
}

function TurkeyGuide({ guests }: { guests: number[] }) {
  return (
    <div className={s.guide}>
      <p>Richtgewicht: kalkoen plus vulling</p>
      {Object.entries(TURKEY_SIZES).map(([n, size]) => (
        <span key={n} className={guests.includes(Number(n)) ? s.on : undefined}>
          <span>{n} gasten</span>
          <span>{num(size.turkeyKg)} kg + {size.stuffingKg * 1000} g</span>
        </span>
      ))}
    </div>
  );
}

export function MenuRow({ item }: { item: MenuItem }) {
  const { cart, add } = useCart();
  const chosen = cart.filter((l) => l.id === item.id);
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
        <div className={s.ctl}>
          {chosen.length && !item.bird ? <Stepper line={chosen[0]} item={item} /> : (
            <button type="button" className={s.add} onClick={() => add(item.id)}>
              {chosen.length ? 'Nog een' : 'Toevoegen'}<span className="vh">: {item.name}</span>
            </button>
          )}
        </div>
      </div>
      {item.bird && chosen.length > 0 && <Birds item={item} birds={chosen} />}
      {item.unit === 'stuffedTurkey' && <TurkeyGuide guests={chosen.map((l) => l.qty)} />}
    </>
  );
}
