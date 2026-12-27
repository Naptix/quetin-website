import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { ITEMS } from '../data/menu';
import { byMenu, minOf, stepQty, type Line } from '../lib/pricing';
import { storage } from '../lib/storage';

/** One choice in the cart. Most dishes have one line (key = item id); every turkey has its own. */
export interface CartLine { key: string; id: string; qty: number; precooked: boolean }
type Action =
  | { type: 'add'; id: string }
  | { type: 'step'; key: string; dir: 1 | -1 }
  | { type: 'precook'; key: string; on: boolean }
  | { type: 'remove'; key: string }
  | { type: 'clear' };

const KEY = 'quetin.cart.v5';

const inOrder = (cart: CartLine[]) => [...cart].sort((a, b) => byMenu(a.id, b.id));

function reducer(cart: CartLine[], action: Action): CartLine[] {
  switch (action.type) {
    case 'add': {
      const item = ITEMS[action.id];
      if (!item) return cart;
      const next = Math.max(0, ...cart.filter((l) => l.id === item.id).map((l) => Number(l.key.split('-')[1] ?? 0))) + 1;
      return inOrder([...cart, { key: item.roastable ? `${item.id}-${next}` : item.id, id: item.id, qty: minOf(item), precooked: false }]);
    }
    case 'step':
      return cart
        .map((l) => (l.key === action.key ? { ...l, qty: stepQty(ITEMS[l.id], l.qty, action.dir) } : l))
        .filter((l) => l.qty > 0);
    case 'precook':
      return cart.map((l) => (l.key === action.key ? { ...l, precooked: action.on } : l));
    case 'remove':
      return cart.filter((l) => l.key !== action.key);
    case 'clear':
      return [];
  }
}

const toLine = (l: CartLine): Line => (ITEMS[l.id].roastable ? [l.id, l.qty, l.precooked] : [l.id, l.qty]);

interface CartApi {
  cart: CartLine[];
  lines: Line[];
  add: (id: string) => void;
  step: (key: string, dir: 1 | -1) => void;
  precook: (key: string, on: boolean) => void;
  remove: (key: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartApi | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, dispatch] = useReducer(reducer, undefined, () => inOrder(storage.get<CartLine[]>(KEY, []).filter((l) => ITEMS[l.id])));
  useEffect(() => storage.set(KEY, cart), [cart]);
  const api = useMemo<CartApi>(
    () => ({
      cart,
      lines: cart.map(toLine),
      add: (id) => dispatch({ type: 'add', id }),
      step: (key, dir) => dispatch({ type: 'step', key, dir }),
      precook: (key, on) => dispatch({ type: 'precook', key, on }),
      remove: (key) => dispatch({ type: 'remove', key }),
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
