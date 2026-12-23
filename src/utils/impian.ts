import { GradeLevel } from '../types/game';
import { formatRupiah as rp } from './storage';

/**
 * What the co-op saves up for together. Members chip in every day, the shop
 * adds part of that day's profit, and the school pays a fifth of the price.
 * The player works out how many days it takes before each plan begins.
 */
export type DreamId = 'kipas' | 'bacaan' | 'cuci' | 'wisata';

export interface Dream {
  id: DreamId;
  title: string;
  about: string;
  price: number;
  /** Pupils who put in IURAN each every day. */
  members: number;
  perk: string;
}

export const DREAMS: Dream[] = [
  { id: 'kipas', title: 'Kipas angin kelas', about: 'Dua kipas untuk 7A dan 7B, supaya siang tidak gerah.', price: 100000, members: 12, perk: 'Ceria turun lebih lambat' },
  { id: 'bacaan', title: 'Buku perpustakaan', about: 'Satu rak buku cerita baru untuk Pak Budi.', price: 175000, members: 15, perk: 'Membaca di Pojok Baca lebih menghibur' },
  { id: 'cuci', title: 'Tempat cuci tangan', about: 'Wastafel dan sabun di depan kantin.', price: 250000, members: 20, perk: 'Badan bersih lebih lama' },
  { id: 'wisata', title: 'Studi wisata', about: 'Sewa angkot ke Pantai Pasir Putih untuk para pengurus.', price: 500000, members: 30, perk: 'Semua pulang gembira, fotonya dipajang di papan' },
];
export const dreamById = (id: DreamId) => DREAMS.find((d) => d.id === id)!;

export const IURAN = 1000;
/** The school pays this part of every price. */
export const SCHOOL_PERCENT = 20;
/** What the shop can promise from each day's profit. */
export const SHARES = [10000, 15000, 25000] as const;
/** What the player can add from their own purse, once a day. */
export const GIFTS = [1000, 2000, 5000] as const;

export const schoolPart = (d: Dream) => (d.price * SCHOOL_PERCENT) / 100;
export const target = (d: Dream) => d.price - schoolPart(d);
export const duesOf = (d: Dream) => d.members * IURAN;

export interface Plan {
  id: DreamId;
  share: number;
  since: number;
}
export interface Entry {
  day: number;
  dues: number;
  profit: number;
  gift: number;
}
export interface Fund {
  saved: number;
  plan: Plan | null;
  done: { id: DreamId; day: number }[];
  /** Dreams whose sum has already paid its score. */
  scored: DreamId[];
  /** What the co-op was worth when this day began, to tell its profit. */
  morning: { day: number; value: number } | null;
  book: Entry[];
}

export const EMPTY_FUND: Fund = { saved: 0, plan: null, done: [], scored: [], morning: null, book: [] };

export const isDone = (f: Fund, id: DreamId) => f.done.some((d) => d.id === id);
export const missing = (f: Fund, d: Dream) => Math.max(0, target(d) - f.saved);
export const isReady = (f: Fund) => f.plan !== null && missing(f, dreamById(f.plan.id)) === 0;

/** Whole days until there is enough: a part of a day is still a day. */
export const daysLeft = (f: Fund, d: Dream, share: number) => Math.ceil(missing(f, d) / (duesOf(d) + share));

/** What the player is given to work with. Each grade is told less. */
export function facts(grade: GradeLevel, f: Fund, d: Dream, share: number): { label: string; value: string }[] {
  const saved = { label: 'Sudah ada di kaleng', value: rp(f.saved) };
  const shop = { label: 'Dari untung koperasi', value: `${rp(share)} per hari` };
  if (grade === 7)
    return [{ label: 'Yang harus dikumpulkan', value: rp(target(d)) }, saved, { label: 'Iuran anggota', value: `${rp(duesOf(d))} per hari` }, shop];
  const dues = { label: 'Iuran anggota', value: `${d.members} siswa × ${rp(IURAN)} per hari` };
  if (grade === 8) return [{ label: 'Harga', value: rp(d.price) }, { label: 'Bantuan sekolah', value: rp(schoolPart(d)) }, saved, dues, shop];
  return [{ label: 'Harga', value: rp(d.price) }, { label: 'Bantuan sekolah', value: `${SCHOOL_PERCENT}% dari harga` }, saved, dues, shop];
}

