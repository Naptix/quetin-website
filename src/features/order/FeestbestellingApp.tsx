import { CartProvider } from '../../store/cart';
import { BACKEND } from '../../lib/backend';
import { useDemoOrders, type NewOrder } from '../../store/orders';
import { placeOrder } from '../../store/placeOrder';
import { OrderSection } from './OrderSection';

/** The holiday order flow as one island: menu, cart, checkout and confirmation. */
export default function FeestbestellingApp() {
  const demo = useDemoOrders();
  const place = async (id: string, order: NewOrder) => (BACKEND ? placeOrder(BACKEND, id, order) : demo.add(order));
  return (
    <CartProvider>
      <OrderSection placeOrder={place} />
    </CartProvider>
  );
}
