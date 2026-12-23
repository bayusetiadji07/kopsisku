import { ChallengeData, CategoryStats, GradeLevel, NumeracyCategory } from '../types/game';
import {
  generateDendaBuku, generateKaos, generateKlasemen, generateListrik, generateMading, generateMenuHemat, generateMuatan,
  generatePengumuman, generateRecehan, generateRonda, generateStruk, generateTimbang,
} from './bonusChallenges';
import {
  generateAnggaran, generateHitungLaci, generateImpas, generateJadwalPiket, generateKuorum, generateLabaRugi, generatePoster,
  generateStanBazar, generateSurvei,
} from './coopChallenges';
import {
  generateAmanah, generateBankSampah, generateBukuHarian, generateJadwalPagi, generateKelasBuNila, generateKerjaBakti,
  generateLabelGizi, generateLombaLari, generatePojokBaca,
} from './habitChallenges';
import {
  generateBab4AuditChallenge, generateHppMarginChallenge, generateKedaluwarsaChallenge, generateSimpananChallenge,
  generateStokOpnameChallenge, generateTitipanChallenge,
} from './numeracyEngine';
import { generateLayani } from './serve';
import {
  generateBukuUtang, generateDataCuaca, generateDataPengunjung, generateDiskonBertingkat, generateKemasUlang, generatePanenKebun,
  generatePesanStok, generateResepKantin, generateStrategiHarga,
} from './shopChallenges';

/**
 * Practice that follows the pupil. Whatever went wrong is written down with its
 * worked solution, and comes back with new figures after one day, then two,
 * then four. Each day two worksheets are set out: one that is due again, and
 * one from the topic that needs it most.
 */

type Make = (grade: GradeLevel) => ChallengeData;

/** Every kind of worksheet that can be made afresh, by the id it carries. */
export const BANK: Record<string, { category: NumeracyCategory; make: Make }> = {
  layani: { category: 'Bilangan', make: (g) => generateLayani(g) },
  buku_utang: { category: 'Persentase', make: generateBukuUtang },
  pesan_stok: { category: 'Konversi Satuan', make: generatePesanStok },
  resep_kantin: { category: 'Proporsi', make: generateResepKantin },
  data_perpus: { category: 'Data', make: generateDataPengunjung },
  panen_kebun: { category: 'Konversi Satuan', make: generatePanenKebun },
  strategi_harga: { category: 'Persentase', make: generateStrategiHarga },
  diskon_bertingkat: { category: 'Persentase', make: generateDiskonBertingkat },
  kemas_ulang: { category: 'Proporsi', make: generateKemasUlang },
  data_cuaca: { category: 'Data', make: generateDataCuaca },
  habit_jadwal_pagi: { category: 'Konversi Satuan', make: generateJadwalPagi },
  habit_amanah: { category: 'Persentase', make: generateAmanah },
  habit_lomba_lari: { category: 'Konversi Satuan', make: generateLombaLari },
  habit_label_gizi: { category: 'Persentase', make: generateLabelGizi },
  habit_kelas_bu_nila: { category: 'Data', make: generateKelasBuNila },
  habit_pojok_baca: { category: 'Proporsi', make: generatePojokBaca },
  habit_buku_harian: { category: 'Bilangan', make: generateBukuHarian },
  habit_kerja_bakti: { category: 'Proporsi', make: generateKerjaBakti },
  habit_bank_sampah: { category: 'Persentase', make: generateBankSampah },
  coop_anggaran: { category: 'Persentase', make: generateAnggaran },
  coop_poster: { category: 'Persentase', make: generatePoster },
  coop_piket: { category: 'Bilangan', make: generateJadwalPiket },
  coop_laci: { category: 'Bilangan', make: generateHitungLaci },
  coop_survei: { category: 'Data', make: generateSurvei },
  coop_impas: { category: 'Bilangan', make: generateImpas },
  coop_stan: { category: 'Konversi Satuan', make: generateStanBazar },
  coop_laba_rugi: { category: 'Data', make: generateLabaRugi },
  coop_kuorum: { category: 'Proporsi', make: generateKuorum },
  bonus_struk: { category: 'Bilangan', make: generateStruk },
  bonus_denda: { category: 'Bilangan', make: generateDendaBuku },
  bonus_klasemen: { category: 'Data', make: generateKlasemen },
  bonus_ronda: { category: 'Bilangan', make: generateRonda },
  bonus_pengumuman: { category: 'Bilangan', make: generatePengumuman },
  bonus_kaos: { category: 'Persentase', make: generateKaos },
  bonus_timbang: { category: 'Persentase', make: generateTimbang },
  bonus_muatan: { category: 'Bilangan', make: generateMuatan },
  bonus_listrik: { category: 'Konversi Satuan', make: generateListrik },
  bonus_recehan: { category: 'Bilangan', make: generateRecehan },
  bonus_mading: { category: 'Data', make: generateMading },
  bonus_menu: { category: 'Bilangan', make: generateMenuHemat },
  challenge_b2_hpp: { category: 'Persentase', make: generateHppMarginChallenge },
  challenge_b3_kedaluwarsa: { category: 'Persentase', make: generateKedaluwarsaChallenge },
  challenge_b4_bukukas: { category: 'Data', make: generateBab4AuditChallenge },
  challenge_b4_opname: { category: 'Persentase', make: generateStokOpnameChallenge },
  challenge_b5_titipan: { category: 'Proporsi', make: generateTitipanChallenge },
  challenge_b6_simpanan: { category: 'Bilangan', make: generateSimpananChallenge },
};

