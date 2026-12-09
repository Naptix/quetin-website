import { useCallback, useState } from 'react';
import { SAMPLE_ORDERS } from '../data/sampleOrders';
import type { LocationId, PickupDay } from '../data/shop';
import type { Line } from '../lib/pricing';
import { storage } from '../lib/storage';

export const STATUSES = ['nieuw', 'bevestigd', 'klaargezet', 'afgehaald'] as const;
export type Status = (typeof STATUSES)[number];

export interface Order {
  no: string;
  name: string;
  tel: string;
  mail: string;
  date: PickupDay;
  loc: LocationId;
  time: string;
  note: string;
  lines: Line[];
  status: Status;
  sample?: boolean;
}

const KEY = 'quetin.orders.v4';

/**
 * Prototype order store in localStorage. In production this hook becomes a thin wrapper
 * around the database (e.g. Supabase) with the same shape.
 */
export function useOrders() {
  const [orders, setOrders] = useState<Order[]>(() => storage.get(KEY, SAMPLE_ORDERS));
  const commit = useCallback((next: Order[]) => {
    setOrders(next);
    storage.set(KEY, next);
  }, []);

  return {
    orders,
    add: (o: Omit<Order, 'no' | 'status'>) => {
      const fresh = storage.get<Order[]>(KEY, orders);
      const no = `Q-${1207 + fresh.filter((x) => !x.sample).length}`;
      commit([{ ...o, no, status: 'nieuw' }, ...fresh]);
      return no;
    },
    setStatus: (no: string, status: Status) => commit(orders.map((o) => (o.no === no ? { ...o, status } : o))),
    reset: () => commit(SAMPLE_ORDERS),
  };
}
