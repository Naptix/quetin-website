import type { SupabaseClient } from '@supabase/supabase-js';
import { useId, useState, type SubmitEvent } from 'react';
import { Button } from '../../components/Button';
import f from '../order/Checkout.module.css';
import s from './Admin.module.css';

export function Login({ db }: { db: SupabaseClient }) {
  const id = useId();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    const { error: failed } = await db.auth.signInWithPassword({ email: String(form.get('email')).trim(), password: String(form.get('password')) });
    setBusy(false);
    if (failed) {
      setError(failed.code === 'invalid_credentials' ? 'Dit e-mailadres of wachtwoord klopt niet.'
        : failed.status === 429 ? 'Te veel pogingen. Wacht enkele minuten en probeer het opnieuw.' : 'Aanmelden lukt nu niet. Probeer het straks opnieuw.');
    }
  };

  return (
    <div className={`container ${s.page}`}>
      <form className={s.login} onSubmit={submit}>
        <h1>Aanmelden</h1>
        <p>Enkel voor wie bij Quetin werkt.</p>
        <label className={f.label} htmlFor={`${id}-email`}>E-mailadres</label>
        <input className={f.field} id={`${id}-email`} name="email" type="email" autoComplete="username" required />
        <label className={f.label} htmlFor={`${id}-password`}>Wachtwoord</label>
        <input className={f.field} id={`${id}-password`} name="password" type="password" autoComplete="current-password" required />
        <p className={f.err} aria-live="polite">{error}</p>
        <Button type="submit" wide disabled={busy}>{busy ? 'Even geduld' : 'Aanmelden'}</Button>
      </form>
    </div>
  );
}
