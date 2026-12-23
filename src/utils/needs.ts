import { InteractableType } from '../types/game';
import type { Exposure } from './weather';

/**
 * The student as a person: five conditions that run down through the day, and
 * a purse of their own to look after them with.
 *
 * The purse is never the co-op's till. Keeping the two apart is the first rule
 * a co-op officer learns, so nothing here can touch `save.cash`.
 */

export type NeedId = 'stamina' | 'kenyang' | 'minum' | 'bersih' | 'ceria';
export type Effects = Partial<Record<NeedId, number>>;

export const NEEDS: { id: NeedId; label: string; how: string; warn: string; go: InteractableType }[] = [
  { id: 'stamina', label: 'Stamina', how: 'Duduk di bangku atau sofa, makan, dan tidur cukup.', warn: 'Kamu kelelahan dan tidak bisa berlari. Duduk dulu sebentar.', go: 'obj_bangku_sekolah' },
  { id: 'kenyang', label: 'Kenyang', how: 'Sarapan di rumah, atau beli makan di kantin, warung, dan pasar.', warn: 'Perutmu lapar. Stamina jadi cepat habis.', go: 'npc_bu_tini' },
  { id: 'minum', label: 'Minum', how: 'Minum air putih di rumah, isi botol di kantin, atau beli minuman.', warn: 'Kamu haus. Stamina jadi cepat habis.', go: 'npc_bu_tini' },
  { id: 'bersih', label: 'Bersih', how: 'Mandi di rumah. Sediakan sabun.', warn: 'Badanmu gerah. Pembeli kurang nyaman dilayani.', go: 'obj_kamar_mandi' },
  { id: 'ceria', label: 'Ceria', how: 'Sapa teman, berolahraga, dan selesaikan tugas.', warn: 'Kamu murung. Senyummu di kasir berkurang.', go: 'npc_pak_joko' },
];

export type Pos = 'makan' | 'perlu' | 'tabung';
export const POS: { id: Pos; label: string; about: string }[] = [
  { id: 'makan', label: 'Makan dan minum', about: 'Bekal tenaga sampai pulang' },
  { id: 'perlu', label: 'Keperluan', about: 'Sabun dan alat tulis' },
  { id: 'tabung', label: 'Tabungan', about: 'Langsung masuk celengan' },
];

export const UANG_SAKU = 15000;
export const UPAH_BANK_SAMPAH = 4000;

/* ---------- Barang ---------- */

export type ShopId = 'kantin' | 'warung' | 'pasar';
export interface Item {
  id: string;
  label: string;
  price: number;
  pos: 'makan' | 'perlu';
  gives?: Effects;
  /** Adds uses of a household item. */
  stock?: { key: 'sabun' | 'tulis'; uses: number };
}

const AIR: Item = { id: 'air', label: 'Air mineral', price: 3000, pos: 'makan', gives: { minum: 45 } };

/** Every price is a multiple of 1.000, so any plan can be met exactly. */
export const SHOPS: Record<ShopId, { name: string; seller: string; open: [number, number]; items: Item[] }> = {
  kantin: {
    name: 'Kantin Bu Tini', seller: 'Bu Tini', open: [405, 870],
    items: [
      { id: 'pecel', label: 'Nasi pecel', price: 6000, pos: 'makan', gives: { kenyang: 45, stamina: 15, ceria: 4 } },
      { id: 'soto', label: 'Soto ayam', price: 8000, pos: 'makan', gives: { kenyang: 50, minum: 12, stamina: 18, ceria: 6 } },
      { id: 'gorengan', label: 'Gorengan', price: 1000, pos: 'makan', gives: { kenyang: 8, minum: -6, ceria: 2 } },
      { id: 'buah', label: 'Buah potong', price: 3000, pos: 'makan', gives: { kenyang: 12, minum: 15, stamina: 8 } },
      AIR,
      { id: 'teh', label: 'Es teh manis', price: 3000, pos: 'makan', gives: { minum: 28, ceria: 6 } },
    ],
  },
  warung: {
    name: 'Warung Bu Ijah', seller: 'Bu Ijah', open: [330, 1230],
    items: [
      { id: 'sabun', label: 'Sabun mandi', price: 4000, pos: 'perlu', stock: { key: 'sabun', uses: 5 } },
      { id: 'tulis', label: 'Buku dan pulpen', price: 6000, pos: 'perlu', stock: { key: 'tulis', uses: 6 } },
      { id: 'roti', label: 'Roti sobek', price: 3000, pos: 'makan', gives: { kenyang: 20, stamina: 5 } },
      AIR,
    ],
  },
  pasar: {
    name: 'Pasar Pagi', seller: 'Bang Jali', open: [300, 1050],
    items: [
      { id: 'pisang', label: 'Pisang', price: 2000, pos: 'makan', gives: { kenyang: 15, stamina: 8 } },
      { id: 'jagung', label: 'Jagung rebus', price: 4000, pos: 'makan', gives: { kenyang: 26, stamina: 10 } },
      { id: 'dawet', label: 'Es dawet', price: 4000, pos: 'makan', gives: { minum: 32, ceria: 9 } },
    ],
  },
};

