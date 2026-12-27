import type { SupabaseClient } from '@supabase/supabase-js';
import { useId } from 'react';
import f from '../order/Checkout.module.css';

/** The six digits from the app on someone's phone. */
export function CodeField() {
  const id = useId();
  return (
    <>
      <label className={f.label} htmlFor={id}>Code uit de app</label>
      <input className={f.field} id={id} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} title="Zes cijfers" required />
    </>
  );
}

export async function verifyCode(db: SupabaseClient, factorId: string, form: HTMLFormElement) {
  const code = String(new FormData(form).get('code')).replace(/\s/g, '');
  const { error } = await db.auth.mfa.challengeAndVerify({ factorId, code });
  if (!error) return;
  if (error.status === 429) throw new Error('Te veel pogingen. Wacht even en probeer het opnieuw.');
  throw new Error(error.code === 'mfa_verification_failed' ? 'Deze code klopt niet. Neem de nieuwste code uit de app.' : 'Dat is niet gelukt. Controleer de internetverbinding en probeer het opnieuw.');
}
