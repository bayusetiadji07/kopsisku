export type HintLevel = 0 | 1 | 2 | 3;

/** Konsep, langkah, pembahasan. Level 0 is "no hint shown yet". */
export const MAX_HINT_LEVEL: HintLevel = 3;

/**
 * The highest hint a wrong answer will reveal on its own.
 *
 * Level 3 is the worked solution and it contains the final number, so
 * leaving auto-escalation to run all the way there meant three wrong
 * guesses put the answer on screen without the player ever asking. That
 * rewarded guessing over working it out, and it made the 20-point scoring
 * floor the only consequence. Help is still one click away -- this is a
 * game for twelve-year-olds, not an exam -- but taking it is now a choice.
 */
export const MAX_AUTO_HINT_LEVEL: HintLevel = 2;

/** What a wrong answer moves the hint level to. */
export function hintLevelAfterWrongAnswer(current: HintLevel): HintLevel {
  if (current >= MAX_AUTO_HINT_LEVEL) return current;
  return (current + 1) as HintLevel;
}

/** What the hint button moves it to; this one can reach the solution. */
export function hintLevelAfterRequest(current: HintLevel): HintLevel {
  if (current >= MAX_HINT_LEVEL) return current;
  return (current + 1) as HintLevel;
}

/** True when the next request would uncover the answer itself. */
export function nextRequestRevealsAnswer(current: HintLevel): boolean {
  return current >= MAX_AUTO_HINT_LEVEL && current < MAX_HINT_LEVEL;
}
