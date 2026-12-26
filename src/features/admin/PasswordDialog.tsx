import * as Dialog from '@radix-ui/react-dialog';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useId, useState, type SubmitEvent } from 'react';
import { Button } from '../../components/Button';
import f from '../order/Checkout.module.css';
import d from '../order/ConfirmDialog.module.css';
import s from './Admin.module.css';

/** Lets the shop owner replace the first password, so only they know it. */
export function PasswordDialog({ db }: { db: SupabaseClient }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get('password'));
    setBusy(true);
    setError('');
    const { error: failed } = await db.auth.updateUser({ password });
    setBusy(false);
    if (!failed) setDone(true);
    else if (failed.code === 'same_password') setError('Kies een ander wachtwoord dan het huidige.');
    else if (failed.code === 'weak_password') setError('Dit wachtwoord is te zwak. Kies een langer wachtwoord.');
    else if (failed.code === 'reauthentication_needed') setError('Meld u af, meld u opnieuw aan en probeer het dan nog eens.');
    else setError('Het wachtwoord is niet gewijzigd. Probeer het opnieuw.');
  };

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { setOpen(next); setDone(false); setError(''); }}>
      <Dialog.Trigger className={s.linkBtn}>Wachtwoord wijzigen</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={d.overlay} />
        <Dialog.Content className={d.content}>
          <Dialog.Title>Wachtwoord wijzigen</Dialog.Title>
          <Dialog.Description>{done ? 'Uw nieuwe wachtwoord is bewaard.' : 'Minstens 10 tekens.'}</Dialog.Description>
          {done ? (
            <div className={d.acts}><Dialog.Close asChild><Button>Sluiten</Button></Dialog.Close></div>
          ) : (
            <form onSubmit={submit}>
              <label className={f.label} htmlFor={`${id}-new`}>Nieuw wachtwoord</label>
              <input className={f.field} id={`${id}-new`} name="password" type="password" autoComplete="new-password" minLength={10} required />
              <p className={f.err} aria-live="polite">{error}</p>
              <div className={d.acts}>
                <Button type="submit" disabled={busy}>Bewaren</Button>
                <Dialog.Close asChild><Button variant="line">Annuleren</Button></Dialog.Close>
              </div>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
