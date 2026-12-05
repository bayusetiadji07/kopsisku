/**
 * Before this logic existed, the only write to `stock` raised it, so the
 * shelves could never run down: the co-op could not run out of anything and
 * the trip to the wholesaler was narrative decoration. These cases pin the
 * depletion that replaced it -- including the property that matters most for
 * a school audience, that no state of the shelves can block a sale.
 */
import { describe, expect, it } from 'vitest';
import {
  NEUTRAL_SATISFACTION,
  SALE_DRAW,
  SHELF_KEYS,
  applyCashierSale,
  averageStock,
  lowShelves,
  saleEarnings,
  satisfactionMultiplier,
} from '../src/utils/shopStock';

const shelves = (alatTulis: number, snack: number, atribut: number) => ({
  alatTulis,
  snack,
  atribut,
});

describe('applyCashierSale', () => {
  it('takes stock off every shelf', () => {
    const { stock } = applyCashierSale(shelves(100, 100, 100));
    expect(stock).toEqual(
      shelves(100 - SALE_DRAW.alatTulis, 100 - SALE_DRAW.snack, 100 - SALE_DRAW.atribut)
    );
  });

  it('never drives a shelf below zero', () => {
    const { stock } = applyCashierSale(shelves(1, 0, 2));
    expect(stock).toEqual(shelves(0, 0, 0));
    for (const key of SHELF_KEYS) expect(stock[key]).toBeGreaterThanOrEqual(0);
  });

  it('pays in full while every shelf has something on it', () => {
    expect(applyCashierSale(shelves(50, 50, 50)).earningsFactor).toBe(1);
  });

  it('docks the takings by one third for each shelf already empty', () => {
    expect(applyCashierSale(shelves(0, 50, 50)).earningsFactor).toBeCloseTo(2 / 3);
    expect(applyCashierSale(shelves(0, 0, 50)).earningsFactor).toBeCloseTo(1 / 3);
    expect(applyCashierSale(shelves(0, 0, 0)).earningsFactor).toBe(0);
  });

  it('reports which shelves were already empty, not which went empty', () => {
    // snack has 10 and the draw is 10: it empties DURING this sale, so this
    // customer was still served from it and it must not be counted against them
    const outcome = applyCashierSale(shelves(50, SALE_DRAW.snack, 50));
    expect(outcome.emptyShelves).toEqual([]);
    expect(outcome.earningsFactor).toBe(1);
    expect(outcome.stock.snack).toBe(0);

    // the NEXT customer finds it empty
    expect(applyCashierSale(outcome.stock).emptyShelves).toEqual(['snack']);
  });

  it('is not a dead end: a restock brings the takings back', () => {
    const empty = shelves(0, 0, 0);
    expect(applyCashierSale(empty).earningsFactor).toBe(0);
    // what the delivery box writes
    const restocked = shelves(85, 80, 75);
    expect(applyCashierSale(restocked).earningsFactor).toBe(1);
  });
});

describe('saleEarnings', () => {
  it('scales the takings and returns whole rupiah', () => {
    expect(saleEarnings(30000, 1)).toBe(30000);
    expect(saleEarnings(30000, 0)).toBe(0);
    expect(saleEarnings(10000, 1 / 3)).toBe(3333);
  });
});

describe('shelf reporting', () => {
  it('flags only the shelves at or under the low mark', () => {
    expect(lowShelves(shelves(20, 21, 0))).toEqual(['alatTulis', 'atribut']);
    expect(lowShelves(shelves(100, 100, 100))).toEqual([]);
  });

  it('averages the three shelves', () => {
    expect(averageStock(shelves(30, 60, 90))).toBe(60);
  });
});

describe('satisfactionMultiplier', () => {
  it('is neutral at three stars', () => {
    expect(satisfactionMultiplier(NEUTRAL_SATISFACTION)).toBe(1);
  });

  it('rewards a happy shop and punishes an unhappy one', () => {
    expect(satisfactionMultiplier(5)).toBeGreaterThan(1);
    expect(satisfactionMultiplier(1)).toBeLessThan(1);
  });

  it('rises with every star', () => {
    const steps = [1, 2, 3, 4, 5].map(satisfactionMultiplier);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i]).toBeGreaterThan(steps[i - 1]);
    }
  });

  it('clamps outside the 1..5 the save allows', () => {
    expect(satisfactionMultiplier(-20)).toBe(satisfactionMultiplier(1));
    expect(satisfactionMultiplier(99)).toBe(satisfactionMultiplier(5));
  });

  it('stays within a band that cannot swamp the other multipliers', () => {
    expect(satisfactionMultiplier(5)).toBeLessThanOrEqual(1.2);
    expect(satisfactionMultiplier(1)).toBeGreaterThanOrEqual(0.8);
  });
});
