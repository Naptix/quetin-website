import { ITEMS, MENU } from '../data/menu';
import { LOCATIONS, PICKUP_DAYS, type LocationId, type PickupDay } from '../data/shop';
import type { Order } from '../store/orders';
import { linePrice, orderTotal } from './pricing';

/** One bar in a chart. `label` is short, `title` is the full name for the tooltip and the table. */
export interface Bar { label: string; title: string; value: number }

const DAY = 86_400_000;
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
const format = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('nl-BE', { ...options, timeZone: 'UTC' });
  return (time: number) => f.format(time);
};
const shortDay = format({ day: 'numeric', month: 'numeric' });
const longDay = format({ weekday: 'long', day: 'numeric', month: 'long' });
const shortMonth = format({ month: 'short' });
const longMonth = format({ month: 'long', year: 'numeric' });

/** One bar per day from `from` up to `to`, also for days without anything. Long periods get one bar per month. */
export function perDay(counts: Map<string, number>, from: string, to: string): Bar[] {
  const days: string[] = [];
  for (let t = utc(from); t <= utc(to); t += DAY) days.push(new Date(t).toISOString().slice(0, 10));
  if (days.length <= 92) return days.map((d) => ({ label: shortDay(utc(d)), title: longDay(utc(d)), value: counts.get(d) ?? 0 }));
  const months = new Map<string, number>();
  for (const d of days) months.set(d.slice(0, 7), (months.get(d.slice(0, 7)) ?? 0) + (counts.get(d) ?? 0));
  return [...months].map(([m, value]) => ({ label: shortMonth(utc(`${m}-01`)), title: longMonth(utc(`${m}-01`)), value }));
}

/** The day in Belgium on which something happened, as 2026-12-24. */
export const belgianDay = (at: string) => new Date(at).toLocaleDateString('sv-SE', { timeZone: 'Europe/Brussels' });

/** Figures about the orders of a season. Cancelled orders do not count. */
export function orderAnalysis(all: Order[]) {
  const orders = all.filter((o) => o.status !== 'geannuleerd');
  const revenue = orders.reduce((sum, o) => sum + orderTotal(o.lines), 0);
  const lines = orders.flatMap((o) => o.lines);

  const dishes = new Map<string, number>();
  for (const o of orders) for (const id of new Set(o.lines.map(([item]) => item))) dishes.set(id, (dishes.get(id) ?? 0) + 1);

  const ordered = new Map<string, number>();
  for (const o of orders) if (o.createdAt) ordered.set(belgianDay(o.createdAt), (ordered.get(belgianDay(o.createdAt)) ?? 0) + 1);
  const days = [...ordered.keys()].sort();

  return {
    count: orders.length,
    revenue,
    average: orders.length ? revenue / orders.length : 0,
    byShop: orders.filter((o) => o.byShop).length,
    /** In how many orders each dish occurs, most popular first. */
    dishes: [...dishes].map(([id, value]) => ({ label: ITEMS[id].name, title: ITEMS[id].name, value })).sort((a, b) => b.value - a.value),
    categories: MENU.map((c) => {
      const ids = new Set(c.items.map((i) => i.id));
      return { label: c.title, title: c.title, value: lines.filter(([id]) => ids.has(id)).reduce((sum, l) => sum + linePrice(l), 0) };
    }).filter((c) => c.value).sort((a, b) => b.value - a.value),
    ordered: days.length ? perDay(ordered, days[0], days[days.length - 1]) : [],
    /** How busy each pick-up moment is, per day and place. */
    pickups: (Object.keys(PICKUP_DAYS) as PickupDay[]).flatMap((day) => (Object.keys(LOCATIONS) as LocationId[]).map((loc) => {
      const here = orders.filter((o) => o.date === day && o.loc === loc);
      const slots = [...new Set([...LOCATIONS[loc].slots, ...here.map((o) => o.time)])].sort();
      return { title: `${day.slice(0, 2)} december, ${LOCATIONS[loc].label.toLowerCase()}`, bars: slots.map((t) => ({ label: t, title: `Om ${t}`, value: here.filter((o) => o.time === t).length })) };
    })).filter((p) => p.bars.some((b) => b.value)),
  };
}
