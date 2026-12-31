import { useCallback, useState } from 'react';
import { SAMPLE_ORDERS } from '../data/sampleOrders';
import type { LocationId, PickupDay } from '../data/shop';
import { inMenuOrder, type Line } from '../lib/pricing';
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
  unreadable?: Line[];
  /** The shop has read the general note and put it with the dishes it is about. */
  noteDone?: boolean;
  /** Entered by the shop instead of ordered online. */
  byShop?: boolean;
  /** The confirmation by e-mail. Left out when none was ever asked for. */
  confirmation?: { state: 'wacht' | 'verzonden' | 'mislukt'; sentAt: string | null; message: string };
}
export type NewOrder = Omit<Order, 'no' | 'status'>;
/** What the shop can change afterwards. Whatever is left out stays as it is. */
export type OrderChanges = Partial<Pick<Order, 'name' | 'tel' | 'mail' | 'date' | 'loc' | 'time' | 'note' | 'noteDone' | 'lines'>>;

export const hasOpenNote = (o: Order) => !!o.note && !o.noteDone && o.status !== 'geannuleerd';

/** Per day, then by number: A24-2 before A24-10. */
export const byNumber = (a: Order, b: Order) => a.date.localeCompare(b.date) || a.no.localeCompare(b.no, 'nl', { numeric: true });

/** The order in which they were placed, first one first. */
export const byPlaced = (a: Order, b: Order) => (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
/** The order in which they are picked up. */
export const byPickup = (a: Order, b: Order) => (a.date + a.time).localeCompare(b.date + b.time) || byNumber(a, b);

/** W24-1: the first order for the shop (winkel) on 24/12. A is the pick-up point (afhaalpunt). The database numbers real orders the same way. */
const codeFor = (loc: LocationId, date: PickupDay, n: number) => `${loc === 'M' ? 'W' : 'A'}${date.slice(0, 2)}-${n}`;

const nextNo = (orders: Order[], loc: LocationId, date: PickupDay) =>
  codeFor(loc, date, Math.max(0, ...orders.filter((o) => o.loc === loc && o.date === date).map((o) => Number(o.no.split('-')[1]))) + 1);

const KEY = 'quetin.orders.v5';

/** Demo order store in localStorage, used while no database is configured (see lib/backend.ts). */
export function useDemoOrders() {
  const [orders, setOrders] = useState<Order[]>(() => storage.get(KEY, SAMPLE_ORDERS));
  const commit = useCallback((next: Order[]) => {
    setOrders(next);
    storage.set(KEY, next);
  }, []);

  return {
    orders: orders.map((o) => ({ ...o, lines: inMenuOrder(o.lines) })),
    add: (o: NewOrder, status: Status = 'nieuw') => {
      const fresh = storage.get<Order[]>(KEY, orders);
      const no = nextNo(fresh, o.loc, o.date);
      commit([...fresh, { ...o, no, status, createdAt: new Date().toISOString() }]);
      return no;
    },
    setStatus: (no: string, status: Status) => commit(orders.map((o) => (o.no === no ? { ...o, status } : o))),
    save: async (no: string, changes: OrderChanges) => {
      commit(orders.map((o) => {
        if (o.no !== no) return o;
        const next = { ...o, ...changes };
        return next.date === o.date && next.loc === o.loc ? next : { ...next, no: nextNo(orders, next.loc, next.date) };
      }));
    },
    remove: async (no: string) => commit(orders.filter((o) => o.no !== no)),
    reset: () => commit(SAMPLE_ORDERS),
  };
}
