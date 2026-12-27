import { lazy, Suspense } from 'react';
import { BACKEND } from '../../lib/backend';
import { useDemoOrders } from '../../store/orders';
import { AdminPage } from './AdminPage';
import { Shell } from './Shell';
import s from './Admin.module.css';

const LiveAdmin = lazy(() => import('./LiveAdmin'));

function DemoAdmin() {
  const { orders, add, setStatus, save, remove, reset } = useDemoOrders();
  return (
    <Shell><AdminPage
      orders={orders}
      onAdd={async (_id, order) => add({ ...order, noteDone: true, byShop: true }, 'bevestigd')}
      onStatus={setStatus}
      onSave={save}
      onDelete={remove}
      intro="Proefversie: zo ziet de zaak elke bestelling. Verzonnen voorbeelden zijn gemarkeerd; proefbestellingen uit deze browser komen erbij."
      actions={<button type="button" className={s.linkBtn} onClick={reset}>Voorbeelden herstellen</button>}
    /></Shell>
  );
}

/** The shop's order overview as one island: behind a login with a database, sample orders without one. */
export default function BeheerApp() {
  if (!BACKEND) return <DemoAdmin />;
  return <Suspense><LiveAdmin url={BACKEND.url} publicKey={BACKEND.key} /></Suspense>;
}
