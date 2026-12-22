import { EndingTier, KoperasiUpgrades } from '../types/game';
import { investedValue } from './upgrades';

/**
 * Just the fields the ending grade reads. GameSaveState satisfies this
 * structurally, so callers pass the save itself -- but a test does not
 * have to build a whole save to exercise the rule.
 */
export interface EndingInputs {
  cash: number;
  numeracyPoints: number;
  challengesSolved: number;
  satisfaction: number;
  upgrades: KoperasiUpgrades;
  /** Points per category hold answers only, without the score for favours. */
  categoryStats?: Record<string, { points: number }>;
}

/**
 * What the co-op is worth: the till plus everything sunk into its fittings.
 * Grading on the till alone would push the player away from the upgrade shop,
 * punishing them for using the system this all exists for.
 */
export function koperasiValue(save: EndingInputs): number {
  return save.cash + investedValue(save.upgrades);
}

export type NumeracyGrade = 'kuat' | 'cukup' | 'lemah';

const TIER_ORDER: EndingTier[] = ['pas_pasan', 'cukup', 'baik'];

/**
 * Average points per solved challenge, 20..100 by construction of the
 * scoring in ChallengePanel (full marks minus hint and wrong-attempt
 * penalties, floored at 20).
 *
 * Deliberately the average and not `numeracyPoints` itself: the running
 * total climbs with every extra free-roam challenge whether or not the
 * player understood any of them, so grading on it would reward grinding.
 * The average only climbs by answering well. Score for favours is left out
 * for the same reason.
 */
export function numeracyAverage(save: EndingInputs): number {
  const answered = Object.values(save.categoryStats ?? {}).reduce((n, c) => n + c.points, 0);
  return Math.min(100, (answered || save.numeracyPoints) / Math.max(1, save.challengesSolved));
}

export function getNumeracyGrade(average: number): NumeracyGrade {
  if (average >= 75) return 'kuat';
  if (average >= 50) return 'cukup';
  return 'lemah';
}

function tierFromCash(cash: number): EndingTier {
  if (cash >= 320000) return 'baik';
  if (cash >= 220000) return 'cukup';
  return 'pas_pasan';
}

function tierFromNumeracy(grade: NumeracyGrade): EndingTier {
  if (grade === 'kuat') return 'baik';
  if (grade === 'cukup') return 'cukup';
  return 'pas_pasan';
}

function tierFromService(satisfaction: number): EndingTier {
  if (satisfaction >= 3.5) return 'baik';
  if (satisfaction >= 2.5) return 'cukup';
  return 'pas_pasan';
}

/**
 * The ending takes the LOWEST of the three: a co-operative has to be
 * solvent, well run and liked by the people it serves. Cash alone used to decide this, which meant a
 * player could reach the best ending by grinding repeatable free-roam
 * challenges while reading every worked solution -- the opposite of what
 * the game is teaching.
 */
export function getEndingTier(save: EndingInputs): EndingTier {
  const byCash = tierFromCash(koperasiValue(save));
  const byNumeracy = tierFromNumeracy(
    getNumeracyGrade(numeracyAverage(save))
  );
  return TIER_ORDER[
    Math.min(
      ...[byCash, byNumeracy, tierFromService(save.satisfaction)].map((t) =>
        TIER_ORDER.indexOf(t)
      )
    )
  ];
}
