import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import { SITE_LIVE } from '../../lib/site';
import type { Account } from '../../store/accounts';
import { useLiveOrders } from '../../store/liveOrders';
import { AccountMenu } from './AccountMenu';
import { AdminPage } from './AdminPage';
import { Analysis } from './Analysis';
import { Login } from './Login';
import { Accounts } from './Accounts';
import { Profile } from './Profile';
import { Shell, type View } from './Shell';
import s from './Admin.module.css';

type Access = 'checking' | 'denied' | 'error' | Account;

const signOut = (db: SupabaseClient) => void db.auth.signOut({ scope: 'local' });

function Message({ children }: { children: React.ReactNode }) {
  return <div className={`container ${s.page}`}>{children}</div>;
}

function Orders({ db, isBoss }: { db: SupabaseClient; isBoss: boolean }) {
  const { orders, updatedAt, problem, refresh, add, setStatus, save, remove } = useLiveOrders(db);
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
      onAdd={add}
      onStatus={setStatus}
      onSave={save}
      onDelete={isBoss ? remove : undefined}
      problem={problem}
      intro={`${SITE_LIVE ? '' : 'Testbestellingen van de voorbeeldsite. '}Bijgewerkt om ${updatedAt?.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })}. Nieuwe bestellingen verschijnen vanzelf.`}
    />
  );
}

/** Asks the database whether this account belongs to the shop. The database enforces the same rule on every request. */
function StaffOnly({ db, userId, email }: { db: SupabaseClient; userId: string; email: string }) {
  const [access, setAccess] = useState<Access>('checking');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    void db.from('staff').select('name, role, photo').eq('user_id', userId).maybeSingle().then(({ data, error }) => {
      if (current) setAccess(error ? 'error' : data ? { id: userId, email, name: data.name, role: data.role, photo: data.photo } : 'denied');
    });
    return () => { current = false; };
  }, [db, userId, email, attempt]);

  if (typeof access === 'object') {
    const isBoss = access.role === 'baas';
    const views: View[] = [
      { id: 'bestellingen', label: 'Bestellingen', content: <Orders db={db} isBoss={isBoss} /> },
      ...(isBoss ? [{ id: 'analyse', label: 'Analyse', content: <Analysis db={db} /> }, { id: 'profielen', label: 'Profielen', content: <Accounts db={db} userId={userId} /> }] : []),
      { id: 'profiel', label: 'Mijn profiel', hidden: true, content: <Profile db={db} account={access} onSaved={() => setAttempt((n) => n + 1)} /> },
    ];
    return <Shell views={views} account={<AccountMenu account={access} onSignOut={() => signOut(db)} />} />;
  }
  if (access === 'checking') return <Shell><Message><p role="status">Uw toegang wordt nagekeken.</p></Message></Shell>;
  return (
    <Shell><Message>
      <h1>{access === 'denied' ? 'Geen toegang' : 'Even geen verbinding'}</h1>
      <p>{access === 'denied' ? 'Dit account mag de bestellingen niet bekijken.' : 'De database is niet bereikbaar. Controleer de internetverbinding.'}</p>
      {access === 'error' && <Button onClick={() => setAttempt((n) => n + 1)}>Opnieuw proberen</Button>}{' '}
      <Button variant="line" onClick={() => signOut(db)}>Afmelden</Button>
    </Message></Shell>
  );
}

/** The shop's overview behind a login. */
export default function LiveAdmin({ url, publicKey }: { url: string; publicKey: string }) {
  const [db] = useState(() => createClient(url, publicKey));
  const [user, setUser] = useState<{ id: string; email: string } | null>();
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_event, session) => setUser(session ? { id: session.user.id, email: session.user.email ?? '' } : null));
    return () => data.subscription.unsubscribe();
  }, [db]);

  if (user === undefined) return <Shell><Message><p role="status">Het beheer wordt geladen.</p></Message></Shell>;
  return user ? <StaffOnly key={user.id} db={db} userId={user.id} email={user.email} /> : <Shell><Login db={db} /></Shell>;
}