/** The way to the answer, one line for each step. */
export function working(grade: GradeLevel, f: Fund, d: Dream, share: number): string[] {
  const daily = duesOf(d) + share;
  const left = missing(f, d);
  const days = daysLeft(f, d, share);
  const steps: string[] = [];
  if (grade === 9) steps.push(`Bantuan sekolah: ${SCHOOL_PERCENT}% × ${rp(d.price)} = ${rp(schoolPart(d))}`);
  const need = grade === 7 ? rp(target(d)) : `${rp(d.price)} − ${rp(schoolPart(d))}`;
  steps.push(`Yang masih kurang: ${need} − ${rp(f.saved)} = ${rp(left)}`);
  const dues = grade === 7 ? rp(duesOf(d)) : `${d.members} × ${rp(IURAN)}`;
  steps.push(`Terkumpul tiap hari: ${dues} + ${rp(share)} = ${rp(daily)}`);
  const exact = left % daily === 0;
  steps.push(
    exact
      ? `${rp(left)} : ${rp(daily)} = ${days} hari`
      : `${days - 1} hari baru terkumpul ${rp((days - 1) * daily)}, ${days} hari sudah ${rp(days * daily)}`
  );
  return steps;
}

/** Score for the sum, by how many tries it took. Each dream pays once. */
export const sumScore = (tries: number) => (tries <= 1 ? 30 : tries === 2 ? 15 : 5);

export function startPlan(f: Fund, id: DreamId, share: number, day: number, tries: number): { fund: Fund; score: number } {
  if (isDone(f, id)) return { fund: f, score: 0 };
  const first = !f.scored.includes(id);
  return {
    fund: { ...f, plan: { id, share, since: day }, scored: first ? [...f.scored, id] : f.scored },
    score: first ? sumScore(tries) : 0,
  };
}

const KEEP = 30;
function enter(f: Fund, day: number, add: Partial<Entry>): Fund {
  const last = f.book[f.book.length - 1];
  const base = last?.day === day ? last : { day, dues: 0, profit: 0, gift: 0 };
  const entry = { day, dues: base.dues + (add.dues ?? 0), profit: base.profit + (add.profit ?? 0), gift: base.gift + (add.gift ?? 0) };
  const put = (add.dues ?? 0) + (add.profit ?? 0) + (add.gift ?? 0);
  return { ...f, saved: f.saved + put, book: [...(last?.day === day ? f.book.slice(0, -1) : f.book), entry].slice(-KEEP) };
}

export const give = (f: Fund, day: number, amount: number): Fund => enter(f, day, { gift: amount });

/**
 * Close the day: members' dues go in, and the shop's promise out of what it
 * earned today. Money that was there in the morning is never touched, so a
 * bad day slows the dream down instead of eating the capital.
 */
