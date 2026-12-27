import clsx from 'clsx';
import { euro } from '../../lib/format';
import { hasWeighed, orderTotal } from '../../lib/pricing';
import { useCart } from '../../store/cart';
import { Button } from '../../components/Button';
import { CheckoutForm, type CheckoutValues } from './CheckoutForm';
import { OrderLine } from './OrderLine';
import s from './OrderPanel.module.css';

interface Props {
  step: 'cart' | 'checkout';
  onStep: (step: 'cart' | 'checkout') => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPlace: (v: Parameters<Parameters<typeof CheckoutForm>[0]['onSubmit']>[0]) => Promise<void>;
}

export type PlacedValues = Required<CheckoutValues>;

export function OrderPanel({ step, onStep, open, onOpenChange, onPlace }: Props) {
  const { cart, lines, note, remove } = useCart();
  const total = orderTotal(lines);
  const approx = hasWeighed(lines) ? '± ' : '';
  const count = lines.length;

  return (
    <>
      <aside data-cart className={clsx(s.panel, open && s.open)} aria-label="Uw bestelling">
        <h2>
          {step === 'cart' ? 'Uw bestelling' : 'Afhaling'}
          {count > 0 && <span key={count} className={s.count} aria-hidden="true">{count}</span>}
          <button type="button" className={s.close} onClick={() => onOpenChange(false)} aria-label="Sluiten">×</button>
        </h2>
        {step === 'cart' ? (
          <>
            {count ? cart.map((l, i) => <OrderLine key={l.key} line={lines[i]} note={l.note ?? ''} onNote={(text) => note(l.key, text)} onRemove={() => remove(l.key)} />) : <p className={s.empty}>Nog niets gekozen. Kies een rubriek en voeg toe wat u wil.</p>}
            <div className={s.sum}><span>{approx ? 'Richtprijs' : 'Totaal'}</span><strong>{approx}{euro(total)}</strong></div>
            <p className="small">{approx ? 'Vlees per kg wegen we bij het klaarzetten. ' : ''}U betaalt bij het afhalen.</p>
            <Button wide className={s.go} disabled={!count} onClick={() => onStep('checkout')}>Afhaling kiezen</Button>
          </>
        ) : (
          <CheckoutForm onBack={() => onStep('cart')} onSubmit={onPlace} />
        )}
      </aside>
      <div className={s.bar} data-cart>
        <div><span>{count ? `${count} ${count === 1 ? 'gerecht' : 'gerechten'}` : 'Nog niets gekozen'}</span><strong>{approx}{euro(total)}</strong></div>
        <Button variant="light" onClick={() => onOpenChange(true)}>Bekijk</Button>
      </div>
    </>
  );
}
