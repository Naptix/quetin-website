import type { Order } from '../store/orders';

/** Invented sample orders, marked as such in the shop's view. */
export const SAMPLE_ORDERS: Order[] = [
  { no: 'Q-1201', name: 'Lien Vanderhoven', tel: '0470 00 00 11', mail: '', date: '24/12', loc: 'M', time: '10:00', note: '', lines: [['k1', 8], ['k5', 1], ['z3', 2], ['b4', 3], ['a1', 16]], status: 'bevestigd', sample: true },
  { no: 'Q-1202', name: 'Tom Peeters', tel: '0470 00 00 12', mail: '', date: '24/12', loc: 'S', time: '11:30', note: 'Geen noten in de hapjes, aub.', lines: [['h3', 2], ['m2', 6], ['b1', 6], ['s2', 2], ['e1', 1]], status: 'nieuw', sample: true },
  { no: 'Q-1203', name: 'Familie Claes', tel: '0470 00 00 13', mail: '', date: '31/12', loc: 'M', time: '13:30', note: '', lines: [['d6', 1.2], ['z1', 2], ['b4', 2], ['v1', 4]], status: 'nieuw', sample: true },
  { no: 'Q-1204', name: 'Sofie Janssens', tel: '0470 00 00 14', mail: '', date: '24/12', loc: 'M', time: '12:00', note: '', lines: [['k1', 6], ['k5', 1], ['z9', 1], ['b8', 6], ['b9', 6]], status: 'nieuw', sample: true },
  { no: 'Q-1205', name: 'Bart Mertens', tel: '0470 00 00 15', mail: '', date: '31/12', loc: 'S', time: '12:00', note: 'Bellen bij vragen.', lines: [['m3', 4], ['m5', 2], ['s4', 1.5], ['e3', 4]], status: 'nieuw', sample: true },
  { no: 'Q-1206', name: 'Ann Hermans', tel: '0470 00 00 16', mail: '', date: '24/12', loc: 'S', time: '12:30', note: '', lines: [['k1', 10], ['z3', 3], ['b1', 10], ['h9', 2]], status: 'bevestigd', sample: true },
];
