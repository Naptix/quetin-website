import type { SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import { accountsApi, type Account } from '../../store/accounts';
import { AccountForm } from './AccountForm';
import { PhotoField } from './PhotoField';
import { TwoStep } from './TwoStep';
import s from './Admin.module.css';

export function Profile({ db, account, onSaved }: { db: SupabaseClient; account: Account; onSaved: () => void }) {
  const [saved, setSaved] = useState(false);
  return (
    <div className={`container ${s.page}`}>
      <h1>Mijn profiel</h1>
      <p className="small">Uw rol is {account.role}.</p>
      <div className={s.login}>
        <PhotoField db={db} account={account} onSaved={onSaved} />
        <AccountForm
          own
          account={account}
          onSave={async (values) => {
            setSaved(false);
            await accountsApi(db).update(account.id, values);
            // A new address or password ends the current login: sign in again with the new details.
            if (values.current_password && (values.password || values.email !== account.email)) {
              await db.auth.signInWithPassword({ email: values.email, password: values.password || values.current_password });
            }
            setSaved(true);
            onSaved();
          }}
        />
        <p role="status" className={s.saved}>{saved && 'Uw profiel is bewaard.'}</p>
        <TwoStep db={db} account={account} onChanged={onSaved} />
      </div>
    </div>
  );
}
