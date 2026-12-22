/**
 * The ending grade used to read `cash` alone, which meant the best ending
 * was reachable by grinding repeatable free-roam challenges while reading
 * every worked solution. These cases pin the rule that replaced it: the
 * ending is the LOWEST of what the cash, the numeracy and the service say.
 */
import { describe, expect, it } from 'vitest';
import {
  getEndingTier,
  getNumeracyGrade,
  koperasiValue,
  numeracyAverage,
} from '../src/utils/endingTier';

const save = (
  cash: number,
  numeracyPoints: number,
  challengesSolved: number,
  upgrades = { rak: 0, kulkas: 0, etalase: 0, gudang: 0 },
  satisfaction = 4
) => ({
  cash,
  numeracyPoints,
  challengesSolved,
  satisfaction,
  upgrades,
});

describe('numeracyAverage', () => {
  it('is points per solved challenge', () => {
    expect(numeracyAverage(save(0, 480, 6))).toBe(80);
  });

  it('does not divide by zero before anything is solved', () => {
    expect(numeracyAverage(save(0, 0, 0))).toBe(0);
  });

  it('is not inflated by solving more challenges at the same quality', () => {
    expect(numeracyAverage(save(0, 300, 6))).toBe(numeracyAverage(save(0, 1500, 30)));
  });
});

describe('getNumeracyGrade', () => {
  it('grades on the average, at its boundaries', () => {
    expect(getNumeracyGrade(75)).toBe('kuat');
    expect(getNumeracyGrade(74.9)).toBe('cukup');
    expect(getNumeracyGrade(50)).toBe('cukup');
    expect(getNumeracyGrade(49.9)).toBe('lemah');
  });
});

describe('getEndingTier', () => {
  it('gives the best ending only when cash and numeracy are both strong', () => {
    expect(getEndingTier(save(320000, 600, 6))).toBe('baik');
  });

  // The regression this change exists for.
  it('refuses the best ending to a farmed fortune with weak numeracy', () => {
    expect(getEndingTier(save(2000000, 1200, 40))).toBe('pas_pasan');
  });

  it('caps a rich but hint-dependent player at the middle ending', () => {
    // average 60 -> 'cukup', despite cash far above the 'baik' line
    expect(getEndingTier(save(900000, 360, 6))).toBe('cukup');
  });

  it('caps a sharp player with a thin till at what the cash allows', () => {
    expect(getEndingTier(save(225000, 600, 6))).toBe('cukup');
    expect(getEndingTier(save(100000, 600, 6))).toBe('pas_pasan');
  });

  it('holds at the cash boundaries when numeracy is strong', () => {
    expect(getEndingTier(save(320000, 600, 6))).toBe('baik');
    expect(getEndingTier(save(319999, 600, 6))).toBe('cukup');
    expect(getEndingTier(save(220000, 600, 6))).toBe('cukup');
    expect(getEndingTier(save(219999, 600, 6))).toBe('pas_pasan');
  });

  // Upgrades cost cash. Without counting what was spent, buying them would
  // drag the player toward a worse ending -- punishing them for using the
  // system the upgrades exist for.
  it('counts money sunk into upgrades as part of the co-op worth', () => {
    const bare = save(320000, 600, 6);
    expect(getEndingTier(bare)).toBe('baik');

    // same player, who spent 130000 of that till on two rak levels
    const invested = save(190000, 600, 6, {
      rak: 2,
      kulkas: 0,
      etalase: 0,
      gudang: 0,
    });
    expect(koperasiValue(invested)).toBe(320000);
    expect(getEndingTier(invested)).toBe('baik');
  });

  it('caps a rich, sharp player whose buyers are unhappy', () => {
    const none = { rak: 0, kulkas: 0, etalase: 0, gudang: 0 };
    expect(getEndingTier(save(900000, 600, 6, none, 3.5))).toBe('baik');
    expect(getEndingTier(save(900000, 600, 6, none, 3.4))).toBe('cukup');
    expect(getEndingTier(save(900000, 600, 6, none, 2.4))).toBe('pas_pasan');
  });

  it('does not credit upgrades that were never bought', () => {
    expect(koperasiValue(save(100, 600, 6))).toBe(100);
  });

  it('never exceeds either axis on its own', () => {
    // 20 is the scoring floor: every challenge brute-forced to the solution
    expect(getEndingTier(save(10000000, 20 * 50, 50))).toBe('pas_pasan');
  });
});
