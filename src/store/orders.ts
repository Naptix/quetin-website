import { useCallback, useState } from 'react';
import { SAMPLE_ORDERS } from '../data/sampleOrders';
import type { LocationId, PickupDay } from '../data/shop';
import type { Line } from '../lib/pricing';
import { storage } from '../lib/storage';

export const STATUSES = ['nieuw', 'bevestigd', 'klaargezet', 'afgehaald', 'geannuleerd'] as const;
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
  createdAt?: string;
  /** Lines that no longer match the menu and are left out of `lines`. */
  unreadable?: number;
}
export type NewOrder = Omit<Order, 'no' | 'status'>;

/** W24-1: the first order for the shop (winkel) on 24/12. A is the pick-up point (afhaalpunt). The database numbers real orders the same way. */
const codeFor = (loc: LocationId, date: PickupDay, n: number) => `${loc === 'M' ? 'W' : 'A'}${date.slice(0, 2)}-${n}`;

const KEY = 'quetin.orders.v5';

/** Demo order store in localStorage, used while no database is configured (see lib/backend.ts). */
export function useDemoOrders() {
  const [orders, setOrders] = useState<Order[]>(() => storage.get(KEY, SAMPLE_ORDERS));
  const commit = useCallback((next: Order[]) => {
    setOrders(next);
    storage.set(KEY, next);
  }, []);

  return {
    orders,
    add: (o: NewOrder) => {
      const fresh = storage.get<Order[]>(KEY, orders);
      const no = codeFor(o.loc, o.date, fresh.filter((x) => x.loc === o.loc && x.date === o.date).length + 1);
      commit([{ ...o, no, status: 'nieuw' }, ...fresh]);
      return no;
    },
    setStatus: (no: string, status: Status) => commit(orders.map((o) => (o.no === no ? { ...o, status } : o))),
    reset: () => commit(SAMPLE_ORDERS),
  };
}
