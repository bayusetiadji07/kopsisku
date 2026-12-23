import { formatRupiah as rp } from './storage';

/**
 * The co-op's own debt book. Whom to trust is the pupil's call, made from the
 * record on the page; the days that follow show whether it was a good one.
 */
export const DEBT_LIMIT = 25000;
const MOST_OPEN = 8;

export type Terms = 'penuh' | 'cicil';

export interface Debt {
  id: number;
  who: string;
  left: number;
  taken: number;
  /** Days on which a part is promised, soonest first. */
  due: number[];
  late: boolean;
  /** Last day it was asked for; once a day is enough. */
  asked: number;
}

export interface Riwayat {
  tepat: number;
  telat: number;
}

export interface DebtBook {
  debts: Debt[];
  record: Record<string, Riwayat>;
  /** The last day someone asked to owe. */
  askedDay: number;
}

export const EMPTY_BOOK: DebtBook = { debts: [], record: {}, askedDay: 0 };

/** What the old pages of the book say about each regular. */
const BEFORE: Record<string, Riwayat> = {
  Riko: { tepat: 5, telat: 1 },
  Nabila: { tepat: 4, telat: 0 },
  Bagus: { tepat: 1, telat: 4 },
  Maya: { tepat: 2, telat: 2 },
};

export function recordOf(book: DebtBook, who: string): Riwayat {
  const a = BEFORE[who] ?? { tepat: 0, telat: 0 };
  const b = book.record[who] ?? { tepat: 0, telat: 0 };
  return { tepat: a.tepat + b.tepat, telat: a.telat + b.telat };
}

export const owedBy = (book: DebtBook, who: string) =>
  book.debts.filter((d) => d.who === who).reduce((n, d) => n + d.left, 0);
export const owedAll = (book: DebtBook) => book.debts.reduce((n, d) => n + d.left, 0);
export const canAsk = (book: DebtBook, day: number) => book.askedDay !== day && book.debts.length < MOST_OPEN;

/** The co-op's rules, with how this buyer stands on each. */
export function checkRules(book: DebtBook, who: string, short: number) {
  const { tepat, telat } = recordOf(book, who);
  const all = owedBy(book, who) + short;
  return [
    { rule: `Seluruh utang paling banyak ${rp(DEBT_LIMIT)}`, ok: all <= DEBT_LIMIT, why: `utangnya akan menjadi ${rp(all)}` },
    {
      rule: 'Tidak punya utang yang lewat janji',
      ok: !book.debts.some((d) => d.who === who && d.late),
      why: 'masih ada utang yang lewat janji',
    },
    {
      rule: 'Lebih sering membayar tepat waktu daripada telat',
      ok: tepat > telat,
      why: `ia ${tepat} kali tepat waktu dan ${telat} kali telat`,
    },
  ];
}

export const mayOwe = (book: DebtBook, who: string, short: number) => checkRules(book, who, short).every((r) => r.ok);

export function addDebt(book: DebtBook, who: string, short: number, terms: Terms, day: number): DebtBook {
  const id = book.debts.reduce((n, d) => Math.max(n, d.id), 0) + 1;
  const due = terms === 'cicil' ? [day + 1, day + 3] : [day + 2];
  return { ...book, askedDay: day, debts: [...book.debts, { id, who, left: short, taken: day, due, late: false, asked: 0 }] };
}

/** What is promised next: half in coins that exist, or all that is left. */
export const nextPart = (d: Debt) => (d.due.length > 1 ? Math.min(d.left, Math.ceil(d.left / d.due.length / 500) * 500) : d.left);

const mark = (book: DebtBook, who: string, key: keyof Riwayat): DebtBook => {
  const r = book.record[who] ?? { tepat: 0, telat: 0 };
  return { ...book, record: { ...book.record, [who]: { ...r, [key]: r[key] + 1 } } };
};

/** Chance of paying as promised: the share kept so far, a little up for small parts. */
export function payChance(book: DebtBook, d: Debt): number {
  const { tepat, telat } = recordOf(book, d.who);
  const kept = (tepat + 1) / (tepat + telat + 2);
  return Math.max(0.1, Math.min(0.95, kept + (d.due.length > 1 ? 0.1 : 0)));
}