export function closeDay(f: Fund, day: number, value: number, cash: number): { fund: Fund; fromShop: number; news: string } {
  const dawn = (fund: Fund, fromShop: number): Fund => ({ ...fund, morning: { day: day + 1, value: value - fromShop } });
  if (!f.plan || isReady(f)) return { fund: dawn(f, 0), fromShop: 0, news: f.plan ? `Tabungan ${dreamById(f.plan.id).title.toLowerCase()} sudah cukup. Wujudkan di Papan Impian.` : '' };
  const d = dreamById(f.plan.id);
  const earned = f.morning?.day === day ? value - f.morning.value : 0;
  const fromShop = Math.max(0, Math.min(f.plan.share, Math.floor(Math.min(earned, cash) / 1000) * 1000));
  const fund = enter(f, day, { dues: duesOf(d), profit: fromShop });
  const short =
    fromShop >= f.plan.share
      ? ''
      : fromShop > 0
      ? ` Untung koperasi kemarin hanya cukup menyumbang ${rp(fromShop)}.`
      : earned < 1000
      ? ' Kemarin koperasi belum untung, jadi kaleng hanya terisi dari iuran.'
      : ' Uang kas kemarin sudah terpakai, jadi kaleng hanya terisi dari iuran.';
  const left = daysLeft(fund, d, f.plan.share);
  const news = left
    ? `Kaleng impian bertambah ${rp(fund.saved - f.saved)}.${short} Kira-kira ${left} hari lagi untuk ${d.title.toLowerCase()}.`
    : `Kaleng impian bertambah ${rp(fund.saved - f.saved)}. Tabungan ${d.title.toLowerCase()} sudah cukup! Wujudkan di Papan Impian.`;
  return { fund: dawn(fund, fromShop), fromShop, news };
}

/** Spend the tin on the dream. What is left over waits for the next one. */
export function fulfil(f: Fund, day: number): Fund | null {
  if (!f.plan || !isReady(f)) return null;
  const d = dreamById(f.plan.id);
  return { ...f, saved: f.saved - target(d), plan: null, done: [...f.done, { id: d.id, day }] };
}

export const FULFIL_SCORE = 40;

/** How much slower things run down with what has been built. */
export const ease = (f: Fund) => ({ ceria: isDone(f, 'kipas') ? 0.8 : 1, bersih: isDone(f, 'cuci') ? 0.7 : 1 });

/** For the world: which of them are standing. */
export const built = (f: Fund): Record<DreamId, number> => ({
  kipas: +isDone(f, 'kipas'), bacaan: +isDone(f, 'bacaan'), cuci: +isDone(f, 'cuci'), wisata: +isDone(f, 'wisata'),
});

/* ---------- Simpanan, di samping simpanan utama ---------- */

const KEY = 'koperasi_juara_impian_v1';
const keyFor = (uid?: string | null) => (uid ? `${KEY}_${uid}` : KEY);
const whole = (v: unknown, max = 10_000_000): number => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
const known = (id: unknown): id is DreamId => DREAMS.some((d) => d.id === id);

export function parseFund(raw: string | null): Fund {
  if (!raw) return EMPTY_FUND;
  try {
    const v = JSON.parse(raw);
    const list = (x: unknown): any[] => (Array.isArray(x) ? x.filter(Boolean) : []);
    const done = list(v?.done)
      .filter((d, i, all) => known(d.id) && all.findIndex((o) => o.id === d.id) === i)
      .map((d) => ({ id: d.id as DreamId, day: whole(d.day, 3650) }));
    const p = v?.plan;
    const plan = p && known(p.id) && SHARES.includes(p.share) && !done.some((d) => d.id === p.id) ? { id: p.id, share: p.share, since: whole(p.since, 3650) } : null;
    return {
      saved: whole(v?.saved),
      plan,
      done,
      scored: [...new Set(list(v?.scored).filter(known))],
      morning: v?.morning ? { day: whole(v.morning.day, 3650), value: whole(v.morning.value, 2_000_000_000) } : null,
      book: list(v?.book).slice(-KEEP).map((e) => ({ day: whole(e.day, 3650), dues: whole(e.dues), profit: whole(e.profit), gift: whole(e.gift) })),
    };
  } catch {
    return EMPTY_FUND;
  }
}

export function loadFund(uid?: string | null): Fund {
  try {
    return parseFund(localStorage.getItem(keyFor(uid)));
  } catch {
    return EMPTY_FUND;
  }
}

export function persistFund(f: Fund, uid?: string | null) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(f));
  } catch {
    // A full disk costs the tin, not the game
  }
}

export function clearFund(uid?: string | null) {
  try {
    localStorage.removeItem(keyFor(uid));
  } catch {
    // Ignore
  }
}