/** What the money box is for. Each one makes the days after it easier. */
export type GoalId = 'botol' | 'payung' | 'buku' | 'sepatu';
export const GOALS: { id: GoalId; label: string; price: number; perk: string }[] = [
  { id: 'botol', label: 'Botol minum', price: 20000, perk: 'Isi air gratis di kantin, haus datang lebih lambat' },
  { id: 'payung', label: 'Payung', price: 12000, perk: 'Tidak kebasahan saat hujan' },
  { id: 'buku', label: 'Buku cerita', price: 35000, perk: 'Ceria bertahan lebih lama' },
  { id: 'sepatu', label: 'Sepatu sekolah', price: 75000, perk: 'Berjalan dan berlari lebih hemat stamina' },
];

/* ---------- Keadaan ---------- */

export interface Diri {
  day: number;
  needs: Record<NeedId, number>;
  dompet: number;
  celengan: number;
  /** Today's split of the purse, once the player has made one. */
  plan: Record<Pos, number> | null;
  spent: { makan: number; perlu: number };
  items: { sabun: number; tulis: number };
  owned: GoalId[];
  /** Things that count once a day: a meal at home, a chat with someone. */
  once: string[];
  notes: { day: number; label: string; amount: number }[];
}

const KEEP_NOTES = 40;
const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function newDiri(day: number): Diri {
  return {
    day,
    needs: { stamina: 90, kenyang: 45, minum: 50, bersih: 55, ceria: 75 },
    dompet: UANG_SAKU,
    celengan: 0,
    plan: null,
    spent: { makan: 0, perlu: 0 },
    items: { sabun: 3, tulis: 3 },
    owned: [],
    once: [],
    notes: [{ day, label: 'Uang saku dari Ibu', amount: UANG_SAKU }],
  };
}

const note = (d: Diri, label: string, amount: number) => [...d.notes, { day: d.day, label, amount }].slice(-KEEP_NOTES);

export function affect(d: Diri, by: Effects): Diri {
  const needs = { ...d.needs };
  for (const k of Object.keys(by) as NeedId[]) needs[k] = clamp(needs[k] + by[k]!);
  return { ...d, needs };
}

/** Points lost for each minute on the clock. */
const PER_MINUTE: Record<NeedId, number> = { kenyang: 0.12, minum: 0.13, bersih: 0.07, ceria: 0.05, stamina: 0.03 };
/** A story can jump the clock by hours; that must not starve anyone. */
const LONGEST_GAP = 180;

const starved = (d: Diri) => d.needs.kenyang < 15 || d.needs.minum < 15;

/** Rain wets whoever has no umbrella; fierce sun is thirsty work. */
function weatherToll(d: Diri, sky?: Exposure) {
  const toll = { minum: 1, bersih: 1, ceria: 1 };
  if (!sky?.outside) return toll;
  if (sky.weather === 'panas') return { minum: 1.6, bersih: 1.4, ceria: 1 };
  if (d.owned.includes('payung')) return toll;
  if (sky.weather === 'hujan') return { minum: 1, bersih: 6, ceria: 2.5 };
  if (sky.weather === 'gerimis') return { minum: 1, bersih: 3, ceria: 1.5 };
  return toll;
}

/** `ease` is what the school has built: under 1, that need runs down more slowly. */
export function passTime(d: Diri, minutes: number, sky?: Exposure, ease = { ceria: 1, bersih: 1 }): Diri {
  const m = Math.min(LONGEST_GAP, Math.max(0, minutes));
  if (!m) return d;
  // A clock that jumps means time spent on a task, not out in the weather
  const toll = weatherToll(d, m <= 5 ? sky : undefined);
  return affect(d, {
    kenyang: -PER_MINUTE.kenyang * m,
    minum: -PER_MINUTE.minum * m * (d.owned.includes('botol') ? 0.7 : 1) * toll.minum,
    bersih: -PER_MINUTE.bersih * m * toll.bersih * ease.bersih,
    ceria: -PER_MINUTE.ceria * m * (d.owned.includes('buku') ? 0.6 : 1) * toll.ceria * ease.ceria,
    stamina: -PER_MINUTE.stamina * m * (starved(d) ? 3 : 1),
  });
}

