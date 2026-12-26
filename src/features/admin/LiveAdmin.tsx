import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import { SITE_LIVE } from '../../lib/site';
import { useLiveOrders } from '../../store/liveOrders';
import { AdminPage } from './AdminPage';
import { Login } from './Login';
import { PasswordDialog } from './PasswordDialog';
import s from './Admin.module.css';

type Access = 'checking' | 'staff' | 'denied' | 'error';

const signOut = (db: SupabaseClient) => void db.auth.signOut({ scope: 'local' });

function Message({ children }: { children: React.ReactNode }) {
  return <div className={`container ${s.page}`}>{children}</div>;
}

function Orders({ db }: { db: SupabaseClient }) {
  const { orders, updatedAt, problem, refresh, setStatus } = useLiveOrders(db);
  if (!orders) {
    return (
      <Message>
        <p role="status">{problem || 'De bestellingen worden geladen.'}</p>
        {problem && <Button onClick={() => void refresh()}>Opnieuw proberen</Button>}
      </Message>
    );
  }
  return (
    <AdminPage
      orders={orders}
      onStatus={setStatus}
      problem={problem}
      intro={`${SITE_LIVE ? '' : 'Testbestellingen van de voorbeeldsite. '}Bijgewerkt om ${updatedAt?.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })}. Nieuwe bestellingen verschijnen vanzelf.`}
      actions={(
        <>
          <button type="button" className={s.linkBtn} onClick={() => void refresh()}>Vernieuwen</button>
          <PasswordDialog db={db} />
          <button type="button" className={s.linkBtn} onClick={() => signOut(db)}>Afmelden</button>
        </>
      )}
    />
  );
}

/** Asks the database whether this account belongs to the shop. The database enforces the same rule on every request. */
function StaffOnly({ db, userId }: { db: SupabaseClient; userId: string }) {
  const [access, setAccess] = useState<Access>('checking');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    void db.from('staff').select('user_id').eq('user_id', userId).maybeSingle().then(({ data, error }) => {
      if (current) setAccess(error ? 'error' : data ? 'staff' : 'denied');
    });
    return () => { current = false; };
  }, [db, userId, attempt]);

  if (access === 'staff') return <Orders db={db} />;
  if (access === 'checking') return <Message><p role="status">Uw toegang wordt nagekeken.</p></Message>;
  return (
    <Message>
      <h1>{access === 'denied' ? 'Geen toegang' : 'Even geen verbinding'}</h1>
      <p>{access === 'denied' ? 'Dit account mag de bestellingen niet bekijken.' : 'De database is niet bereikbaar. Controleer de internetverbinding.'}</p>
      {access === 'error' && <Button onClick={() => setAttempt((n) => n + 1)}>Opnieuw proberen</Button>}{' '}
      <Button variant="line" onClick={() => signOut(db)}>Afmelden</Button>
    </Message>
  );
}

/** The shop's overview behind a login. */
export default function LiveAdmin({ url, publicKey }: { url: string; publicKey: string }) {
  const [db] = useState(() => createClient(url, publicKey));
  const [userId, setUserId] = useState<string | null>();
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, [db]);

  if (userId === undefined) return <Message><p role="status">Het overzicht wordt geladen.</p></Message>;
  return userId ? <StaffOnly key={userId} db={db} userId={userId} /> : <Login db={db} />;
}
