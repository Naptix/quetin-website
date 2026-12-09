import { useOrders } from '../../store/orders';
import { AdminPage } from './AdminPage';

/** The shop's order overview as one island. Must sit behind a login once orders go to a database. */
export default function BeheerApp() {
  const orders = useOrders();
  return <AdminPage store={orders} />;
}
