import { describe, expect, it } from 'vitest';
import {
  IMPATIENT_AFTER,
  MIN_SATISFACTION,
  WALKOUT_AFTER,
  hasGivenUp,
  isImpatient,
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