const TOPICS: NumeracyCategory[] = ['Bilangan', 'Konversi Satuan', 'Persentase', 'Data', 'Proporsi'];

/** The kind of worksheet behind an id, whether met in the world or as practice. */
export const familyOf = (id: string) => id.replace(/^latihan_/, '').replace(/_\d+$/, '');
export const isDrill = (id: string) => id.startsWith('latihan_');

const sample = <T,>(list: T[], random: () => number): T => list[Math.floor(random() * list.length)];
const keysOf = (c: NumeracyCategory) => Object.keys(BANK).filter((k) => BANK[k].category === c);

/**
 * The same kind of question with new figures, or one from the same topic when
 * the original belongs to a single moment. It only ever practises: no cash,
 * stock or habit changes hands.
 */
export function makeDrill(key: string, category: NumeracyCategory, grade: GradeLevel, random = Math.random): ChallengeData {
  const { make } = BANK[key] ?? BANK[sample(keysOf(category), random)];
  const c = make(grade);
  return {
    ...c,
    id: `latihan_${key}`,
    stationKind: 'kebiasaan',
    chapterLabel: 'Latihan Bu Rahma',
    minutes: 5,
    habit: undefined,
    goods: undefined,
    credit: undefined,
    triggersDeliveryBox: false,
    cashDeltaCorrect: 0,
    cashDeltaWrong: 0,
    satisfactionDeltaCorrect: 0,
    satisfactionDeltaWrong: 0,
  };
}

/* ---------- Buku kesalahan ---------- */

export interface Slip {
  title: string;
  ask: string;
  yours: string;
  konsep: string;
  cara: string;
}

export interface Entry {
  key: string;
  title: string;
  category: NumeracyCategory;
  /** The day it last went wrong, and the day it should come back. */
  day: number;
  due: number;
  /** Times it was done cleanly since, each after a longer wait. */
  level: number;
  slips: Slip[];
}

export interface PlanItem {
  key: string;
  title: string;
  category: NumeracyCategory;
  why: 'ulang' | 'lemah';
  done: boolean;
}

export interface Practice {
  book: Entry[];
  plan: { day: number; items: PlanItem[] } | null;
  /** Kinds set out lately, so the same one does not come up every day. */
  recent: string[];
}

export const EMPTY_PRACTICE: Practice = { book: [], plan: null, recent: [] };

/** Days until the next look, after each clean round. */
export const GAPS = [1, 2, 4];
export const MASTERED = GAPS.length;
const BOOK_MAX = 40;
const SLIPS_MAX = 4;

export const isMastered = (e: Entry) => e.level >= MASTERED;
export const dueOn = (p: Practice, day: number) => p.book.filter((e) => !isMastered(e) && e.due <= day).sort((a, b) => a.due - b.due || a.day - b.day);

/** Write down a wrong answer, with the way it should have gone. */
export function addSlip(p: Practice, c: ChallengeData, given: { step: number; yours: string }, day: number): Practice {
  const key = familyOf(c.id);
  const s = c.steps?.[given.step];
  const slip: Slip = {
    title: s?.title ?? c.stationTitle,
    ask: s?.prompt ?? c.prompt,
    yours: given.yours,
    konsep: (s ?? c).hints.konsep,
    cara: (s ?? c).hints.pembahasan,
  };
  const was = p.book.find((e) => e.key === key);
  // Yesterday's figures would only confuse next to today's
  const kept = was && was.day === day ? was.slips.filter((x) => x.title !== slip.title) : [];
  const entry: Entry = {
    key,
    title: was && isDrill(c.id) ? was.title : c.stationTitle,
    category: c.category,
    day,
    due: day + GAPS[0],
    level: 0,
    slips: [...kept, slip].slice(-SLIPS_MAX),
  };
  const book = [entry, ...p.book.filter((e) => e !== was)];
  while (book.length > BOOK_MAX) {
    const old = book.map(isMastered).lastIndexOf(true);
    book.splice(old > 0 ? old : book.length - 1, 1);
  }
  return { ...p, book };
}

/** A worksheet finished: clean ones on or after the due day move further off. */
export function finishSheet(p: Practice, id: string, clean: boolean, day: number): Practice {
  const key = familyOf(id);
  const book = p.book.map((e) => {
    if (e.key !== key || !clean || isMastered(e) || day < e.due) return e;
    const level = e.level + 1;
    return { ...e, level, due: day + (GAPS[level] ?? 0) };
  });
  const plan =
    p.plan && isDrill(id) ? { ...p.plan, items: p.plan.items.map((i) => (i.key === key ? { ...i, done: true } : i)) } : p.plan;
  return { ...p, book, plan };
}

