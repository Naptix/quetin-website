import { ITEMS, PRECOOK_PRICE, TURKEY_SIZES, type MenuItem } from '../data/menu';
import { num } from './format';

/** One dish with its quantity. A `roastable` item (turkey, rollade) is one line per piece and always says whether we roast it beforehand.
 * `note` is about this dish only, and goes to the kitchen with it. */
export type Line = [itemId: string, qty: number, precooked?: boolean | null, note?: string];
export const MAX_NOTE = 200;

export function toLine(id: string, qty: number, precooked?: boolean | null, note = ''): Line {
  const roast = ITEMS[id].roastable ? !!precooked : null;
  if (note.trim()) return [id, qty, roast, note.trim()];
  return roast === null ? [id, qty] : [id, qty, roast];
}

export const isWeighed = (item: MenuItem) => item.unit === 'kg' || item.unit === 'wholeBird' || item.unit === 'stuffedTurkey';

export const stepOf = (item: MenuItem) => (item.unit === 'kg' ? item.step ?? 0.25 : item.unit === 'litre' ? 0.5 : 1);
export const minOf = (item: MenuItem) => (item.unit === 'stuffedTurkey' ? 4 : item.min ?? stepOf(item));
export const maxOf = (item: MenuItem) => (item.unit === 'stuffedTurkey' ? 12 : item.max ?? 99);

/** Next quantity after pressing + or −. Returns 0 when the item leaves the order. */
export function stepQty(item: MenuItem, current: number, direction: 1 | -1): number {
  const step = stepOf(item);
  if (direction > 0) return current ? Math.min(maxOf(item), round(current + step)) : minOf(item);
  const next = round(current - step);
  return next < minOf(item) - 1e-9 ? 0 : next;
}

const MENU_ORDER = new Map(Object.keys(ITEMS).map((id, i) => [id, i]));
/** The order of the folder: starters first, desserts last. */
export const byMenu = (a: string, b: string) => (MENU_ORDER.get(a) ?? Infinity) - (MENU_ORDER.get(b) ?? Infinity);
export const inMenuOrder = (lines: Line[]) => [...lines].sort((a, b) => byMenu(a[0], b[0]));

const round = (v: number) => Math.round(v * 100) / 100;

export const linePrice = ([id, qty, precooked]: Line) => itemPrice(ITEMS[id], qty) + (precooked ? PRECOOK_PRICE : 0);

function itemPrice(item: MenuItem, qty: number): number {
  if (item.unit === 'stuffedTurkey') {
    const size = TURKEY_SIZES[qty];
    return size ? (size.turkeyKg + size.stuffingKg) * item.price : 0;
  }
  if (item.unit === 'wholeBird') return qty * (item.approxKg ?? 1) * item.price;
  return qty * item.price;
}

export const unitLabel: Record<MenuItem['unit'], string> = {
  pack: '', piece: 'per stuk', litre: 'per liter', halfLitre: 'per halve liter', person: 'per persoon', kg: 'per kg', wholeBird: 'per kg', stuffedTurkey: 'per kg',
};

export function qtyLabel(item: MenuItem, qty: number): string {
  switch (item.unit) {
    case 'kg': return `${num(qty)} kg`;
    case 'litre': return `${num(qty)} liter`;
    case 'halfLitre': return `${qty} × ½ liter`;
    case 'person': return qty === 1 ? '1 persoon' : `${qty} personen`;
    case 'stuffedTurkey': return `${qty} gasten`;
    case 'wholeBird': return qty === 1 ? '1 eend' : `${qty} eenden`;
    default: return `${qty} ×`;
  }
}

/** Orders come in from the open internet: only count lines that exist on the menu, in a quantity we sell. */
export const isValidLine = ([id, qty, precooked]: Line) => {
  const item = ITEMS[id];
  return !!item && (typeof precooked === 'boolean') === !!item.roastable && qty >= minOf(item) && qty <= maxOf(item) && (item.unit !== 'stuffedTurkey' || qty in TURKEY_SIZES);
};

/** The size of one turkey or rollade as the kitchen needs it. */
export function sizeLabel([id, qty]: Line): string {
  const size = ITEMS[id].unit === 'stuffedTurkey' && TURKEY_SIZES[qty];
  return size ? `${qty} gasten (${num(size.turkeyKg)} kg + ${size.stuffingKg * 1000} g vulling)` : `${num(qty)} kg`;
}

export const orderTotal = (lines: Line[]) => lines.reduce((sum, line) => (ITEMS[line[0]] ? sum + linePrice(line) : sum), 0);
export const hasWeighed = (lines: Line[]) => lines.some(([id]) => ITEMS[id] && isWeighed(ITEMS[id]));

/** Tells packs apart by their size: "Hartige wafeltjes, 9 stuks". */
export const fullName = (item: MenuItem) => (item.unit === 'pack' && item.detail ? `${item.name}, ${item.detail}` : item.name);
