import { EndingTier, GameSaveState } from '../types/game';
import { EndingInputs, getEndingTier, koperasiValue, numeracyAverage } from './endingTier';
import { formatRupiah } from './storage';
import { MAX_UPGRADE_LEVEL, UPGRADE_KEYS, UpgradeLevels, clampLevel } from './upgrades';

/**
 * How far the co-op has come. The stage is worked out from the save each time
 * and never stored, so it cannot disagree with the numbers beside it, and it
 * can slip back when the service does.
 */

export type StageId = 1 | 2 | 3 | 4;
export type CoopState = EndingInputs & Pick<GameSaveState, 'chapter' | 'storyCompleted'>;

export interface Stage {
  id: StageId;
  name: string;
  about: string;
  /** Fittings can be bought up to this level while the co-op is here. */
  maxLevel: number;
  /** What changes on arrival, for the announcement. */
  opens: string;
}

export const STAGES: Stage[] = [
  { id: 1, name: 'Rintisan', about: 'Rak hampir kosong dan kas menipis. Rapikan dasarnya dulu.', maxLevel: 1, opens: '' },
  { id: 2, name: 'Berkembang', about: 'Pembeli mulai percaya. Saatnya menambah perabot dan stok.', maxLevel: 2, opens: 'Perabot koperasi kini bisa dinaikkan sampai level 2.' },
  { id: 3, name: 'Mandiri', about: 'Koperasi membiayai dirinya sendiri dan catatannya rapi.', maxLevel: 3, opens: 'Perabot koperasi kini bisa dinaikkan sampai level 3.' },
  { id: 4, name: 'Percontohan', about: 'Sekolah lain datang belajar ke koperasi SMPN 3 Besuki.', maxLevel: 3, opens: 'Koperasi kita menjadi percontohan bagi sekolah lain.' },
];

export interface Target {
  label: string;
  now: string;
  goal: string;
  /** 0..1, for the bar. */
  share: number;
  met: boolean;
}

export const totalLevels = (u: UpgradeLevels) => UPGRADE_KEYS.reduce((n, k) => n + clampLevel(u[k]), 0);

const atLeast = (label: string, value: number, goal: number, show: (n: number) => string): Target => ({
  label,
  now: show(value),
  goal: show(goal),
  share: Math.max(0, Math.min(1, value / goal)),
  met: value >= goal,
});
const count = (n: number) => String(Math.floor(n));
const stars = (n: number) => (Math.floor(n * 10) / 10).toFixed(1).replace('.', ',');

/** What it takes to reach a stage from the one before it. */
export function targetsFor(stage: StageId, s: CoopState): Target[] {
  const value = (goal: number) => atLeast('Nilai koperasi (kas + perabot)', koperasiValue(s), goal, formatRupiah);
  const levels = (goal: number) => atLeast('Jumlah level perabot', totalLevels(s.upgrades), goal, count);
  const chapter = (goal: number, label: string): Target => {
    const met = s.storyCompleted || s.chapter >= goal;
    return { label, now: met ? 'Selesai' : `Bab ${s.chapter}`, goal: `Bab ${goal}`, share: met ? 1 : s.chapter / goal, met };
  };
  const service = (goal: number) => atLeast('Kepuasan pembeli', s.satisfaction, goal, stars);
  const sums = (goal: number) => atLeast('Rata-rata poin per soal', numeracyAverage(s), goal, count);
  switch (stage) {
    case 2:
      return [chapter(3, 'Papan harga terpasang'), value(200000), levels(1)];
    case 3:
      return [chapter(5, 'Buku kas sudah diaudit'), value(320000), levels(3), service(3.5), sums(50)];
    case 4:
      return [
        { label: 'SHU sudah dibagikan', now: s.storyCompleted ? 'Selesai' : 'Belum', goal: 'Bab 6', share: s.storyCompleted ? 1 : 0, met: s.storyCompleted },
        value(600000), atLeast('Jenis perabot yang dimiliki', UPGRADE_KEYS.filter((k) => s.upgrades[k] > 0).length, UPGRADE_KEYS.length, count), levels(6), service(4.2), sums(75),
      ];
    default:
      return [];
  }
}

export function coopStage(s: CoopState): Stage {
  let at = STAGES[0];
  for (const next of STAGES.slice(1)) {
    if (!targetsFor(next.id, s).every((t) => t.met)) break;
    at = next;
  }
  return at;
}

export const nextStage = (stage: Stage): Stage | null => STAGES[stage.id] ?? null;

/** The highest level a fitting may be bought to now. Levels already owned stay. */
export const levelCap = (s: CoopState) => Math.min(MAX_UPGRADE_LEVEL, coopStage(s).maxLevel);

/** How the story turns out: the grade, and above it the co-op others copy. */
export function outcome(s: CoopState): EndingTier {
  const tier = getEndingTier(s);
  return tier === 'baik' && coopStage(s).id === 4 ? 'juara' : tier;
}

/* ---------- Skor papan peringkat ---------- */

/** Four qualities worth 1000 together, plus a little for steady practice. */
export function leaderScore(s: CoopState): number {
  const quality =
    numeracyAverage(s) * 4 +
    Math.max(0, Math.min(5, s.satisfaction)) * 40 +
    Math.min(200, koperasiValue(s) / 3000) +
    (totalLevels(s.upgrades) / (UPGRADE_KEYS.length * MAX_UPGRADE_LEVEL)) * 200;
  return Math.floor(quality) + Math.floor(s.numeracyPoints / 20);
}
