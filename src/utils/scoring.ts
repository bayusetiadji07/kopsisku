import { HintLevel } from './hints';

const HINT_COST: Record<HintLevel, number> = { 0: 0, 1: 20, 2: 40, 3: 70 };

/** Points for one answer: help and wrong guesses cost, down to a floor of 20. */
export function pointsFor(hintLevel: HintLevel, wrongAttempts: number): number {
  return Math.max(20, 100 - HINT_COST[hintLevel] - wrongAttempts * 10);
}

/**
 * A multi-step problem is still one problem. The ending grade averages points
 * per problem out of 100, so four steps must not be worth 400.
 */
export function pointsForSteps(steps: { hintLevel: HintLevel; wrongAttempts: number }[]): number {
  if (steps.length === 0) return 100;
  const sum = steps.reduce((n, s) => n + pointsFor(s.hintLevel, s.wrongAttempts), 0);
  return Math.round(sum / steps.length);
}

/** Can this drawer make this exact change? */
export function canGiveChange(drawer: { value: number; count: number }[], amount: number): boolean {
  let reachable = new Set([0]);
  for (const { value, count } of drawer) {
    const next = new Set(reachable);
    for (const r of reachable) {
      for (let n = 1; n <= count && r + n * value <= amount; n++) next.add(r + n * value);
    }
    reachable = next;
  }
  return reachable.has(amount);
}
