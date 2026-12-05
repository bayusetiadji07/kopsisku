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

/**
 * How long a served customer stays away before shopping again. It was 3.5,
 * which put them back in the line almost before the coin animation ended.
 */
export const SERVED_COOLDOWN = 15;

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

/**
 * Where everyone stands after the customer at `leavingIndex` steps away
 * from the counter, served or fed up.
 *
 * Positions used to be fixed for the whole game: a pupil was handed a
 * queueIndex when the map loaded and kept it forever, so the line never
 * moved. Serving the front of the queue instead shrank the queue's
 * capacity by one, which quietly dropped whoever happened to hold the
 * HIGHEST index -- you served Riko and Maya went home.
 *
 * Now the line behaves like a line: everyone behind the leaver steps
 * forward one place, and the leaver goes to the back, which is where
 * they rejoin once their cooldown ends.
 *
 * `indices` holds each member's current position; -1 means not queueing,
 * and those are left alone. The return value is positions in the same
 * order as the input.
 */
export function positionsAfterLeaving(
  indices: number[],
  leavingIndex: number
): number[] {
  const queueing = indices.filter((i) => i >= 0);
  if (queueing.length === 0 || leavingIndex < 0) return [...indices];
  const back = Math.max(...queueing);

  return indices.map((idx) => {
    if (idx < 0) return idx;
    if (idx === leavingIndex) return back;
    if (idx > leavingIndex) return idx - 1;
    return idx;
  });
}