/** Seconds of running, as the world counts them (a walk counts for less). */
export function exert(d: Diri, effort: number): Diri {
  if (effort <= 0) return d;
  const cost = effort * 0.55 * (starved(d) ? 1.8 : 1) * (d.owned.includes('sepatu') ? 0.6 : 1);
  return affect(d, { stamina: -cost, bersih: -effort * 0.04 });
}

/* Two marks, so the player does not flicker between tired and rested */
export const isTired = (d: Diri, wasTired: boolean) => d.needs.stamina < (wasTired ? 22 : 12);
/** Someone clean and cheerful serves well; otherwise the smile is only half there. */
export const servesWell = (d: Diri) => d.needs.bersih >= 25 && d.needs.ceria >= 25;

/* ---------- Uang ---------- */

/**
 * Split the whole purse. The savings leave for the money box at once. A plan
 * made late in the day takes in what is already spent, so it starts level.
 */
export function makePlan(d: Diri, plan: Record<Pos, number>): Diri | null {
  const parts = Object.values(plan);
  if (d.plan || parts.some((n) => n < 0 || !Number.isInteger(n))) return null;
  if (parts.reduce((a, b) => a + b, 0) !== d.dompet) return null;
  const { makan, perlu } = d.spent;
  const next = { ...d, plan: { makan: plan.makan + makan, perlu: plan.perlu + perlu, tabung: plan.tabung }, dompet: d.dompet - plan.tabung, celengan: d.celengan + plan.tabung };
  return affect(plan.tabung ? { ...next, notes: note(d, 'Masuk celengan', -plan.tabung) } : next, { ceria: 4 });
}

export type Cart = Record<string, number>;

export const cartLines = (shop: ShopId, cart: Cart) =>
  SHOPS[shop].items.filter((i) => cart[i.id] > 0).map((item) => ({ item, qty: cart[item.id] }));

export const cartTotal = (shop: ShopId, cart: Cart) =>
  cartLines(shop, cart).reduce((sum, { item, qty }) => sum + item.price * qty, 0);

export function buy(d: Diri, shop: ShopId, cart: Cart): Diri | null {
  const lines = cartLines(shop, cart);
  const total = cartTotal(shop, cart);
  if (!total || total > d.dompet) return null;
  let next: Diri = { ...d, dompet: d.dompet - total, spent: { ...d.spent }, items: { ...d.items } };
  for (const { item, qty } of lines) {
    next.spent[item.pos] += item.price * qty;
    if (item.stock) next.items[item.stock.key] += item.stock.uses * qty;
    for (let i = 0; i < qty; i++) if (item.gives) next = affect(next, item.gives);
  }
  return { ...next, notes: note(d, lines.map((l) => (l.qty > 1 ? `${l.item.label} ×${l.qty}` : l.item.label)).join(', '), -total) };
}

/** What the player hands over: the smallest note that covers it, if they have one. */
export function payWith(total: number, dompet: number): number {
  return [5000, 10000, 20000, 50000, 100000].find((n) => n >= total && n <= dompet) ?? total;
}

export function earn(d: Diri, label: string, amount: number): Diri {
  return { ...d, dompet: d.dompet + amount, notes: note(d, label, amount) };
}

export function buyGoal(d: Diri, id: GoalId): Diri | null {
  const goal = GOALS.find((g) => g.id === id)!;
  if (d.owned.includes(id) || d.celengan < goal.price) return null;
  return affect({ ...d, celengan: d.celengan - goal.price, owned: [...d.owned, id] }, { ceria: 15 });
}

/* ---------- Perlakuan ---------- */

export const didToday = (d: Diri, what: string) => d.once.includes(what);
export const markToday = (d: Diri, what: string): Diri => (didToday(d, what) ? d : { ...d, once: [...d.once, what] });

export function bathe(d: Diri): Diri {
  const soap = d.items.sabun > 0;
  return affect({ ...d, items: { ...d.items, sabun: Math.max(0, d.items.sabun - 1) } }, { bersih: soap ? 100 : 35, ceria: 5 });
}

export const REST = { minutes: 15, gives: { stamina: 25, ceria: 2 } satisfies Effects };
export const HOME_MEAL: Effects = { kenyang: 60, minum: 30, stamina: 12, ceria: 5 };

/** Which free meal is on the table at home, if any. */
export function homeMeal(minutes: number): 'sarapan' | 'makan malam' | null {
  if (minutes < 480) return 'sarapan';
  return minutes >= 1035 ? 'makan malam' : null;
}

