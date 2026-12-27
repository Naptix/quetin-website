import { describe, expect, it } from 'vitest';
import type { Order } from '../store/orders';
import { productionList, scopeLabel } from './production';

const order = (no: string, date: Order['date'], lines: Order['lines']): Order => ({ no, date, lines, name: no, tel: '', mail: '', loc: 'M', time: '10:00', note: '', status: 'nieuw' });

describe('production list', () => {
  it('mixes both days per dish, from a small to a large quantity, then by number', () => {
    const [sides] = productionList([order('W24-10', '24/12', [['b9', 4]]), order('W31-1', '31/12', [['b9', 2]]), order('W24-2', '24/12', [['b9', 4]])]);
    expect(sides.title).toBe('Bijgerechten');
    expect(sides.items[0].rows.map((r) => r.no)).toEqual(['W31-1', 'W24-2', 'W24-10']);
    expect(sides.items[0].total).toBe('10 st.');
  });
  it('counts turkeys and rollades per piece, with how many to roast', () => {
    const [turkey] = productionList([order('W24-1', '24/12', [['k3', 1.5, true], ['k3', 2, false]])]);
    expect(turkey.items[0]).toMatchObject({ total: '2 st.', roastTotal: '1 afbakken' });
  });
  it('puts a note only with the dish it is about', () => {
    const list = productionList([order('W24-1', '24/12', [['k1', 6, true, 'niet ontbeend'], ['k1', 8, false], ['b9', 2]])]);
    expect(list.flatMap((c) => c.items.flatMap((i) => i.rows.map((r) => r.note)))).toEqual(['niet ontbeend', '', '']);
  });
  it('says which days and place it covers', () => {
    expect(scopeLabel(['24/12', '31/12'], ['M', 'S'])).toBe('24 en 31 december');
    expect(scopeLabel(['24/12'], ['S'])).toBe('24 december, enkel afhaalpunt');
  });
});
