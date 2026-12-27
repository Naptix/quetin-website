import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import { accountsApi, type Account } from '../../store/accounts';
import { AccountForm } from './AccountForm';
import { Confirm, Modal } from './Modal';
import { RowButton } from './RowButton';
import s from './Admin.module.css';

/** For the boss: who can open this tool, and as what. */
export function Accounts({ db, userId }: { db: SupabaseClient; userId: string }) {
  const api = useMemo(() => accountsApi(db), [db]);
  const [accounts, setAccounts] = useState<Account[]>();
  const [problem, setProblem] = useState('');
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((n) => n + 1);

  useEffect(() => {
    let current = true;
    api.list().then(
      (list) => { if (current) { setAccounts(list); setProblem(''); } },
      (error: Error) => { if (current) setProblem(error.message); },
    );
    return () => { current = false; };
  }, [api, version]);

  return (
    <div className={`container ${s.page}`}>
      <div className={s.titleRow}>
        <h1>Profielen</h1>
        <Modal trigger={<Button>Profiel toevoegen</Button>} title="Profiel toevoegen">
          {(close) => (
            <AccountForm onSave={async (values) => { await api.create(values); close(); reload(); }}>
              <Button variant="line" onClick={close}>Annuleren</Button>
            </AccountForm>
          )}
        </Modal>
      </div>
      <p className="small">Iedereen met een profiel kan zich hier aanmelden.</p>
      <div role="alert">{problem && <p className={s.problem}>{problem}</p>}</div>
      {problem && <Button variant="line" onClick={reload}>Opnieuw proberen</Button>}
      {!accounts && !problem && <p className={s.empty} role="status">De profielen worden geladen.</p>}
      {accounts && (
        <ul className={s.accounts}>
          {accounts.map((a) => (
            <li key={a.id}>
              <div><strong>{a.name || a.email}</strong>{a.id === userId && <span className={s.tag}>uzelf</span>}<br /><span className="small">{a.email}{a.code && ', met extra code'}</span></div>
              <span className={s.role} data-role={a.role}>{a.role}</span>
              <div className={s.rowActions}>
                {a.id === userId ? <a href="#profiel">Mijn profiel</a> : (
                  <>
                    <Modal trigger={<RowButton action="edit" of={a.name || a.email} />} title={`Profiel van ${a.name || a.email}`}>
                      {(close) => (
                        <AccountForm account={a} onSave={async (values) => { await api.update(a.id, values); close(); reload(); }}>
                          <Button variant="line" onClick={close}>Annuleren</Button>
                        </AccountForm>
                      )}
                    </Modal>
                    {a.code && (
                      <Confirm
                        trigger={<button type="button" className={s.linkBtn}>Extra code uitzetten<span className="vh"> van {a.name || a.email}</span></button>}
                        title={`Extra code van ${a.name || a.email} uitzetten?`}
                        description="Voor wie zijn gsm kwijt is. Aanmelden kan dan met enkel het wachtwoord, tot deze persoon de extra code opnieuw instelt."
                        action="Extra code uitzetten"
                        onConfirm={async () => { await api.resetCode(a.id); reload(); }}
                      />
                    )}
                    <Confirm
                      trigger={<RowButton action="remove" of={a.name || a.email} />}
                      title={`Profiel van ${a.name || a.email} verwijderen?`}
                      description="Deze persoon kan zich dan niet meer aanmelden. De bestellingen blijven bewaard."
                      action="Profiel verwijderen"
                      onConfirm={async () => { await api.remove(a.id); reload(); }}
                    />
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
