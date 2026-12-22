/** Favours for the neighbours: when they open, what they pay, and what they must never touch. */
import { describe, expect, it } from 'vitest';
import { createInitialSaveState } from '../src/data/storyData';
import {
  BONUS, EMPTY_BONUS, askers, bonusDone, bonusState, bonusStop, dropBonus, finishBonus, parseBonus, rewardOf, takeBonus,
} from '../src/utils/bonus';
import { leaderScore } from '../src/utils/coop';
import { getEndingTier, numeracyAverage } from '../src/utils/endingTier';
import { getWorldMap } from '../src/world/mapData';

const at = (chapter: number, storyCompleted = false) => ({ chapter, storyCompleted });
const [first] = BONUS;

describe('bonus missions', () => {
  it('has one for every character who lives here, each standing where it says', () => {
    expect(new Set(BONUS.map((b) => b.id)).size).toBe(BONUS.length);
    expect(new Set(BONUS.map((b) => b.from.id)).size).toBe(BONUS.length);
    for (const b of BONUS) {
      for (const p of [b.from, ...(b.then ? [b.then.to] : [])]) {
        expect(getWorldMap(p.map).npcs.some((n) => n.interactId === p.id), `${b.id}: ${p.name}`).toBe(true);
      }
      expect(b.make(8).id).toBe(`bonus_${b.id}`);
      expect(b.score).toBeGreaterThan(0);
      expect(b.saku).toBeGreaterThan(0);
    }
  });

  it('opens with the chapters, and all at once after the story', () => {
    expect(askers(EMPTY_BONUS, 1, at(1)).length).toBeGreaterThan(0);
    expect(askers(EMPTY_BONUS, 1, at(1)).every((b) => b.chapter === 1)).toBe(true);
    expect(askers(EMPTY_BONUS, 1, at(1, true))).toHaveLength(BONUS.length);
  });

  it('goes from asked to done, one at a time', () => {
    let log = takeBonus(EMPTY_BONUS, first.id);
    expect(bonusState(log, first, 1, at(1))).toBe('jalan');
    expect(askers(log, 1, at(6))).toEqual([]);
    expect(takeBonus(log, BONUS[1].id)).toBe(log);
    expect(bonusStop(log)?.at.id).toBe(first.from.id);
    log = { ...log, active: { id: first.id, solved: true } };
    expect(bonusStop(log)?.at.id).toBe(first.then!.to.id);
    log = finishBonus(log, 1);
    expect(log.active).toBeNull();
    expect(bonusDone(log)).toBe(1);
    expect(bonusState(log, first, 1, at(1))).toBe('besok');
    expect(bonusState(log, first, 2, at(1))).toBe('ulang');
  });

  it('pays half when repeated, and nothing for giving up', () => {
    const log = finishBonus(takeBonus(EMPTY_BONUS, first.id), 1);
    expect(rewardOf(EMPTY_BONUS, first)).toEqual({ score: first.score, saku: first.saku });
    expect(rewardOf(log, first).score).toBe(first.score / 2);
    for (const b of BONUS) expect(rewardOf(finishBonus(takeBonus(EMPTY_BONUS, b.id), 1), b).saku % 1000).toBe(0);
    expect(dropBonus(takeBonus(EMPTY_BONUS, first.id))).toEqual(EMPTY_BONUS);
  });

  it('survives a broken or edited file', () => {
    for (const raw of [null, '{oops', '[]', '5', '{"done":{"struk":{"day":"x"}},"active":{"id":"hantu"}}']) expect(parseBonus(raw)).toEqual(EMPTY_BONUS);
    const log = finishBonus(takeBonus(EMPTY_BONUS, first.id), 3);
    expect(parseBonus(JSON.stringify(log))).toEqual(log);
  });
});

describe('score for favours', () => {
  const save = createInitialSaveState('Alya', 'smp-biru');
  const answers = { ...save, cash: 400000, satisfaction: 5, numeracyPoints: 500, challengesSolved: 10, categoryStats: { ...save.categoryStats, Bilangan: { attempts: 10, correct: 10, points: 500 } } };
  const helped = { ...answers, numeracyPoints: answers.numeracyPoints + 1360 };

  it('lifts the board but not the grade for understanding', () => {
    expect(numeracyAverage(helped)).toBe(50);
    expect(getEndingTier(helped)).toBe(getEndingTier(answers));
    expect(leaderScore(helped)).toBe(leaderScore(answers) + 68);
  });

  it('stays within what the board accepts', () => {
    const best = { ...helped, cash: 9e8, upgrades: { rak: 9, kulkas: 9, etalase: 9, gudang: 9 }, categoryStats: { ...save.categoryStats, Data: { attempts: 10, correct: 10, points: 1000 } }, numeracyPoints: 3000 };
    const capped = { ...best, upgrades: { rak: 3, kulkas: 3, etalase: 3, gudang: 3 } };
    expect(leaderScore(capped)).toBeLessThanOrEqual(1001 + capped.numeracyPoints / 20);
  });
});
