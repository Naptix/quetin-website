import type { Order } from '../store/orders';

/** Invented sample orders, marked as such in the shop's view. */
export const SAMPLE_ORDERS: Order[] = [
  { no: 'W24-1', name: 'Lien Vanderhoven', tel: '0470 00 00 11', mail: '', date: '24/12', loc: 'M', time: '10:00', note: '', lines: [['k1', 8, true], ['k1', 6, false], ['z3', 2], ['b4', 3], ['a1', 16]], status: 'bevestigd', sample: true },
  { no: 'A24-1', name: 'Tom Peeters', tel: '0470 00 00 12', mail: '', date: '24/12', loc: 'S', time: '11:30', note: 'Geen noten in de hapjes, aub.', lines: [['h3', 2], ['m2', 6], ['b1', 6], ['s2', 2], ['e1', 1]], status: 'nieuw', sample: true },
  { no: 'W31-1', name: 'Familie Claes', tel: '0470 00 00 13', mail: '', date: '31/12', loc: 'M', time: '13:30', note: '', lines: [['d6', 1.2], ['z1', 2], ['b4', 2], ['v1', 4]], status: 'nieuw', sample: true },
  { no: 'W24-2', name: 'Sofie Janssens', tel: '0470 00 00 14', mail: '', date: '24/12', loc: 'M', time: '12:00', note: '', lines: [['k1', 6, true], ['z9', 1], ['b8', 6], ['b9', 6]], status: 'nieuw', sample: true },
  { no: 'A31-1', name: 'Bart Mertens', tel: '0470 00 00 15', mail: '', date: '31/12', loc: 'S', time: '12:00', note: 'Bellen bij vragen.', lines: [['m3', 4], ['m5', 2], ['s4', 1.5], ['e3', 4]], status: 'nieuw', sample: true },
  { no: 'A24-2', name: 'Ann Hermans', tel: '0470 00 00 16', mail: '', date: '24/12', loc: 'S', time: '12:30', note: '', lines: [['k1', 10, false], ['z3', 3], ['b1', 10], ['h9', 2]], status: 'bevestigd', sample: true },
];
