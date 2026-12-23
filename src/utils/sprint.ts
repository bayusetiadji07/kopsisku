import { GradeLevel } from '../types/game';
import { GOODS, Good } from './serve';
import { formatRupiah as rp } from './storage';

/**
 * Quick sums on the board in the yard: half a minute to a minute of what a
 * till asks for all day long. Every miss is kept with the way to work it out,
 * for afterwards, when there is time to read.
 */
export type SprintId = 'kembalian' | 'bungkus' | 'nota';

export interface Sprint {
  id: SprintId;
  title: string;
  about: string;
  seconds: number;
  /** Net right answers for one, two and three stars. */
  goals: [number, number, number];
}

export const SPRINTS: Sprint[] = [
  { id: 'kembalian', title: 'Kembalian Kilat', about: 'Pilih kembalian yang tepat.', seconds: 45, goals: [3, 6, 9] },
  { id: 'bungkus', title: 'Pas di Kantong', about: 'Pilih barang yang jumlah harganya pas.', seconds: 60, goals: [2, 4, 6] },
  { id: 'nota', title: 'Periksa Nota', about: 'Nota ini cocok atau salah hitung?', seconds: 30, goals: [4, 7, 10] },
];
export const sprintById = (id: SprintId) => SPRINTS.find((s) => s.id === id)!;

/** Questions in a round without a clock, and what each star takes. */
export const CALM_ROUND = 10;
const CALM_GOALS = [5, 7, 9] as const;

export type Question = { key: string; how: string } & (
  | { kind: 'kembalian'; total: number; paid: number; answer: number; options: number[] }
  | { kind: 'bungkus'; target: number; goods: Good[]; sample: string[] }
  | { kind: 'nota'; line: string; shown: number; right: number; answer: boolean }
);

