import { ITEMS, MENU, type MenuItem } from '../data/menu';
import type { LocationId, PickupDay } from '../data/shop';
import type { Order } from '../store/orders';
import { num } from './format';
import { qtyLabel, sizeLabel, type Line } from './pricing';

/** `roast` is null for dishes that are never roasted beforehand. */
export interface ProductionRow { no: string; quantity: string; roast: boolean | null; pickup: string; name: string; note: string }
export interface ProductionItem { id: string; name: string; rows: ProductionRow[]; total: string; roastTotal: string }
export interface ProductionCategory { id: string; title: string; hasRoast: boolean; items: ProductionItem[] }

/** One colour per category, so a loose sheet is easy to recognise. White text on it stays readable. */
const CATEGORY_COLORS: Record<string, string> = {
  hapjes: '#9a3412', amuse: '#7e22ce', soep: '#b45309', voor: '#0e7490', kalkoen: '#1d4ed8', hoofd: '#b91c1c',
  saus: '#8a5a06', bij: '#15803d', gevogelte: '#4d7c0f', wild: '#5b3a1e', dry: '#374151', dessert: '#be185d',
};
export const NOTE_COLOR = '#fef08a';
export const ROAST_COLORS = { yes: '#fb923c', no: '#e0f2fe' };

const lighten = (hex: string, amount: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - amount) + 255 * amount).toString(16).padStart(2, '0')).join('')}`;

export function categoryColors(id: string) {
  const bar = CATEGORY_COLORS[id] ?? '#374151';
  return { bar, item: lighten(bar, 0.72), total: lighten(bar, 0.88) };
}

function totalLabel(item: MenuItem, lines: Line[]) {
  if (item.roastable) return `${lines.length} st.`;
  const sum = lines.reduce((t, [, qty]) => t + qty, 0);
  switch (item.unit) {
    case 'kg': return `${num(sum)} kg`;
    case 'litre': return `${num(sum)} liter`;
    case 'halfLitre': return `${num(sum / 2)} liter`;
    case 'person': return `${sum} pers.`;
    default: return `${sum} st.`;
  }
}

/** The way the shop works: per dish one row per order, from a small to a large quantity (then by order number). */
export function productionList(orders: Order[]): ProductionCategory[] {
  return MENU.map((category) => {
    const items = category.items.flatMap(({ id }) => {
      const item = ITEMS[id];
      const entries = orders
        .flatMap((order) => order.lines.filter((line) => line[0] === id).map((line) => ({ order, line })))
        .sort((a, b) => a.line[1] - b.line[1] || a.order.no.localeCompare(b.order.no, 'nl', { numeric: true }));
      if (!entries.length) return [];
      return [{
        id,
        name: item.unit === 'pack' && item.detail ? `${item.name}, ${item.detail}` : item.name,
        rows: entries.map(({ order, line }) => ({
          no: order.no,
          quantity: item.roastable ? sizeLabel(line) : qtyLabel(item, line[1]),
          roast: item.roastable ? !!line[2] : null,
          pickup: `${order.date}, ${order.time}`,
          name: order.name,
          note: line[3] ?? '',
        })),
        total: totalLabel(item, entries.map((e) => e.line)),
        roastTotal: item.roastable ? `${entries.filter((e) => e.line[2]).length} afbakken` : '',
      }];
    });
    return { id: category.id, title: category.title, hasRoast: items.some((i) => i.roastTotal), items };
  }).filter((c) => c.items.length);
}

/** Which orders a list covers, for the top of every sheet: "24 en 31 december", "24 december, enkel winkel". */
export function scopeLabel(days: PickupDay[], locations: LocationId[]) {
  const dates = `${days.map((d) => d.slice(0, 2)).join(' en ')} december`;
  return locations.length > 1 ? dates : `${dates}, enkel ${locations[0] === 'M' ? 'winkel' : 'afhaalpunt'}`;
}