/** A new day: some pay as promised, some do not. */
export function settleDebts(book: DebtBook, day: number, rand: () => number = Math.random) {
  let next = book;
  let paid = 0;
  const news: string[] = [];
  const debts: Debt[] = [];
  for (const d of book.debts) {
    if (d.late || d.due[0] > day) {
      debts.push(d);
      continue;
    }
    if (rand() < payChance(book, d)) {
      const part = nextPart(d);
      const left = d.left - part;
      paid += part;
      if (left > 0) debts.push({ ...d, left, due: d.due.slice(1) });
      else next = mark(next, d.who, 'tepat');
      news.push(left > 0 ? `${d.who} mencicil ${rp(part)}.` : `${d.who} melunasi utangnya, ${rp(part)}.`);
    } else {
      debts.push({ ...d, late: true, due: d.due.slice(0, 1) });
      next = mark(next, d.who, 'telat');
      news.push(`${d.who} belum membayar ${rp(d.left)}. Tagih lewat Buku Utang.`);
    }
  }
  return { book: { ...next, debts }, paid, news };
}

export type Tone = 'jelas' | 'samar' | 'kasar';

/** Three ways to ask for the same money. */
export function reminders(d: Debt): { tone: Tone; text: string }[] {
  return [
    { tone: 'samar', text: `Eh ${d.who}, jangan lupa yang waktu itu, ya.` },
    { tone: 'jelas', text: `Halo ${d.who}, utangmu ${rp(d.left)} dijanjikan lunas hari ke-${d.due[0]}. Bisa dibayar hari ini?` },
    { tone: 'kasar', text: `${d.who}! Semua orang harus tahu kamu belum bayar utang!` },
  ];
}

export function askDebt(book: DebtBook, id: number, tone: Tone, day: number, rand: () => number = Math.random) {
  const debt = book.debts.find((d) => d.id === id);
  if (!debt || !debt.late || debt.asked === day) return { book, paid: 0, mood: 0, says: '' };
  const pays = tone === 'kasar' || (tone === 'jelas' && rand() < 0.85);
  const debts = pays
    ? book.debts.filter((d) => d.id !== id)
    : book.debts.map((d) => (d.id === id ? { ...d, asked: day } : d));
  const says = {
    jelas: pays
      ? `Oh iya, maaf aku lupa. Ini ${rp(debt.left)}. Terima kasih sudah mengingatkan baik-baik.`
      : 'Maaf, uangku belum cukup hari ini. Besok ingatkan lagi, ya.',
    samar: 'Yang mana, ya? Aku tidak ingat. Nanti saja, deh.',
    kasar: `Ini ${rp(debt.left)}. Tapi jangan mempermalukan aku di depan teman-teman, dong.`,
  }[tone];
  return { book: { ...book, debts }, paid: pays ? debt.left : 0, mood: { jelas: 0.05, samar: 0, kasar: -0.4 }[tone], says };
}

/* ---------- Penyimpanan di perangkat ---------- */

const keyFor = (uid?: string | null) => `koperasi_juara_utang_v1${uid ? `_${uid}` : ''}`;
const whole = (v: unknown, min = 0): v is number => Number.isInteger(v) && (v as number) >= min;

export function parseDebts(raw: string | null): DebtBook {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<DebtBook> | null;
    const debts = (Array.isArray(v?.debts) ? v.debts : [])
      .filter((d) => d && typeof d.who === 'string' && whole(d.id, 1) && whole(d.left, 1) && d.left <= 1_000_000 &&
        whole(d.taken) && Array.isArray(d.due) && d.due.length > 0 && d.due.length <= 2 && d.due.every((n) => whole(n)))
      .slice(0, MOST_OPEN)
      .map(({ id, who, left, taken, due, late, asked }) => ({ id, who: who.slice(0, 40), left, taken, due, late: Boolean(late), asked: whole(asked) ? asked : 0 }));
    const record: DebtBook['record'] = {};
    for (const [who, r] of Object.entries(v?.record ?? {})) {
      if (r && whole(r.tepat) && whole(r.telat)) record[who.slice(0, 40)] = { tepat: r.tepat, telat: r.telat };
    }
    return { debts, record, askedDay: whole(v?.askedDay) ? v.askedDay : 0 };
  } catch {
    return EMPTY_BOOK;
  }
}

export function loadDebts(uid?: string | null): DebtBook {
  try {
    return parseDebts(localStorage.getItem(keyFor(uid)));
  } catch {
    return EMPTY_BOOK;
  }
}

export function persistDebts(book: DebtBook, uid?: string | null) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(book));
  } catch {
    // A full disk costs the debt book, not the game
  }
}

export function clearDebts(uid?: string | null) {
  try {
    localStorage.removeItem(keyFor(uid));
  } catch {
    // Ignore
  }
}
