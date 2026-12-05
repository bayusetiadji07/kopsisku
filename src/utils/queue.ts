/**
 * Rules for the break-time queue at the co-op counter.
 *
 * Waiting used to be theatre: a customer's mood climbed to `impatient`, the
 * icon above their head shook faster, and that was the whole of it. Nothing
 * in src/ read that mood, so a pupil could stand at the counter for the full
 * forty seconds and never leave, and serving nobody cost nothing.
 */

/** Mood turns impatient here; the player gets this long as a warning. */
export const IMPATIENT_AFTER = 20;

/** And gives up here. Twelve seconds of a shaking icon before they walk. */
export const WALKOUT_AFTER = 32;

/** What one abandoned customer does to the co-op's reputation. */
export const WALKOUT_SATISFACTION_COST = 0.3;

/** How long a customer who walked out stays away. */
export const WALKOUT_COOLDOWN = 14;

/** How long a served customer stays away before shopping again. */
export const SERVED_COOLDOWN = 3.5;

/** The floor and ceiling the save allows for satisfaction. */
export const MIN_SATISFACTION = 1;
export const MAX_SATISFACTION = 5;

export function hasGivenUp(waitSeconds: number): boolean {
  return waitSeconds >= WALKOUT_AFTER;
}

export function isImpatient(waitSeconds: number): boolean {
  return waitSeconds >= IMPATIENT_AFTER;
}

/** Seconds of warning left before this customer walks. */
export function secondsBeforeWalkout(waitSeconds: number): number {
  return Math.max(0, WALKOUT_AFTER - waitSeconds);
}

export function satisfactionAfterWalkout(current: number): number {
  return Math.max(
    MIN_SATISFACTION,
    Math.min(MAX_SATISFACTION, current - WALKOUT_SATISFACTION_COST)
  );
}
