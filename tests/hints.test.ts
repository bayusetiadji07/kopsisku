/**
 * Three wrong answers used to escalate all the way to the worked solution,
 * which prints the final number. The player never asked for it, so guessing
 * paid: wrong, wrong, wrong, read the answer. These cases pin the rule that
 * replaced it, and the line it must not cross.
 */
import { describe, expect, it } from 'vitest';
import {
  HintLevel,
  MAX_AUTO_HINT_LEVEL,
  MAX_HINT_LEVEL,
  hintLevelAfterRequest,
  hintLevelAfterWrongAnswer,
  nextRequestRevealsAnswer,
} from '../src/utils/hints';

describe('hintLevelAfterWrongAnswer', () => {
  it('opens the first hints as the player struggles', () => {
    expect(hintLevelAfterWrongAnswer(0)).toBe(1);
    expect(hintLevelAfterWrongAnswer(1)).toBe(2);
  });

  it('never reaches the worked solution on its own', () => {
    expect(hintLevelAfterWrongAnswer(2)).toBe(2);
    // the regression: any number of wrong answers must stall below the answer
    let level: HintLevel = 0;
    for (let i = 0; i < 25; i++) level = hintLevelAfterWrongAnswer(level);
    expect(level).toBe(MAX_AUTO_HINT_LEVEL);
    expect(level).toBeLessThan(MAX_HINT_LEVEL);
  });

  it('leaves a level the player already asked for alone', () => {
    expect(hintLevelAfterWrongAnswer(3)).toBe(3);
  });
});

describe('hintLevelAfterRequest', () => {
  it('can reach the worked solution, because asking is the point', () => {
    expect(hintLevelAfterRequest(2)).toBe(MAX_HINT_LEVEL);
  });

  it('stops at the top', () => {
    expect(hintLevelAfterRequest(MAX_HINT_LEVEL)).toBe(MAX_HINT_LEVEL);
  });

  it('is the only way past the auto ceiling', () => {
    let level: HintLevel = 0;
    for (let i = 0; i < 10; i++) level = hintLevelAfterWrongAnswer(level);
    expect(level).toBe(MAX_AUTO_HINT_LEVEL);
    expect(hintLevelAfterRequest(level)).toBe(MAX_HINT_LEVEL);
  });
});

describe('nextRequestRevealsAnswer', () => {
  it('warns only on the step that uncovers the answer', () => {
    expect(nextRequestRevealsAnswer(0)).toBe(false);
    expect(nextRequestRevealsAnswer(1)).toBe(false);
    expect(nextRequestRevealsAnswer(2)).toBe(true);
    expect(nextRequestRevealsAnswer(3)).toBe(false);
  });
});