type Rand = () => number;
const int = (r: Rand, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const one = <T,>(r: Rand, xs: readonly T[]): T => xs[int(r, 0, xs.length - 1)];
function mixed<T>(r: Rand, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(r, 0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Counting on from the price to the note, the way a cashier does it. */
export function countUp(total: number, paid: number): string {
  const steps: string[] = [];
  let at = total;
  for (const unit of [1000, 5000, 10000, 50000]) {
    const next = Math.min(paid, Math.ceil(at / unit) * unit);
    if (next === at) continue;
    steps.push(`${rp(next - at)} sampai ${rp(next)}`);
    at = next;
  }
  if (at < paid) steps.push(`${rp(paid - at)} sampai ${rp(paid)}`);
  return `Hitung maju dari ${rp(total)}: ${steps.join(', lalu ')}. Kembaliannya ${rp(paid - total)}.`;
}

/** `level` climbs with the streak, so a round gets harder as it goes well. */
function kembalian(grade: GradeLevel, level: number, r: Rand): Question {
  const unit = grade === 9 && level > 0 ? 100 : 500;
  const paid = one(r, grade === 7 ? (level ? [10000, 20000] : [5000, 10000]) : grade === 8 ? (level ? [20000, 50000] : [10000, 20000]) : [20000, 50000, 100000]);
  // Never paid with a note far bigger than needed
  const total = int(r, Math.ceil((paid * 0.3) / unit), paid / unit - 1) * unit;
  const answer = paid - total;
  const near = [answer + 1000, answer - 1000, answer + 500, answer - 500, answer + 10000, answer - 10000, answer + 2000, answer + unit, answer - unit];
  const wrong = [...new Set(near)].filter((n) => n > 0 && n < paid && n !== answer);
  const options = mixed(r, [answer, ...mixed(r, wrong).slice(0, 3)]);
  return { kind: 'kembalian', key: `${total}/${paid}`, total, paid, answer, options, how: countUp(total, paid) };
}

function bungkus(grade: GradeLevel, level: number, r: Rand): Question {
  const dear = grade === 7 ? 6000 : 20000;
  const goods = mixed(r, GOODS.filter((g) => g.price < dear)).slice(0, 6);
  const count = Math.min(4, 2 + (level ? 1 : 0) + (grade === 9 ? 1 : 0));
  const chosen = goods.slice(0, count);
  const target = chosen.reduce((n, g) => n + g.price, 0);
  return {
    kind: 'bungkus',
    key: `${target}:${goods.map((g) => g.id).sort().join()}`,
    target,
    goods: mixed(r, goods),
    sample: chosen.map((g) => g.id),
    how: `Salah satu jawabannya: ${chosen.map((g) => `${g.name} ${rp(g.price)}`).join(' + ')} = ${rp(target)}.`,
  };
}

function nota(grade: GradeLevel, level: number, r: Rand): Question {
  const answer = r() < 0.5;
  let line: string;
  let right: number;
  let slips: number[];
  let how: string;
  if (r() < 0.6) {
    const qty = int(r, 2, grade === 7 ? (level ? 6 : 4) : grade === 8 ? 8 : 12);
    const price = int(r, 3, grade === 9 ? 15 : 9) * 500;
    const whole = Math.floor(price / 1000) * 1000;
    right = qty * price;
    line = `${qty} × ${rp(price)}`;
    slips = [right + price, right - price, right + 500, right - 500, right + 1000, right - 1000];
    how =
      whole && whole !== price
        ? `${qty} × ${rp(whole)} = ${rp(qty * whole)}, ditambah ${qty} × Rp500 = ${rp(qty * 500)}. Jumlahnya ${rp(right)}.`
        : `${qty} × ${price / 1000} = ${(qty * price) / 1000}, jadi ${rp(right)}.`;
  } else {
    const top = grade === 7 ? 19 : grade === 8 ? 39 : 79;
    const a = int(r, 3, top) * 500;
    const b = int(r, 3, top) * 500;
    right = a + b;
    line = `${rp(a)} + ${rp(b)}`;
    slips = [right + 1000, right - 1000, right + 500, right - 500];
    const [big, small] = a > b ? [a, b] : [b, a];
    const whole = Math.floor(small / 1000) * 1000;
    how =
      whole && whole !== small
        ? `${rp(big)} + ${rp(whole)} = ${rp(big + whole)}, ditambah ${rp(small - whole)} menjadi ${rp(right)}.`
        : `Tambahkan ${whole / 1000} ribu ke ${rp(big)}, menjadi ${rp(right)}.`;
  }
  const shown = answer ? right : one(r, slips.filter((n) => n > 0));
  return { kind: 'nota', key: `${line}=${shown}`, line, shown, right, answer, how: `${answer ? 'Notanya cocok.' : 'Notanya salah hitung.'} ${how}` };
}

const MAKE = { kembalian, bungkus, nota };

/** The next question, never the one just asked. */
export function nextQuestion(id: SprintId, grade: GradeLevel, right: number, last: string | null, rand: Rand = Math.random): Question {
  const level = right >= 4 ? 1 : 0;
  let q = MAKE[id](grade, level, rand);
  for (let i = 0; i < 8 && q.key === last; i++) q = MAKE[id](grade, level, rand);
  return q;
}

export const starsFor = (sprint: Sprint, right: number, wrong: number, timed: boolean) =>
  timed ? sprint.goals.filter((g) => right - wrong >= g).length : CALM_GOALS.filter((g) => right >= g).length;

/* ---------- Rekor dan hadiah harian ---------- */

export const SPRINT_SCORE = 10;

export interface SprintLog {
  /** Best net result against the clock. */
  best: Partial<Record<SprintId, number>>;
  /** Stars already paid for on that day, so playing on pays only for doing better. */
  paid: Partial<Record<SprintId, { day: number; stars: number }>>;
  rounds: number;
}
export const EMPTY_SPRINT: SprintLog = { best: {}, paid: {}, rounds: 0 };

export const paidToday = (log: SprintLog, id: SprintId, day: number) => (log.paid[id]?.day === day ? log.paid[id]!.stars : 0);

export function finishSprint(log: SprintLog, id: SprintId, day: number, result: { right: number; wrong: number; timed: boolean }) {
  const stars = starsFor(sprintById(id), result.right, result.wrong, result.timed);
  const before = paidToday(log, id, day);
  const net = Math.max(0, result.right - result.wrong);
  const record = result.timed && net > (log.best[id] ?? 0);
  return {
    stars,
    record,
    score: Math.max(0, stars - before) * SPRINT_SCORE,
    log: {
      best: record ? { ...log.best, [id]: net } : log.best,
      paid: { ...log.paid, [id]: { day, stars: Math.max(stars, before) } },
      rounds: log.rounds + 1,
    } satisfies SprintLog,
  };
}

const keyFor = (uid?: string | null) => `koperasi_juara_kilat_v1${uid ? `_${uid}` : ''}`;
const whole = (v: unknown, most: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= most;

export function parseSprint(raw: string | null): SprintLog {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<SprintLog> | null;
    const out: SprintLog = { best: {}, paid: {}, rounds: whole(v?.rounds, 1e6) ? v.rounds : 0 };
    for (const { id } of SPRINTS) {
      const best = v?.best?.[id];
      const paid = v?.paid?.[id];
      if (whole(best, 200)) out.best[id] = best;
      if (paid && whole(paid.day, 3650) && whole(paid.stars, 3)) out.paid[id] = { day: paid.day, stars: paid.stars };
    }
    return out;
  } catch {
    return EMPTY_SPRINT;
  }
}

export function loadSprint(uid?: string | null): SprintLog {
  try {
    return parseSprint(localStorage.getItem(keyFor(uid)));
  } catch {
    return EMPTY_SPRINT;
  }
}

export function persistSprint(log: SprintLog, uid?: string | null) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(log));
  } catch {
    // A full disk costs the records, not the game
  }
}

export function clearSprint(uid?: string | null) {
  try {
    localStorage.removeItem(keyFor(uid));
  } catch {
    // Ignore
  }
}