/** Finishing a daily job is felt in the body as well as in the journal. */
export function afterJob(d: Diri, jobId: string, meal: string | null = null): Diri {
  switch (jobId) {
    case 'habit_label_gizi':
      return meal && !didToday(d, meal) ? affect(markToday(d, meal), HOME_MEAL) : affect(d, { ceria: 3 });
    case 'tanya_teman':
      return affect(d, { ceria: 8 });
    case 'habit_lomba_lari':
      return affect(d, { stamina: -14, minum: -12, bersih: -15, ceria: 16 });
    case 'habit_kerja_bakti':
      return affect(d, { stamina: -10, bersih: -12, ceria: 12 });
    case 'habit_kelas_bu_nila':
    case 'habit_buku_harian': {
      const had = d.items.tulis > 0;
      return affect({ ...d, items: { ...d.items, tulis: Math.max(0, d.items.tulis - 1) } }, { ceria: had ? 5 : -4, stamina: -3 });
    }
    case 'habit_bank_sampah': {
      const worked = affect(d, { bersih: -8, ceria: 6 });
      return didToday(d, 'bank_sampah') ? worked : earn(markToday(worked, 'bank_sampah'), 'Jual botol bekas', UPAH_BANK_SAMPAH);
    }
    default:
      return affect(d, { ceria: 3, stamina: -2 });
  }
}

/* ---------- Hari berganti ---------- */

export function daySummary(d: Diri): string {
  const used = d.spent.makan + d.spent.perlu;
  const money = `Rp${used.toLocaleString('id-ID')}`;
  if (!d.plan) return `Kemarin kamu memakai ${money} tanpa rencana. Hari ini coba bagi uang sakumu dulu.`;
  const over = d.spent.makan > d.plan.makan || d.spent.perlu > d.plan.perlu;
  return over ? `Kemarin kamu memakai ${money}, melebihi rencanamu.` : `Kemarin kamu memakai ${money}, sesuai rencana.`;
}

export function nextDay(d: Diri, day: number, onTime: boolean): Diri {
  const kept = d.plan !== null && d.spent.makan <= d.plan.makan && d.spent.perlu <= d.plan.perlu;
  const slept = affect(d, { stamina: 100, kenyang: -20, minum: -22, bersih: -18, ceria: onTime ? 12 : -10 });
  return {
    ...slept,
    needs: { ...slept.needs, stamina: onTime ? 100 : 65, ceria: clamp(slept.needs.ceria + (kept ? 5 : 0)) },
    day,
    dompet: d.dompet + UANG_SAKU,
    plan: null,
    spent: { makan: 0, perlu: 0 },
    once: [],
    notes: note({ ...d, day }, 'Uang saku dari Ibu', UANG_SAKU),
  };
}

/* ---------- Simpanan, di samping simpanan utama seperti jurnal ---------- */

const KEY = 'koperasi_juara_diri_v1';
const keyFor = (uid?: string | null) => (uid ? `${KEY}_${uid}` : KEY);
const whole = (v: unknown, max = 10_000_000) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));

/** Anything on disk may be old or edited by hand, so take only what fits. */
export function parseDiri(raw: string | null, day: number): Diri {
  const fresh = newDiri(day);
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<Diri> | null;
    if (!v || typeof v !== 'object' || !v.needs) return fresh;
    const needs = { ...fresh.needs };
    for (const { id } of NEEDS) if (Number.isFinite(v.needs[id])) needs[id] = clamp(v.needs[id]);
    const today = v.day === day;
    const plan = today && v.plan ? { makan: whole(v.plan.makan), perlu: whole(v.plan.perlu), tabung: whole(v.plan.tabung) } : null;
    return {
      day,
      needs,
      dompet: whole(v.dompet),
      celengan: whole(v.celengan),
      plan,
      spent: today ? { makan: whole(v.spent?.makan), perlu: whole(v.spent?.perlu) } : { makan: 0, perlu: 0 },
      items: { sabun: whole(v.items?.sabun, 99), tulis: whole(v.items?.tulis, 99) },
      owned: GOALS.map((g) => g.id).filter((id) => Array.isArray(v.owned) && v.owned.includes(id)),
      once: today && Array.isArray(v.once) ? v.once.filter((s) => typeof s === 'string').slice(0, 60) : [],
      notes: (Array.isArray(v.notes) ? v.notes : [])
        .filter((n) => n && typeof n.label === 'string' && Number.isFinite(n.amount) && Number.isFinite(n.day))
        .slice(-KEEP_NOTES),
    };
  } catch {
    return fresh;
  }
}

export function loadDiri(uid: string | null, day: number): Diri {
  try {
    return parseDiri(localStorage.getItem(keyFor(uid)), day);
  } catch {
    return newDiri(day);
  }
}

export function persistDiri(d: Diri, uid?: string | null) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(d));
  } catch {
    // A full disk costs the purse, not the game
  }
}

export function clearDiri(uid?: string | null) {
  try {
    localStorage.removeItem(keyFor(uid));
  } catch {
    // Ignore
  }
}
