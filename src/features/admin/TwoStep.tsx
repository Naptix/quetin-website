import type { SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import { Button } from '../../components/Button';
import type { Account } from '../../store/accounts';
import f from '../order/Checkout.module.css';
import d from '../order/ConfirmDialog.module.css';
import { CodeField, verifyCode } from './CodeField';
import { Confirm, useAction } from './Modal';
import s from './Admin.module.css';

const FAILED = 'Dat is niet gelukt. Controleer de internetverbinding en probeer het opnieuw.';

/** Turns the extra code at sign-in on or off for your own profile. */
export function TwoStep({ db, account, onChanged }: { db: SupabaseClient; account: Account; onChanged: () => void }) {
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string }>();
  const { busy, error, run } = useAction();

  /** Every listed factor of the wanted kind goes; an unfinished attempt would block a new one. */
  const removeFactors = async (status: 'verified' | 'unverified') => {
    const { data, error: failed } = await db.auth.mfa.listFactors();
    if (failed) throw new Error(FAILED);
    for (const factor of data.all.filter((x) => x.status === status)) {
      if ((await db.auth.mfa.unenroll({ factorId: factor.id })).error) throw new Error(FAILED);
    }
  };

  const start = () => run(async () => {
    await removeFactors('unverified');
    const { data, error: failed } = await db.auth.mfa.enroll({ factorType: 'totp', issuer: 'Quetin beheer' });
    if (failed) throw new Error(FAILED);
    setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  });

  return (
    <section>
      <h2 className={s.sub}>Extra code bij het aanmelden</h2>
      {account.code ? (
        <>
          <p role="status">De extra code staat aan. Met enkel uw wachtwoord raakt niemand binnen.</p>
          <Confirm
            trigger={<Button variant="line">Extra code uitzetten</Button>}
            title="Extra code uitzetten?"
            description="U meldt zich dan opnieuw aan met enkel uw wachtwoord."
            action="Extra code uitzetten"
            onConfirm={async () => { await removeFactors('verified'); await db.auth.refreshSession(); onChanged(); }}
          />
        </>
      ) : setup ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            void run(async () => { await verifyCode(db, setup.id, form); setSetup(undefined); onChanged(); });
          }}
        >
          <ol>
            <li>Installeer een app voor codes op uw gsm, bijvoorbeeld Google Authenticator of Microsoft Authenticator.</li>
            <li>Kies in de app om een account toe te voegen en scan deze code.</li>
            <li>Vul hieronder de zes cijfers in die de app toont.</li>
          </ol>
          <img className={s.qr} src={setup.qr} alt="QR-code voor de app" width={200} height={200} />
          <p className="small">Lukt scannen niet? Typ dan deze sleutel in de app: <span className={s.secret}>{setup.secret}</span></p>
          <CodeField />
          <p className={f.err} aria-live="polite">{error}</p>
          <div className={d.acts}>
            <Button type="submit" disabled={busy}>{busy ? 'Even geduld' : 'Aanzetten'}</Button>
            <Button variant="line" onClick={() => setSetup(undefined)}>Annuleren</Button>
          </div>
        </form>
      ) : (
        <>
          <p>Naast uw wachtwoord vraagt het beheer dan een code uit een app op uw gsm. Wie uw wachtwoord raadt, raakt zo toch niet binnen.</p>
          <p className={f.err} aria-live="polite">{error}</p>
          <Button variant="line" disabled={busy} onClick={() => void start()}>Extra code instellen</Button>
        </>
      )}
    </section>
  );
}
