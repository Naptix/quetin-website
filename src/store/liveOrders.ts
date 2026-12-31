import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ORDER_SEASON } from '../data/season';
import type { LocationId, PickupDay } from '../data/shop';
import { inMenuOrder, isValidLine, type Line } from '../lib/pricing';
import { pushMail } from '../lib/mail';
import type { NewOrder, Order, OrderChanges, Status } from './orders';

interface Row {
  no: number; code: string; created_at: string; day: PickupDay; location: LocationId; time: string;
  name: string; phone: string; email: string; note: string; note_done: boolean; by_shop: boolean; lines: Line[]; status: Status;
  order_mails: { state: 'wacht' | 'verzonden' | 'mislukt'; sent_at: string | null } | null;
}

const PAGE = 500;
const REFRESH_MS = 60_000;

const toOrder = (r: Row): Order => {
  const lines = inMenuOrder(r.lines.filter(isValidLine));
  return {
    no: r.code, name: r.name, tel: r.phone, mail: r.email, date: r.day, loc: r.location, time: r.time,
    note: r.note, noteDone: r.note_done, byShop: r.by_shop, lines, status: r.status, createdAt: r.created_at, unreadable: r.lines.filter((l) => !isValidLine(l)),
    confirmation: r.order_mails ? { state: r.order_mails.state, sentAt: r.order_mails.sent_at } : undefined,
  };
};

/** Every order of this season. Reads page by page, because the database caps the rows per request. */
async function fetchOrders(db: SupabaseClient): Promise<Order[]> {
  const orders: Order[] = [];
  let after = 0;
  for (;;) {
    const { data, error } = await db.from('orders')
      .select('no, code, created_at, day, location, time, name, phone, email, note, note_done, by_shop, lines, status, order_mails(state, sent_at)')
      .eq('season', ORDER_SEASON).gt('no', after).order('no').limit(PAGE).overrideTypes<Row[], { merge: false }>();
    if (error) throw error;
    orders.push(...data.map(toOrder));
    if (data.length < PAGE) return orders;
    after = data[data.length - 1].no;
  }
}

/** Live orders for the shop: refreshed every minute and when the tab comes back into view. */
export function useLiveOrders(db: SupabaseClient) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [problem, setProblem] = useState('');
  /** Numbers of the online orders that came in since the page was opened. */
  const [arrived, setArrived] = useState<string[]>([]);
  const last = useRef<{ all: string; at: string } | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await fetchOrders(db);
      const all = JSON.stringify(next);
      const before = last.current;
      last.current = { all, at: next.reduce((max, o) => (o.createdAt! > max ? o.createdAt! : max), before?.at ?? '') };
      // Most of the time nothing changed. Then the lists on screen do not have to be drawn again.
      if (all !== before?.all) setOrders(next);
      const fresh = before ? next.filter((o) => !o.byShop && o.createdAt! > before.at).map((o) => o.no) : [];
      if (fresh.length) setArrived((list) => [...list, ...fresh]);
      setUpdatedAt(new Date());
      setProblem('');
    } catch {
      setProblem('De bestellingen konden niet vernieuwd worden. Controleer de internetverbinding.');
    }
  }, [db]);

  useEffect(() => {
    const whenVisible = () => { if (!document.hidden) void refresh(); };
    const first = setTimeout(whenVisible);
    const timer = setInterval(whenVisible, REFRESH_MS);
    document.addEventListener('visibilitychange', whenVisible);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', whenVisible);
    };
  }, [refresh]);

  const setStatus = async (no: string, status: Status) => {
    const { data, error } = await db.from('orders').update({ status }).eq('season', ORDER_SEASON).eq('code', no).select('code');
    if (error || !data.length) {
      setProblem(`De status van ${no} is niet bewaard. Probeer het opnieuw.`);
      return;
    }
    setProblem('');
    if (last.current) last.current.all = '';
    setOrders((list) => list && list.map((o) => (o.no === no ? { ...o, status } : o)));
  };

  /** An order the shop enters itself: the database accepts it after the deadline too, and counts it as confirmed. */
  const add = async (id: string, o: NewOrder) => {
    const { data, error } = await db.rpc('place_order', {
      p_id: id, p_season: ORDER_SEASON, p_day: o.date, p_location: o.loc, p_time: o.time,
      p_name: o.name, p_phone: o.tel, p_email: o.mail, p_note: o.note, p_lines: o.lines,
    });
    if (error) throw new Error('De bestelling is niet toegevoegd. Controleer de internetverbinding en probeer het opnieuw.');
    await refresh();
    if (o.mail) void pushMail(id).then(refresh);
    return String(data);
  };

  const save = async (no: string, { tel, mail, date, loc, noteDone, ...same }: OrderChanges) => {
    const { data, error } = await db.from('orders').update({ ...same, phone: tel, email: mail, day: date, location: loc, note_done: noteDone })
      .eq('season', ORDER_SEASON).eq('code', no).select('code');
    if (error || !data.length) throw new Error(`${no} is niet aangepast. Controleer de internetverbinding en probeer het opnieuw.`);
    await refresh();
  };

  const remove = async (no: string) => {
    const { data, error } = await db.from('orders').delete().eq('season', ORDER_SEASON).eq('code', no).select('code');
    if (error || !data.length) throw new Error(`${no} is niet verwijderd. Controleer de internetverbinding en probeer het opnieuw.`);
    await refresh();
  };

  /** Sends the customer the confirmation again, with the order as it is now. */
  const mail = async (no: string) => {
    const { data, error } = await db.rpc('send_confirmation', { p_season: ORDER_SEASON, p_code: no });
    if (data) {
      const { data: order } = await db.from('orders').select('id').eq('season', ORDER_SEASON).eq('code', no).maybeSingle();
      if (order) await pushMail(order.id);
    }
    await refresh();
    if (error || !data) setProblem(`De bevestiging van ${no} is niet verzonden. ${error ? 'Controleer de internetverbinding' : 'Kijk het e-mailadres na'} en probeer het opnieuw.`);
  };

  return { orders, arrived, updatedAt, problem, refresh, add, setStatus, save, remove, mail };
}
