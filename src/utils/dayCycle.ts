import { TimePhase } from '../types/game';

/**
 * One school day, in minutes after midnight. A minute passes in 1.2 seconds,
 * and tasks take the time they would take, so a day is played, not waited out.
 */
export const WAKE_EARLY = 285; // 04.45
export const WAKE_LATE = 375; // 06.15, after nodding off
export const RISE_BY = 360; // bangun pagi: sebelum 06.00
export const SCHOOL_OPENS = 405; // 06.45
export const SCHOOL_ENDS = 810; // 13.30
export const BEDTIME_FROM = 1140; // 19.00
export const SLEEP_BY = 1290; // tidur cepat: paling lambat 21.30
export const DAY_ENDS = 1320; // 22.00

/** Two breaks, so a longer day still brings the queue round often enough. */
const BREAKS = [
  [570, 630],
  [720, 780],
] as const;

export function getTimePhase(minutes: number): TimePhase {
  if (BREAKS.some(([a, b]) => minutes >= a && minutes < b)) return 'ISTIRAHAT';
  if (minutes < 375) return 'SUBUH';
  if (minutes < 630) return 'PAGI';
  if (minutes < 810) return 'SIANG';
  if (minutes < 1065) return 'PULANG';
  return 'MALAM';
}

/** The clock only runs forward: at or after `target`, stay where we are. */
export function atLeast(now: number, target: number): number {
  return Math.max(now, target);
}

/** The break this day still has coming, or now if both are over. */
export function nextBreak(now: number): number {
  const coming = BREAKS.find(([, end]) => now < end);
  return coming ? Math.max(now, coming[0] + 5) : now;
}

/** Work takes time, but never tips the player past the end of the day. */
export function spend(now: number, minutes: number): number {
  return Math.max(now, Math.min(DAY_ENDS - 1, now + minutes));
}

/** 04.45, as Indonesian timetables write it. */
export function jam(total: number): string {
  const m = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
}
