import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { ITEMS } from '../data/menu';
import { stepQty, type Line } from '../lib/pricing';
import { storage } from '../lib/storage';

type Cart = Record<string, number>;
type Action = { type: 'step'; id: string; dir: 1 | -1 } | { type: 'remove'; id: string } | { type: 'clear' };

const KEY = 'quetin.cart.v4';

function reducer(cart: Cart, action: Action): Cart {
  switch (action.type) {
    case 'step': {
      const item = ITEMS[action.id];
      if (!item) return cart;
      const qty = stepQty(item, cart[action.id] ?? 0, action.dir);
      const next = { ...cart };
      if (qty) next[action.id] = qty;
      else delete next[action.id];
      return next;
    }
    case 'remove': {
      const next = { ...cart };
      delete next[action.id];
      return next;
    }
    case 'clear':
      return {};
  }
}

interface CartApi {
  cart: Cart;
  lines: Line[];
  step: (id: string, dir: 1 | -1) => void;
  remove: (id: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartApi | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, dispatch] = useReducer(reducer, undefined, () => storage.get<Cart>(KEY, {}));
  useEffect(() => storage.set(KEY, cart), [cart]);
  const api = useMemo<CartApi>(
    () => ({
      cart,
      lines: Object.entries(cart).filter(([id]) => ITEMS[id]),
      step: (id, dir) => dispatch({ type: 'step', id, dir }),
      remove: (id) => dispatch({ type: 'remove', id }),
      clear: () => dispatch({ type: 'clear' }),
    }),
    [cart],
  );
  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
