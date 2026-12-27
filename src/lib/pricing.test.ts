import { describe, expect, it } from 'vitest';
import { ITEMS } from '../data/menu';
import { inMenuOrder, isValidLine, linePrice, orderTotal, qtyLabel, stepQty } from './pricing';

describe('pricing', () => {
  it('prices a stuffed turkey on turkey plus stuffing weight', () => {
    // 5 guests: 3 kg + 0,5 kg at € 32,95
    expect(linePrice(['k1', 5, false])).toBeCloseTo(115.325, 3);
  });
  it('prices a whole duck on its approximate weight', () => {
    expect(linePrice(['w1', 2])).toBeCloseTo(2 * 1.5 * 18.6, 5);
  });
  it('adds the roasting price to the turkey it belongs to', () => {
    expect(linePrice(['k2', 4, true]) - linePrice(['k2', 4, false])).toBeCloseTo(10, 5);
  });
  it('adds up an order', () => {
    expect(orderTotal([['z3', 2], ['h1', 1]])).toBeCloseTo(2 * 12.21 + 27.2, 5);
  });
  it('lists dishes in the order of the folder and keeps turkeys as they were', () => {
    expect(inMenuOrder([['e1', 1], ['k1', 8, true], ['z3', 2], ['k1', 5, false], ['h1', 1]]).map(([id, qty]) => `${id} ${qty}`)).toEqual(['h1 1', 'k1 8', 'k1 5', 'z3 2', 'e1 1']);
  });
  it('steps the turkey between 4 and 12 guests', () => {
    expect(stepQty(ITEMS.k1, 0, 1)).toBe(4);
    expect(stepQty(ITEMS.k1, 12, 1)).toBe(12);
    expect(stepQty(ITEMS.k1, 4, -1)).toBe(0);
  });
  it('steps a whole turkey per half kilo from 3 kg', () => {
    expect(stepQty(ITEMS.k2, 0, 1)).toBe(3);
    expect(stepQty(ITEMS.k2, 3, 1)).toBe(3.5);
  });
  it('rejects lines that are not on the menu', () => {
    expect(isValidLine(['k1', 5, true])).toBe(true);
    expect(isValidLine(['k1', 5])).toBe(false);
    expect(isValidLine(['s1', 1, true])).toBe(false);
    expect(isValidLine(['k1', 4.5, false])).toBe(false);
    expect(isValidLine(['k1', 40, false])).toBe(false);
    expect(isValidLine(['x99', 1])).toBe(false);
  });
  it('labels quantities in Dutch', () => {
    expect(qtyLabel(ITEMS.s1, 1.5)).toBe('1,5 liter');
    expect(qtyLabel(ITEMS.m1, 1)).toBe('1 persoon');
  });
});
