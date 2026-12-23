import { ChallengeData, ChallengeStep, GradeLevel, ShelfItem, ShelfStock } from '../types/game';
import { canGiveChange } from './scoring';
import { pick, shuffled, stepped } from './shopChallenges';
import { SHELF_KEYS, ShelfKey } from './shopStock';
import { formatRupiah as rp } from './storage';

/**
 * Serving at the counter as a job done by hand: read what the buyer wrote,
 * take it off the shelf, add it up, and hand over the change.
 *
 * The riddles in GOODS are about this list only, so a new article must not
 * make an old riddle fit two things.
 */
export interface Good extends ShelfItem {
  /** Ways to ask for it without naming it. */
  clues: string[];
}

export const GOODS: Good[] = [
  { id: 'buku_tulis', name: 'Buku Tulis', price: 3500, shelf: 'alatTulis', clues: ['buku yang paling murah'] },
  { id: 'buku_gambar', name: 'Buku Gambar', price: 5000, shelf: 'alatTulis', clues: ['buku untuk pelajaran menggambar'] },
  { id: 'pensil', name: 'Pensil', price: 2000, shelf: 'alatTulis', clues: ['alat tulis yang tulisannya bisa dihapus'] },
  { id: 'pulpen', name: 'Pulpen', price: 2500, shelf: 'alatTulis', clues: ['alat tulis bertinta'] },
  { id: 'penghapus', name: 'Penghapus', price: 1500, shelf: 'alatTulis', clues: ['alat untuk menghapus tulisan pensil'] },
  { id: 'penggaris', name: 'Penggaris', price: 4000, shelf: 'alatTulis', clues: ['alat untuk mengukur panjang garis'] },
  { id: 'dasi', name: 'Dasi', price: 12500, shelf: 'atribut', clues: ['atribut yang dipakai di leher'] },
  { id: 'topi', name: 'Topi Sekolah', price: 18000, shelf: 'atribut', clues: ['atribut yang dipakai di kepala saat upacara'] },
  { id: 'air', name: 'Air Mineral', price: 2000, shelf: 'snack', clues: ['minuman yang paling murah'] },
  { id: 'teh', name: 'Teh Kotak', price: 4500, shelf: 'snack', clues: ['minuman yang harganya di atas Rp4.000'] },
  { id: 'roti', name: 'Roti Cokelat', price: 3000, shelf: 'snack', clues: ['makanan yang harganya Rp3.000'] },
  { id: 'keripik', name: 'Keripik Pisang', price: 1500, shelf: 'snack', clues: ['makanan ringan dari buah'] },
];

export const BUYERS = ['Riko', 'Nabila', 'Bagus', 'Maya'];

/** `Riko (8B)` and `Riko` are one person in the debt book. */
export const plainName = (who: string) => who.split(' (')[0];

interface Line extends Good {
  qty: number;
  /** How the note asks for it, quantity included. */
  asks: string;
}

