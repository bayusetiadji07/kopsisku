import { describe, expect, it } from 'vitest';
import {
  IMPATIENT_AFTER,
  MIN_SATISFACTION,
  WALKOUT_AFTER,
  hasGivenUp,
  isImpatient,
  positionsAfterLeaving,
  satisfactionAfterWalkout,
  secondsBeforeWalkout,
} from '../src/utils/queue';

describe('giving up', () => {
  it('waits out the whole patience before walking', () => {
    expect(hasGivenUp(0)).toBe(false);
    expect(hasGivenUp(WALKOUT_AFTER - 0.1)).toBe(false);
    expect(hasGivenUp(WALKOUT_AFTER)).toBe(true);
  });

  it('warns before it bites, so a walkout is never a surprise', () => {
    expect(IMPATIENT_AFTER).toBeLessThan(WALKOUT_AFTER);
    expect(isImpatient(IMPATIENT_AFTER)).toBe(true);
    expect(hasGivenUp(IMPATIENT_AFTER)).toBe(false);
    expect(secondsBeforeWalkout(IMPATIENT_AFTER)).toBeGreaterThan(5);
  });

  it('counts the warning down to nothing', () => {
    expect(secondsBeforeWalkout(0)).toBe(WALKOUT_AFTER);
    expect(secondsBeforeWalkout(WALKOUT_AFTER + 10)).toBe(0);
  });
});

describe('satisfactionAfterWalkout', () => {
  it('costs reputation', () => {
    expect(satisfactionAfterWalkout(4)).toBeLessThan(4);
  });

  it('never falls through the floor the save allows', () => {
    expect(satisfactionAfterWalkout(MIN_SATISFACTION)).toBe(MIN_SATISFACTION);
    expect(satisfactionAfterWalkout(-5)).toBe(MIN_SATISFACTION);
  });

  it('is survivable: several walkouts still leave a shop worth running', () => {
    let sat = 4;
    for (let i = 0; i < 3; i++) sat = satisfactionAfterWalkout(sat);
    expect(sat).toBeGreaterThan(MIN_SATISFACTION + 1.5);
  });
});

describe('positionsAfterLeaving', () => {
  it('moves everyone behind the leaver one place forward', () => {
    // Riko 0, Nabila 1, Bagus 2, Maya 3; Riko is served
    expect(positionsAfterLeaving([0, 1, 2, 3], 0)).toEqual([3, 0, 1, 2]);
  });

  it('sends the leaver to the back, not out of the game', () => {
    const after = positionsAfterLeaving([0, 1, 2, 3], 0);
    expect(after[0]).toBe(3);
    expect(new Set(after)).toEqual(new Set([0, 1, 2, 3]));
  });

  it('leaves those already ahead of the leaver where they are', () => {
    expect(positionsAfterLeaving([0, 1, 2, 3], 2)).toEqual([0, 1, 3, 2]);
  });

  // The regression: serving used to drop whoever held the highest index.
  it('never removes a customer the player did not serve', () => {
    const before = [0, 1, 2, 3];
    const after = positionsAfterLeaving(before, 0);
    expect(after.filter((i) => i >= 0)).toHaveLength(before.length);
  });

  it('ignores anyone who is not in the queue', () => {
    expect(positionsAfterLeaving([-1, 0, -1, 1], 0)).toEqual([-1, 1, -1, 0]);
  });

  it('is a no-op when nobody is queueing', () => {
    expect(positionsAfterLeaving([-1, -1], 0)).toEqual([-1, -1]);
  });

  it('handles a queue of one', () => {
    expect(positionsAfterLeaving([0], 0)).toEqual([0]);
  });

  it('keeps positions a permutation however often someone leaves', () => {
    let pos = [0, 1, 2, 3];
    for (let i = 0; i < 12; i++) pos = positionsAfterLeaving(pos, 0);
    expect(new Set(pos)).toEqual(new Set([0, 1, 2, 3]));
  });
});
