import { expect, it } from 'vitest';
import type { Order } from '../store/orders';
import { belgianDay, orderAnalysis, perDay } from './analysis';

const order = (patch: Partial<Order>): Order => ({ no: 'W24-1', name: 'A', tel: '', mail: '', date: '24/12', loc: 'M', time: '10:00', note: '', lines: [['b9', 2]], status: 'nieuw', ...patch });

it('fills the days without visits and goes per month for a long period', () => {
  expect(perDay(new Map([['2026-12-02', 3]]), '2026-12-01', '2026-12-03').map((b) => [b.label, b.value])).toEqual([['1/12', 0], ['2/12', 3], ['3/12', 0]]);
  const year = perDay(new Map([['2026-02-28', 1], ['2026-02-01', 2]]), '2026-01-15', '2026-12-31');
  expect(year).toHaveLength(12);
  expect(year[1]).toMatchObject({ title: 'februari 2026', value: 3 });
});

it('uses the day in Belgium', () => {
  expect(belgianDay('2026-12-10T23:30:00Z')).toBe('2026-12-11');
});

it('sums up the orders without the cancelled ones', () => {
  const a = orderAnalysis([
    order({ createdAt: '2026-12-10T10:00:00Z' }),
    order({ createdAt: '2026-12-12T10:00:00Z', byShop: true, date: '31/12', loc: 'S', time: '11:30', lines: [['b9', 1], ['s1', 1], ['k1', 4, false], ['k1', 4, true]] }),
    order({ status: 'geannuleerd' }),
  ]);
  expect(a).toMatchObject({ count: 2, byShop: 1 });
  expect(a.average).toBeCloseTo(a.revenue / 2);
  expect(a.dishes.map((d) => d.value)).toEqual([2, 1, 1]);
  expect(a.categories.reduce((sum, c) => sum + c.value, 0)).toBeCloseTo(a.revenue);
  expect(a.ordered.map((d) => d.value)).toEqual([1, 0, 1]);
  expect(a.pickups.map((p) => p.title)).toEqual(['24 december, winkel', '31 december, afhaalpunt']);
  expect(orderAnalysis([])).toMatchObject({ count: 0, average: 0, ordered: [], pickups: [] });
});
