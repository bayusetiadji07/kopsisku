import { describe, expect, it } from 'vitest';
import {
  EMPTY_UPGRADES,
  MAX_UPGRADE_LEVEL,
  buyUpgrade,
  investedValue,
  nextUpgradeCost,
  normaliseUpgrades,
  restockTopUp,
  saleDraw,
  shelfCapacity,
} from '../src/utils/upgrades';

describe('normaliseUpgrades', () => {
  it('fills in a save written before the shop existed', () => {
    expect(normaliseUpgrades(undefined)).toEqual(EMPTY_UPGRADES);
  });

  it('clamps anything out of range, including rubbish', () => {
    expect(
      normaliseUpgrades({ rak: 9, kulkas: -3, etalase: 1.8, gudang: 'x' })
    ).toEqual({ rak: 3, kulkas: 0, etalase: 1, gudang: 0 });
  });
});

describe('buyUpgrade', () => {
  it('takes the cost and raises the level', () => {
    const r = buyUpgrade(100000, EMPTY_UPGRADES, 'rak');
    expect(r.ok).toBe(true);
    expect(r.cash).toBe(100000 - (nextUpgradeCost(0) ?? 0));
    expect(r.upgrades.rak).toBe(1);
  });

  it('refuses when the till is short, changing nothing', () => {
    const r = buyUpgrade(100, EMPTY_UPGRADES, 'rak');
    expect(r.ok).toBe(false);
    expect(r.cash).toBe(100);
    expect(r.upgrades).toEqual(EMPTY_UPGRADES);
  });

  it('refuses past the top level, however much cash there is', () => {
    const maxed = { ...EMPTY_UPGRADES, rak: MAX_UPGRADE_LEVEL };
    const r = buyUpgrade(99999999, maxed, 'rak');
    expect(r.ok).toBe(false);
    expect(r.upgrades.rak).toBe(MAX_UPGRADE_LEVEL);
    expect(nextUpgradeCost(MAX_UPGRADE_LEVEL)).toBeNull();
  });

  it('never touches a track the player did not buy', () => {
    const r = buyUpgrade(100000, EMPTY_UPGRADES, 'rak');
    expect(r.upgrades.kulkas).toBe(0);
    expect(r.upgrades.etalase).toBe(0);
    expect(r.upgrades.gudang).toBe(0);
  });
});

describe('investedValue', () => {
  it('is nothing before anything is bought', () => {
    expect(investedValue(EMPTY_UPGRADES)).toBe(0);
  });

  it('adds up every level paid for, not just the last', () => {
    const two = (nextUpgradeCost(0) ?? 0) + (nextUpgradeCost(1) ?? 0);
    expect(investedValue({ ...EMPTY_UPGRADES, rak: 2 })).toBe(two);
  });

  it('matches what buying actually cost', () => {
    let cash = 500000;
    let upgrades = EMPTY_UPGRADES;
    for (let i = 0; i < 3; i++) {
      const r = buyUpgrade(cash, upgrades, 'rak');
      cash = r.cash;
      upgrades = r.upgrades;
    }
    expect(500000 - cash).toBe(investedValue(upgrades));
  });
});

describe('effects rise with the level', () => {
  it('shelves get bigger', () => {
    expect(shelfCapacity({ ...EMPTY_UPGRADES, rak: 3 })).toBeGreaterThan(
      shelfCapacity(EMPTY_UPGRADES)
    );
  });

  it('the fridge slows only the snack shelf', () => {
    const base = saleDraw(EMPTY_UPGRADES);
    const cold = saleDraw({ ...EMPTY_UPGRADES, kulkas: 3 });
    expect(cold.snack).toBeLessThan(base.snack);
    expect(cold.alatTulis).toBe(base.alatTulis);
    expect(cold.atribut).toBe(base.atribut);
  });

  it('the warehouse delivers more per trip', () => {
    expect(restockTopUp({ ...EMPTY_UPGRADES, gudang: 3 })).toBeGreaterThan(
      restockTopUp(EMPTY_UPGRADES)
    );
  });
});
