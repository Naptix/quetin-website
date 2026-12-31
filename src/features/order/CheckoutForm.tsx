import * as RadioGroup from '@radix-ui/react-radio-group';
import { useId, useState, type SubmitEvent } from 'react';
import { dayClosed } from '../../data/season';
import { LOCATIONS, PICKUP_DAYS, type LocationId, type PickupDay } from '../../data/shop';
import { euro } from '../../lib/format';
import { hasWeighed, orderTotal } from '../../lib/pricing';
import { isMail } from '../../lib/mail';
import { storage } from '../../lib/storage';
import { useCart } from '../../store/cart';
import { Button } from '../../components/Button';
import panel from './OrderPanel.module.css';
import s from './Checkout.module.css';

export interface CheckoutValues { date: PickupDay | ''; loc: LocationId | ''; time: string; name: string; tel: string; mail: string; note: string }
const KEY = 'quetin.checkout.v4';
const EMPTY: CheckoutValues = { date: '', loc: '', time: '', name: '', tel: '', mail: '', note: '' };

export function CheckoutForm({ onBack, onSubmit }: { onBack: () => void; onSubmit: (v: Required<CheckoutValues> & { date: PickupDay; loc: LocationId }) => Promise<void> }) {
  const { lines } = useCart();
  const [v, setV] = useState<CheckoutValues>(() => ({ ...EMPTY, ...storage.get<Partial<CheckoutValues>>(KEY, {}) }));
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [touched, setTouched] = useState(false);
  const id = useId();

  const update = (patch: Partial<CheckoutValues>) => {
    const next = { ...v, ...patch };
    if (patch.loc && !LOCATIONS[patch.loc].slots.includes(next.time)) next.time = LOCATIONS[patch.loc].slots[0];
    setV(next);
    storage.set(KEY, next);
  };

  const telOk = v.tel.replace(/\D/g, '').length >= 9;
  // Optional, but a typing mistake would mean no confirmation.
  const mailOk = !v.mail.trim() || isMail(v.mail.trim());
  const submit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);
    const missing = [!v.date && 'afhaaldag', !v.loc && 'afhaalplaats', !v.name.trim() && 'naam', !telOk && 'telefoonnummer'].filter(Boolean);
    if (missing.length || !v.date || !v.loc) return setError(`Vul nog in: ${missing.join(', ')}.`);
    if (!mailOk) return setError('Kijk uw e-mailadres na, of laat het leeg.');
    setError('');
    setSending(true);
    try {
      await onSubmit({ ...v, date: v.date, loc: v.loc, name: v.name.trim(), tel: v.tel.trim(), mail: v.mail.trim(), note: v.note.trim() });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Uw bestelling is niet verzonden. Probeer het opnieuw.');
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate data-endpoint="">
      <span className={s.legend} id={`${id}-day`}>Afhaaldag</span>
      <RadioGroup.Root className={s.group} aria-labelledby={`${id}-day`} value={v.date} onValueChange={(date) => update({ date: date as PickupDay })}>
        {(Object.keys(PICKUP_DAYS) as PickupDay[]).map((d) => {
          const closed = dayClosed(d);
          return (
            <RadioGroup.Item key={d} value={d} disabled={closed} className={s.option}>
              <strong>{d}</strong><span>{closed ? 'Afgesloten' : PICKUP_DAYS[d].occasion}</span>
            </RadioGroup.Item>
          );
        })}
      </RadioGroup.Root>

      <span className={s.legend} id={`${id}-loc`}>Afhaalplaats</span>
      <RadioGroup.Root className={s.group} aria-labelledby={`${id}-loc`} value={v.loc} onValueChange={(loc) => update({ loc: loc as LocationId })}>
        {(Object.keys(LOCATIONS) as LocationId[]).map((l) => (
          <RadioGroup.Item key={l} value={l} className={s.option}>
            <strong>{l === 'M' ? 'Winkel' : 'Singelbeekstraat'}</strong><span>{LOCATIONS[l].hours}</span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>

      <label className={s.label} htmlFor={`${id}-time`}>Afhaaluur</label>
      <select className={s.field} id={`${id}-time`} value={v.time} disabled={!v.loc} onChange={(e) => update({ time: e.target.value })}>
        {v.loc ? LOCATIONS[v.loc].slots.map((t) => <option key={t}>{t}</option>) : <option value="">Kies eerst een afhaalplaats</option>}
      </select>

      <label className={s.label} htmlFor={`${id}-name`}>Naam</label>
      <input className={s.field} id={`${id}-name`} maxLength={120} autoComplete="name" value={v.name} aria-invalid={touched && !v.name.trim()} onChange={(e) => update({ name: e.target.value })} />

      <label className={s.label} htmlFor={`${id}-tel`}>Telefoonnummer</label>
      <input className={s.field} id={`${id}-tel`} maxLength={40} type="tel" autoComplete="tel" value={v.tel} aria-invalid={touched && !telOk} onChange={(e) => update({ tel: e.target.value })} />

      <label className={s.label} htmlFor={`${id}-mail`}>E-mail, voor uw bevestiging en bestelbon</label>
      <input className={s.field} id={`${id}-mail`} maxLength={200} type="email" autoComplete="email" value={v.mail} aria-invalid={touched && !mailOk} onChange={(e) => update({ mail: e.target.value })} />

      <label className={s.label} htmlFor={`${id}-note`}>Opmerking of allergieën, voor de hele bestelling</label>
      <textarea className={s.field} id={`${id}-note`} maxLength={2000} rows={3} value={v.note} aria-describedby={`${id}-noteHint`} onChange={(e) => update({ note: e.target.value })} />
      <p className="small" id={`${id}-noteHint`}>Gaat het over één gerecht? Zet het dan bij dat gerecht in uw bestelling.</p>

      <div className={panel.sum}><span>Te betalen bij afhalen</span><strong>{hasWeighed(lines) ? '± ' : ''}{euro(orderTotal(lines))}</strong></div>
      <p className={s.err} aria-live="polite">{error}</p>
      <Button type="submit" wide disabled={sending}>{sending ? 'Even geduld' : 'Bestelling plaatsen'}</Button>
      <Button variant="line" wide className={s.back} disabled={sending} onClick={onBack}>Terug naar uw bestelling</Button>
    </form>
  );
}