const priceOf = (lines: { price: number; qty: number }[]) => lines.reduce((n, l) => n + l.price * l.qty, 0);
const joined = (parts: string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')}${parts.length > 2 ? ',' : ''} dan ${parts[parts.length - 1]}`;

function drawBasket(grade: GradeLevel, pool: Good[]): Line[] {
  const kinds = Math.min(pool.length, grade === 9 ? 3 : 2);
  const lines = shuffled(pool).slice(0, kinds).map((g) => {
    const qty = g.price > 10000 ? 1 : 1 + Math.floor(Math.random() * 3);
    return { ...g, qty, asks: `${qty} ${g.name}` };
  });
  const riddles = grade - 7;
  lines.slice(0, riddles).forEach((l) => { l.asks = `${l.qty} ${pick(l.clues)}`; });
  // Grade 9 also works out how many from how many
  const last = lines[lines.length - 1];
  if (grade === 9 && kinds === 3 && last.price <= 5000) {
    last.qty = lines[0].qty * 2;
    last.asks = `${last.name} sebanyak dua kali jumlah barang pertama`;
  }
  return lines;
}

export interface ServeOptions {
  mode?: 'bab3' | 'free';
  buyer?: string;
  /** Shelves that have run out are shown empty and nobody orders from them. */
  stock?: ShelfStock;
  /** The buyer is short of money and asks to owe the rest. */
  credit?: { owed: number };
}

export function generateLayani(grade: GradeLevel, { mode = 'free', buyer = pick(BUYERS), stock, credit }: ServeOptions = {}): ChallengeData {
  const inStock = GOODS.filter((g) => !stock || stock[g.shelf] > 0);
  // With every shelf bare the lesson still has to work
  const open = inStock.length >= 3 ? inStock : GOODS;
  const pool = grade === 7 && open.some((g) => g.shelf !== 'atribut') ? open.filter((g) => g.shelf !== 'atribut') : open;
  const pct = mode === 'bab3' ? (grade === 7 ? 10 : 20) : 0;

  const noteOver = (n: number) => [10000, 20000, 50000, 100000].find((v) => v > n)!;
  let lines: Line[] = [];
  let subtotal = 0;
  let total = 0;
  for (let tries = 0; tries < 500; tries++) {
    lines = drawBasket(grade, pool);
    subtotal = priceOf(lines);
    total = (subtotal * (100 - pct)) / 100;
    // If change and price match, the hint for one gives away the other
    if (subtotal >= 5000 && total % 500 === 0 && noteOver(total) !== total * 2) break;
  }

  const goods: ShelfStock = { alatTulis: 0, snack: 0, atribut: 0 };
  for (const l of lines) goods[l.shelf] += l.qty;
  const table = {
    head: ['Barang', 'Harga', 'Jumlah'],
    rows: lines.map((l) => [l.name, rp(l.price), `${l.qty}`]),
  };
  const sums = lines.map((l) => `${l.qty} × ${rp(l.price)}`).join(' + ');
  const bag = joined(lines.map((l) => `${l.qty} ${l.name}`));

  const steps: ChallengeStep[] = [
    {
      title: 'Ambil barang',
      prompt: 'Baca catatan belanjanya, lalu ketuk barang di rak sampai isi kantong cocok.',
      inputType: 'basket',
      inputLabel: 'Isi kantong',
      expectedAnswer: lines.reduce((n, l) => n + l.qty, 0),
      shelf: GOODS.map(({ id, name, price, shelf }) => ({ id, name, price, shelf, out: !open.some((g) => g.id === id) })),
      wanted: Object.fromEntries(lines.map((l) => [l.id, l.qty])),
      skill: 'literasi',
      hints: {
        konsep: 'Baca satu barang dulu: apa barangnya dan berapa jumlahnya. Baru lanjut ke barang berikutnya.',
        langkah: `Ada ${lines.length} macam barang di catatan. Bandingkan petunjuknya dengan nama dan harga di rak.`,
        pembahasan: `Isi kantongnya: ${bag}.`,
      },
      explanation: `Isi kantong: ${bag}.`,
    },
    {
      title: 'Jumlahkan belanja',
      prompt: pct ? 'Berapa total belanja sebelum diskon?' : 'Berapa total belanjanya?',
      inputType: 'currency',
      inputLabel: 'Total belanja (Rp)',
      inputPlaceholder: 'Contoh: 20.000',
      expectedAnswer: subtotal,
      table,
      hints: {
        konsep: 'Kalikan harga dengan jumlah untuk tiap barang, lalu jumlahkan semuanya.',
        langkah: `Hitung ${sums}.`,
        pembahasan: `${lines.map((l) => rp(l.price * l.qty)).join(' + ')} = ${rp(subtotal)}.`,
      },
      explanation: `Total belanja ${rp(subtotal)}.`,
    },
  ];
  if (pct) {
    steps.push({
      title: 'Potong diskon',
      prompt: `Ada diskon istirahat ${pct}%. Berapa yang harus dibayar?`,
      inputType: 'currency',
      inputLabel: 'Yang harus dibayar (Rp)',
      inputPlaceholder: 'Contoh: 18.000',
      expectedAnswer: total,
      table,
      hints: {
        konsep: 'Diskon dihitung dari total belanja, lalu dikurangkan dari total itu.',
        langkah: `1) Diskon = ${pct}/100 × ${rp(subtotal)}. 2) Bayar = ${rp(subtotal)} − diskon.`,
        pembahasan: `Diskon = ${rp(subtotal - total)}. Yang dibayar = ${rp(subtotal)} − ${rp(subtotal - total)} = ${rp(total)}.`,
      },
      explanation: `Diskon ${rp(subtotal - total)}, jadi bayar ${rp(total)}.`,
    });
  }

  let due: ChallengeData['credit'];
  if (credit) {
    const { owed } = credit;
    // Whole thousands, and never an amount that is also the answer
    const purses = Array.from({ length: Math.floor((total * 0.7) / 1000) }, (_, i) => (i + 1) * 1000).filter(
      (n) => n >= total * 0.35 && total - n + owed !== n && owed !== n
    );
    const has = pick(purses.length ? purses : [1000]);
    const short = total - has;
    due = { who: plainName(buyer), short, paid: has };
    steps.push({
      title: 'Hitung utang',
      prompt: owed
        ? `Uang ${buyer} cuma ${rp(has)}, dan di Buku Utang ia masih berutang ${rp(owed)}. Kalau kekurangannya dicatat juga, berapa seluruh utangnya?`
        : `Uang ${buyer} cuma ${rp(has)}. Katanya, "Boleh utang dulu?" Berapa kekurangannya?`,
      inputType: 'currency',
      inputLabel: owed ? 'Seluruh utang (Rp)' : 'Kekurangan (Rp)',
      inputPlaceholder: 'Contoh: 5.000',
      expectedAnswer: owed + short,
      table,
      hints: {
        konsep: owed ? 'Cari dulu kekurangannya hari ini, lalu tambahkan utang yang lama.' : 'Kekurangan = total belanja − uang yang dibawa.',
        langkah: `Hitung ${rp(total)} − ${rp(has)}${owed ? `, lalu tambah ${rp(owed)}` : ''}.`,
        pembahasan: `${rp(total)} − ${rp(has)} = ${rp(short)}.${owed ? ` ${rp(short)} + ${rp(owed)} = ${rp(owed + short)}.` : ''}`,
      },
      explanation: `${owed ? 'Seluruh utangnya menjadi' : 'Kekurangannya'} ${rp(owed + short)}. Sekarang putuskan: boleh utang atau tidak?`,
    });
  } else {
    const paid = noteOver(total);
    const change = paid - total;
    const full = [50000, 20000, 10000, 5000, 2000, 1000, 500].map((value) => ({
      value,
      count: value >= 20000 ? 2 : value === 500 ? 3 : 4,
    }));
    let drawer = full;
    // Grade 9: one note has run out, so the obvious handful is not available
    if (grade === 9) {
      const useful = full.filter((d) => d.value <= change && d.value >= 2000);
      const gone = useful.length ? pick(useful).value : 0;
      const fewer = full.map((d) => (d.value === gone ? { ...d, count: 0 } : d));
      if (canGiveChange(fewer, change)) drawer = fewer;
    }
    steps.push({
      title: 'Serahkan kembalian',
      prompt: `${buyer} membayar ${rp(paid)}. Ambil uang kembalian dari laci sampai jumlahnya pas.`,
      inputType: 'cash',
      inputLabel: 'Uang kembalian',
      expectedAnswer: change,
      drawer,
      table,
      hints: {
        konsep: 'Kembalian = uang pembeli − yang harus dibayar. Mulai dari pecahan terbesar yang masih muat.',
        langkah: `Hitung ${rp(paid)} − ${rp(total)}, lalu susun uangnya. Kalau satu pecahan habis, ganti dengan pecahan yang lebih kecil.`,
        pembahasan: `${rp(paid)} − ${rp(total)} = ${rp(change)}. Ambil uang dari laci sampai totalnya ${rp(change)}.`,
      },
      explanation: `Kembalian ${rp(change)} diserahkan. ${buyer} puas!`,
    });
  }

  const wish = `${joined(lines.map((l) => l.asks))}`;
  return {
    ...stepped(
      {
        id: mode === 'bab3' ? 'challenge_b3_istirahat' : credit ? 'layani_utang' : 'layani',
        category: 'Bilangan',
        stationKind: 'kasir',
        stationTitle: `Layani ${plainName(buyer)}`,
        chapterLabel: mode === 'bab3' ? 'Bab 3 · Jam Istirahat yang Sibuk' : 'Kasir Koperasi',
        prompt: `${buyer} sudah di depan meja kasir.`,
        contextData: [],
        passage: {
          title: 'Catatan belanja',
          byline: `Ditulis ${buyer}`,
          paragraphs: [pick([`Kak, tolong ambilkan ${wish}. Terima kasih!`, `Permisi, saya mau beli ${wish}, ya.`])],
        },
        cashDeltaCorrect: due ? due.paid : total,
        cashDeltaWrong: -1000,
        satisfactionDeltaCorrect: due ? 0.1 : 0.3,
        satisfactionDeltaWrong: -0.2,
      },
      steps
    ),
    goods,
    ...(due ? { credit: due } : {}),
  };
}

/** Stock one article takes off its shelf. */
const PER_UNIT = 3;

/**
 * Stock follows the bag: only the shelves this buyer bought from, by how much
 * they bought, and never more than a sale used to take.
 */
export function drawFor(goods: ShelfStock, base: ShelfStock): ShelfStock {
  const units = SHELF_KEYS.reduce((n, k) => n + goods[k], 0);
  const total = Math.min(units * PER_UNIT, SHELF_KEYS.reduce((n, k) => n + base[k], 0));
  if (!units) return base;
  const share = (k: ShelfKey) => Math.round((total * goods[k]) / units);
  return { alatTulis: share('alatTulis'), snack: share('snack'), atribut: share('atribut') };
}