/* ---------- Latihan hari ini ---------- */

export const PLAN_SIZE = 2;
export const PLAN_PAY = { score: 60, saku: 3000 };
/** Too little to go on before this many worksheets. */
export const OPENS_AFTER = 3;

type Stats = Record<NumeracyCategory, CategoryStats>;

/**
 * Topics from the one that needs most practice. One right and one wrong are
 * added to each, so a single lucky answer does not count as mastery and a
 * topic never met comes before one that goes well.
 */
export function weakTopics(stats: Stats): NumeracyCategory[] {
  const rate = (c: NumeracyCategory) => (stats[c].correct + 1) / (stats[c].attempts + 2);
  return [...TOPICS].sort((a, b) => rate(a) - rate(b) || stats[a].attempts - stats[b].attempts);
}

const titles = new Map<string, string>();
export function titleOf(key: string): string {
  if (!titles.has(key)) titles.set(key, BANK[key].make(8).stationTitle);
  return titles.get(key)!;
}

export function planFor(p: Practice, stats: Stats, day: number, random = Math.random): Practice {
  if (p.plan?.day === day) return p;
  const items: PlanItem[] = dueOn(p, day)
    .slice(0, 1)
    .map(({ key, title, category }) => ({ key, title, category, why: 'ulang', done: false }));
  for (const category of weakTopics(stats)) {
    if (items.length >= PLAN_SIZE) break;
    const all = keysOf(category).filter((k) => !items.some((i) => i.key === k));
    const fresh = all.filter((k) => !p.recent.includes(k));
    const key = sample(fresh.length ? fresh : all, random);
    items.push({ key, title: titleOf(key), category, why: 'lemah', done: false });
  }
  return { ...p, plan: { day, items }, recent: [...items.map((i) => i.key), ...p.recent].slice(0, 8) };
}

export const nextItem = (p: Practice, day: number) => (p.plan?.day === day ? p.plan.items.find((i) => !i.done) ?? null : null);
export const planDone = (p: Practice) => Boolean(p.plan?.items.length && p.plan.items.every((i) => i.done));

/* ---------- Simpanan, di samping simpanan utama ---------- */

const KEY = 'koperasi_juara_latihan_v1';
const keyFor = (uid?: string | null) => (uid ? `${KEY}_${uid}` : KEY);

const text = (v: unknown): v is string => typeof v === 'string' && v.length <= 1000;
const topic = (v: unknown): v is NumeracyCategory => TOPICS.includes(v as NumeracyCategory);
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);

/** Anything on disk may be old or edited by hand, so take only what fits. */
export function parsePractice(raw: string | null): Practice {
  try {
    const v = JSON.parse(raw ?? 'null') as { book?: unknown; plan?: { day?: unknown; items?: unknown }; recent?: unknown } | null;
    const seen = new Set<string>();
    const book: Entry[] = [];
    for (const e of list(v?.book)) {
      const { key, title, category, day, due, level } = e;
      if (!text(key) || seen.has(key) || !text(title) || !topic(category) || !whole(day) || !whole(due) || !whole(level)) continue;
      const slips = list(e.slips)
        .filter((s) => [s.title, s.ask, s.yours, s.konsep, s.cara].every(text))
        .slice(0, SLIPS_MAX)
        .map((s) => ({ title: s.title, ask: s.ask, yours: s.yours, konsep: s.konsep, cara: s.cara }) as Slip);
      if (!slips.length) continue;
      seen.add(key);
      book.push({ key, title, category, day, due, level: Math.min(level, MASTERED), slips });
    }
    const items = list(v?.plan?.items)
      .filter((i) => text(i.key) && text(i.title) && topic(i.category) && (i.why === 'ulang' || i.why === 'lemah'))
      .slice(0, PLAN_SIZE)
      .map((i) => ({ key: i.key, title: i.title, category: i.category, why: i.why, done: i.done === true }) as PlanItem);
    const day = v?.plan?.day;
    return {
      book: book.slice(0, BOOK_MAX),
      plan: whole(day) && items.length ? { day, items } : null,
      recent: Array.isArray(v?.recent) ? v.recent.filter(text).slice(0, 8) : [],
    };
  } catch {
    return EMPTY_PRACTICE;
  }
}

export function loadPractice(uid?: string | null): Practice {
  try {
    return parsePractice(localStorage.getItem(keyFor(uid)));
  } catch {
    return EMPTY_PRACTICE;
  }
}

export function persistPractice(p: Practice, uid?: string | null) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(p));
  } catch {
    // A full disk costs the notes, not the game
  }
}

export function clearPractice(uid?: string | null) {
  try {
    localStorage.removeItem(keyFor(uid));
  } catch {
    // Ignore
  }
}
