import type { SupabaseClient } from '@supabase/supabase-js';
import { Button } from '../../components/Button';
import f from '../order/Checkout.module.css';
import { CodeField, verifyCode } from './CodeField';
import { useAction } from './Modal';
import s from './Admin.module.css';

/** The second step of signing in, for who turned on the extra code. The database asks for it too (private.is_staff). */
export function CodeStep({ db, factorId, onDone, onSignOut }: { db: SupabaseClient; factorId: string; onDone: () => void; onSignOut: () => void }) {
  const { busy, error, run } = useAction();
  return (
    <div className={`container ${s.page}`}>
      <form
        className={s.login}
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          void run(async () => { await verifyCode(db, factorId, form); onDone(); });
        }}
      >
        <h1>Extra code</h1>
        <p>Open de app met codes op uw gsm en vul de zes cijfers van Quetin beheer in.</p>
        <CodeField />
        <p className={f.err} aria-live="polite">{error}</p>
        <Button type="submit" wide disabled={busy}>{busy ? 'Even geduld' : 'Verder'}</Button>
        <p className="small">Gsm kwijt? Een baas kan uw extra code uitzetten bij Profielen.</p>
        <button type="button" className={s.linkBtn} onClick={onSignOut}>Afmelden</button>
      </form>
    </div>
  );
}
