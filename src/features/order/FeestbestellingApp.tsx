import { CartProvider } from '../../store/cart';
import { useOrders } from '../../store/orders';
import { OrderSection } from './OrderSection';

/** The holiday order flow as one island: menu, cart, checkout and confirmation. */
export default function FeestbestellingApp() {
  const orders = useOrders();
  return (
    <CartProvider>
      <OrderSection placeOrder={orders.add} />
    </CartProvider>
  );
}
