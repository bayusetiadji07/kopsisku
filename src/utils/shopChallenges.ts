import { ChallengeData, ChallengeStep, GradeLevel } from '../types/game';
import { formatRibuan, formatRupiah as rp } from './storage';

/**
 * Multi-step problems, each a whole job as a warung keeper would meet it:
 * serve the buyer and hand over change, settle a debt, order stock by phone.
 * Every step uses the answer before it, so a pupil has to carry a plan
 * through rather than spot one operation.
 *
 * Numbers are built backwards from clean results. The panel accepts an answer
 * only to within 0.01, so nothing here may land on a recurring decimal.
 */

export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
export const shuffled = <T,>(a: readonly T[]): T[] => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Decimals the way pupils write them: 2,5 rather than 2.5. */
const koma = (n: number) => `${Math.round(n * 1000) / 1000}`.replace('.', ',');

type Base = Omit<
  ChallengeData,
  'inputType' | 'inputLabel' | 'inputPlaceholder' | 'expectedAnswer' | 'hints' | 'explanationCorrect' | 'steps'
> & { explanationCorrect?: string };

/** The single-answer fields mirror the last step, for code that reads those. */
export function stepped(base: Base, steps: ChallengeStep[]): ChallengeData {
  const last = steps[steps.length - 1];
  const numeric = last.inputType === 'percent' || last.inputType === 'number' ? last.inputType : 'currency';
  return {
    ...base,
    inputType: numeric,
    inputLabel: last.inputLabel,
    inputPlaceholder: last.inputPlaceholder ?? '',
    expectedAnswer: last.expectedAnswer,
    hints: last.hints,
    explanationCorrect: base.explanationCorrect ?? last.explanation,
    steps,
  };
}

/* ---------- 1. Kasir ---------- */

const BUYERS = ['Riko (8B)', 'Nabila (7A)', 'Bagus (9C)', 'Maya (8A)', 'Tono (7B)', 'Ayu (9A)'];
const GOODS = [
  { name: 'Buku Tulis', price: 3500 },
  { name: 'Pulpen', price: 2500 },
  { name: 'Roti Cokelat', price: 3000 },
  { name: 'Air Mineral', price: 2000 },
  { name: 'Penggaris', price: 4000 },
  { name: 'Keripik Pisang', price: 1500 },
  { name: 'Topi Sekolah', price: 18000 },
  { name: 'Dasi', price: 12500 },
];

export function generateKasirLengkap(
  grade: GradeLevel,
  mode: 'bab3' | 'free',
  buyer = pick(BUYERS)
): ChallengeData {
  const kinds = grade === 7 ? 2 : grade === 8 ? 3 : 4;
  const pool = grade === 7 ? GOODS.slice(0, 6) : GOODS;
  const pct = grade === 7 ? 10 : pick(grade === 8 ? [10, 20, 25] : [15, 20, 30]);
  // Draw baskets until the discount falls on coins that exist
  let basket = [{ ...pool[0], qty: 4 }, { ...pool[3], qty: 3 }];
  let subtotal = 20000;
  const noteOver = (n: number) => [10000, 20000, 50000, 100000].find((v) => v > n)!;
  for (let tries = 0; tries < 400; tries++) {
    const b = shuffled(pool).slice(0, kinds).map((g) => ({
      ...g,
      qty: g.price > 10000 ? 1 : 1 + Math.floor(Math.random() * 4),
    }));
    const sum = b.reduce((n, g) => n + g.price * g.qty, 0);
    const due = (sum * (100 - pct)) / 100;
    // If change and price match, the hint for one gives away the other
    const twin = noteOver(due) - due === due;
    if (due % 500 === 0 && !twin && sum >= 10000 && sum <= 90000) {
      basket = b;
      subtotal = sum;
      break;
    }
  }
  const off = (subtotal * pct) / 100;
  const total = subtotal - off;
  const paid = noteOver(total);
  const change = paid - total;
  const drawer = [50000, 20000, 10000, 5000, 2000, 1000, 500].map((value) => ({
    value,
    count: value >= 20000 ? 2 : value === 500 ? 3 : 4,
  }));
  // Grade 9: one note has run out, so the obvious handful is not available
  if (grade === 9) {
    const useful = drawer.filter((d) => d.value <= change && d.value >= 2000);
    if (useful.length) pick(useful).count = 0;
  }
  const lines = basket.map((g) => `${g.qty} × ${rp(g.price)}`).join(' + ');

  return stepped(
    {
      id: mode === 'bab3' ? 'challenge_b3_istirahat' : 'free_kasir_lengkap',
      category: 'Bilangan',
      stationKind: 'kasir',
      stationTitle: 'Meja Kasir · Layani Pembeli Sampai Tuntas',
      chapterLabel: mode === 'bab3' ? 'Bab 3 · Jam Istirahat yang Sibuk' : 'Kasir Koperasi',
      prompt: `${buyer} menaruh belanjaannya di meja. Hari ini ada diskon istirahat ${pct}%. Ia menyodorkan uang ${rp(paid)}.`,
      contextData: [
        { label: 'Pembeli', value: buyer },
        { label: 'Diskon istirahat', value: `${pct}%` },
        { label: 'Uang pembeli', value: rp(paid) },
      ],
      table: {
        head: ['Barang', 'Harga', 'Jumlah'],
        rows: basket.map((g) => [g.name, rp(g.price), `${g.qty}`]),
      },
      cashDeltaCorrect: total,
      cashDeltaWrong: -1000,
      satisfactionDeltaCorrect: 0.3,
      satisfactionDeltaWrong: -0.2,
    },
    [
      {
        title: 'Jumlahkan belanja',
        prompt: 'Berapa total belanja sebelum diskon?',
        inputType: 'currency',
        inputLabel: 'Total sebelum diskon (Rp)',
        inputPlaceholder: 'Contoh: 20.000',
        expectedAnswer: subtotal,
        hints: {
          konsep: 'Kalikan harga dengan jumlah untuk tiap barang, lalu jumlahkan semuanya.',
          langkah: `Hitung ${lines}.`,
          pembahasan: `${basket.map((g) => rp(g.price * g.qty)).join(' + ')} = ${rp(subtotal)}.`,
        },
        explanation: `Total belanja ${rp(subtotal)}.`,
      },
      {
        title: 'Potong diskon',
        prompt: `Setelah diskon ${pct}%, berapa yang harus dibayar?`,
        inputType: 'currency',
        inputLabel: 'Yang harus dibayar (Rp)',
        inputPlaceholder: 'Contoh: 18.000',
        expectedAnswer: total,
        hints: {
          konsep: 'Diskon dihitung dari total belanja, lalu dikurangkan dari total itu.',
          langkah: `1) Diskon = ${pct}/100 × ${rp(subtotal)}. 2) Bayar = ${rp(subtotal)} − diskon.`,
          pembahasan: `Diskon = ${rp(off)}. Yang dibayar = ${rp(subtotal)} − ${rp(off)} = ${rp(total)}.`,
        },
        explanation: `Diskon ${rp(off)}, jadi bayar ${rp(total)}.`,
      },
      {
        title: 'Serahkan kembalian',
        prompt: `${buyer} membayar ${rp(paid)}. Ambil uang kembalian dari laci sampai jumlahnya pas.`,
        inputType: 'cash',
        inputLabel: 'Uang kembalian',
        expectedAnswer: change,
        drawer,
        hints: {
          konsep: 'Kembalian = uang pembeli − yang harus dibayar. Mulai dari pecahan terbesar yang masih muat.',
          langkah: `Hitung ${rp(paid)} − ${rp(total)}, lalu susun uangnya. Kalau satu pecahan habis, ganti dengan pecahan yang lebih kecil.`,
          pembahasan: `${rp(paid)} − ${rp(total)} = ${rp(change)}. Ambil uang dari laci sampai totalnya ${rp(change)}.`,
        },
        explanation: `Kembalian ${rp(change)} diserahkan. ${buyer} puas!`,
      },
    ]
  );
}

/* ---------- 2. Buku utang ---------- */

export function generateBukuUtang(grade: GradeLevel): ChallengeData {
  const who = pick(['Pak Satpam', 'Kak Rendi', 'Mbak Lastri', 'Pak Kebun']);
  // total, percent already paid, weeks to settle the rest
  const c = pick(
    grade === 7
      ? [{ t: 24000, p: 50, w: 3 }, { t: 30000, p: 40, w: 4 }, { t: 20000, p: 25, w: 3 }]
      : grade === 8
        ? [{ t: 48000, p: 25, w: 4 }, { t: 60000, p: 30, w: 6 }, { t: 45000, p: 20, w: 4 }]
        : [{ t: 72000, p: 37.5, w: 6 }, { t: 80000, p: 35, w: 8 }, { t: 64000, p: 12.5, w: 7 }]
  );
  const paid = (c.t * c.p) / 100;
  const left = c.t - paid;
  const weekly = left / c.w;
  const shares = grade === 7 ? [0.5, 0.25] : grade === 8 ? [0.4, 0.25, 0.2] : [0.35, 0.25, 0.2];
  const amounts = shares.map((s) => Math.round((c.t * s) / 500) * 500);
  amounts.push(c.t - amounts.reduce((a, b) => a + b, 0));
  const what = shuffled(['Air mineral', 'Roti dan kopi', 'Pulpen dan map', 'Mi instan', 'Sabun cuci']);
  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis'];

  return stepped(
    {
      id: 'buku_utang',
      category: 'Persentase',
      stationKind: 'audit',
      stationTitle: 'Buku Utang · Catat dan Tagih dengan Adil',
      chapterLabel: 'Koperasi · Buku Utang',
      prompt: `${who} sering bilang "catat dulu ya". Ini catatannya minggu ini. Hari ini ia membayar ${rp(paid)}, dan sisanya mau dicicil sama rata selama ${c.w} minggu.`,
      contextData: [
        { label: 'Nama', value: who },
        { label: 'Dibayar hari ini', value: rp(paid) },
        { label: 'Lama cicilan', value: `${c.w} minggu` },
      ],
      table: {
        head: ['Hari', 'Barang', 'Utang'],
        rows: amounts.map((a, i) => [days[i], what[i], rp(a)]),
      },
      cashDeltaCorrect: paid,
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0.2,
      satisfactionDeltaWrong: -0.1,
    },
    [
      {
        title: 'Total utang',
        prompt: `Berapa seluruh utang ${who}?`,
        inputType: 'currency',
        inputLabel: 'Total utang (Rp)',
        inputPlaceholder: 'Contoh: 30.000',
        expectedAnswer: c.t,
        hints: {
          konsep: 'Total utang adalah jumlah semua baris di buku.',
          langkah: `Jumlahkan ${amounts.map((a) => rp(a)).join(' + ')}.`,
          pembahasan: `${amounts.map((a) => rp(a)).join(' + ')} = ${rp(c.t)}.`,
        },
        explanation: `Total utang ${rp(c.t)}.`,
      },
      {
        title: 'Persen yang lunas',
        prompt: `Pembayaran ${rp(paid)} itu berapa persen dari total utang?`,
        inputType: 'percent',
        inputLabel: 'Bagian yang lunas (%)',
        inputPlaceholder: 'Contoh: 40',
        unitSuffix: '%',
        expectedAnswer: c.p,
        hints: {
          konsep: 'Persen = bagian ÷ keseluruhan × 100. Keseluruhannya adalah total utang.',
          langkah: `Hitung ${rp(paid)} ÷ ${rp(c.t)} × 100.`,
          pembahasan: `${rp(paid)} ÷ ${rp(c.t)} × 100 = ${koma(c.p)}%.`,
        },
        explanation: `Sudah lunas ${koma(c.p)}%.`,
      },
      {
        title: 'Cicilan per minggu',
        prompt: `Sisanya dicicil ${c.w} minggu sama rata. Berapa cicilan tiap minggu?`,
        inputType: 'currency',
        inputLabel: 'Cicilan per minggu (Rp)',
        inputPlaceholder: 'Contoh: 5.000',
        expectedAnswer: weekly,
        hints: {
          konsep: 'Cari dulu sisa utangnya, baru dibagi rata.',
          langkah: `1) Sisa = ${rp(c.t)} − ${rp(paid)}. 2) Cicilan = sisa ÷ ${c.w}.`,
          pembahasan: `Sisa = ${rp(left)}. Cicilan = ${rp(left)} ÷ ${c.w} = ${rp(weekly)}.`,
        },
        explanation: `Sisa ${rp(left)}, dicicil ${rp(weekly)} per minggu.`,
      },
    ]
  );
}

/* ---------- 3. Pesan stok lewat HP ---------- */

export function generatePesanStok(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [
          { item: 'air mineral', unit: 'botol', day: 12, lead: 3, safe: 14, have: 26, box: 12, price: 22000, ship: 5000 },
          { item: 'roti kemasan', unit: 'bungkus', day: 15, lead: 4, safe: 20, have: 30, box: 10, price: 18000, ship: 7000 },
        ]
      : grade === 8
        ? [
            { item: 'buku tulis', unit: 'buah', day: 18, lead: 5, safe: 30, have: 47, box: 20, price: 52000, ship: 12000 },
            { item: 'susu kotak', unit: 'kotak', day: 24, lead: 4, safe: 40, have: 35, box: 24, price: 84000, ship: 15000 },
          ]
        : [
            { item: 'pulpen', unit: 'buah', day: 32, lead: 6, safe: 48, have: 71, box: 36, price: 64800, ship: 18000 },
            { item: 'biskuit', unit: 'bungkus', day: 27, lead: 7, safe: 45, have: 58, box: 48, price: 96000, ship: 20000 },
          ]
  );
  const need = c.day * c.lead + c.safe - c.have;
  const boxes = Math.ceil(need / c.box);
  const spare = boxes * c.box - need;
  const cost = boxes * c.price + c.ship;

  return stepped(
    {
      id: 'pesan_stok',
      category: 'Konversi Satuan',
      stationKind: 'grosir',
      stationTitle: 'HP Pesanan · Stok Jangan Sampai Kosong',
      chapterLabel: 'Gudang Koperasi',
      prompt: `Stok ${c.item} menipis. Pesanan baru sampai ${c.lead} hari lagi, jadi pesan sekarang supaya rak tidak kosong. Pemasok hanya menjual per dus utuh.`,
      contextData: [
        { label: 'Terjual rata-rata', value: `${c.day} ${c.unit} / hari` },
        { label: 'Lama pengiriman', value: `${c.lead} hari` },
        { label: 'Cadangan aman', value: `${c.safe} ${c.unit}` },
        { label: 'Sisa stok sekarang', value: `${c.have} ${c.unit}` },
        { label: 'Isi 1 dus', value: `${c.box} ${c.unit}` },
        { label: 'Harga dan ongkir', value: `${rp(c.price)} / dus · ongkir ${rp(c.ship)}` },
      ],
      cashDeltaCorrect: 12000,
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0.2,
      satisfactionDeltaWrong: -0.05,
      triggersDeliveryBox: true,
    },
    [
      {
        title: 'Hitung kebutuhan',
        prompt: `Berapa ${c.unit} yang perlu ditambah supaya cukup sampai pesanan datang dan cadangan tetap aman?`,
        inputType: 'number',
        inputLabel: `Kekurangan stok (${c.unit})`,
        inputPlaceholder: 'Contoh: 40',
        unitSuffix: c.unit,
        expectedAnswer: need,
        hints: {
          konsep: 'Yang dibutuhkan = penjualan selama menunggu + cadangan. Kurangi dengan stok yang masih ada.',
          langkah: `${c.day} × ${c.lead} + ${c.safe} − ${c.have}. Kerjakan perkaliannya dulu.`,
          pembahasan: `${c.day} × ${c.lead} = ${c.day * c.lead}. Lalu ${c.day * c.lead} + ${c.safe} − ${c.have} = ${formatRibuan(need)} ${c.unit}.`,
        },
        explanation: `Kurang ${need} ${c.unit}.`,
      },
      {
        title: 'Jadikan dus',
        prompt: 'Berapa dus paling sedikit yang harus dipesan?',
        inputType: 'number',
        inputLabel: 'Jumlah dus',
        inputPlaceholder: 'Contoh: 4',
        unitSuffix: 'dus',
        expectedAnswer: boxes,
        hints: {
          konsep: 'Dus tidak bisa dibeli setengah. Kalau pembagiannya bersisa, bulatkan ke atas supaya stok tidak kurang.',
          langkah: `Hitung ${need} ÷ ${c.box}, lalu lihat apakah ada sisanya.`,
          pembahasan: spare === 0
            ? `${need} ÷ ${c.box} = ${boxes} tepat, jadi ${boxes} dus.`
            : `${need} ÷ ${c.box} tidak habis: ${boxes - 1} dus hanya ${(boxes - 1) * c.box} ${c.unit}. Jadi perlu ${boxes} dus.`,
        },
        explanation: `Pesan ${boxes} dus${spare ? `, lebih ${spare} ${c.unit}` : ', pas'}.`,
      },
      {
        title: 'Biaya pesanan',
        prompt: 'Berapa total yang harus ditransfer, termasuk ongkir?',
        inputType: 'currency',
        inputLabel: 'Total transfer (Rp)',
        inputPlaceholder: 'Contoh: 150.000',
        expectedAnswer: cost,
        hints: {
          konsep: 'Ongkir dibayar sekali untuk seluruh pesanan, bukan per dus.',
          langkah: `${boxes} × ${rp(c.price)} + ${rp(c.ship)}.`,
          pembahasan: `${boxes} × ${rp(c.price)} = ${rp(boxes * c.price)}. Ditambah ongkir ${rp(c.ship)} menjadi ${rp(cost)}.`,
        },
        explanation: `Transfer ${rp(cost)}. Kardus segera dikirim ke koperasi!`,
      },
    ]
  );
}

/* ---------- 4. Resep Bu Tini ---------- */

export function generateResepKantin(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [
          { drink: 'es teh', base: 10, sugar: 250, target: 40, perKg: 16000, other: 1100, sell: 2500 },
          { drink: 'es jeruk', base: 5, sugar: 150, target: 50, perKg: 16000, other: 1520, sell: 3000 },
        ]
      : grade === 8
        ? [
            { drink: 'es teh', base: 8, sugar: 200, target: 60, perKg: 16000, other: 1100, sell: 3000 },
            { drink: 'es jeruk', base: 12, sugar: 300, target: 90, perKg: 18000, other: 1550, sell: 3500 },
          ]
        : [
            { drink: 'es kopi susu', base: 8, sugar: 180, target: 100, perKg: 16000, other: 2640, sell: 4500 },
            { drink: 'es teh tarik', base: 12, sugar: 270, target: 80, perKg: 16000, other: 2140, sell: 4000 },
          ]
  );
  const sugar = (c.sugar / c.base) * c.target;
  const sugarCost = (sugar / 1000) * c.perKg;
  const unit = sugarCost / c.target + c.other;
  const profit = (c.sell - unit) * c.target;

  return stepped(
    {
      id: 'resep_kantin',
      category: 'Proporsi',
      stationKind: 'event',
      stationTitle: `Dapur Kantin · Resep ${c.drink} Bu Tini`,
      chapterLabel: 'Kantin Bu Tini',
      prompt: `Resep Bu Tini untuk ${c.base} gelas ${c.drink} memakai ${c.sugar} gram gula. Besok ada lomba antarkelas dan ia mau membuat ${c.target} gelas dengan rasa yang sama.`,
      contextData: [
        { label: 'Resep dasar', value: `${c.base} gelas · ${c.sugar} g gula` },
        { label: 'Harga gula', value: `${rp(c.perKg)} / kg` },
        { label: 'Bahan lain', value: `${rp(c.other)} / gelas` },
        { label: 'Harga jual', value: `${rp(c.sell)} / gelas` },
        { label: 'Rencana', value: `${c.target} gelas` },
      ],
      cashDeltaCorrect: 15000,
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0.25,
      satisfactionDeltaWrong: -0.05,
    },
    [
      {
        title: 'Perbesar resep',
        prompt: `Berapa gram gula untuk ${c.target} gelas?`,
        inputType: 'number',
        inputLabel: 'Gula yang dibutuhkan (gram)',
        inputPlaceholder: 'Contoh: 800',
        unitSuffix: 'gram',
        expectedAnswer: sugar,
        hints: {
          konsep: 'Perbandingan senilai: gelas bertambah berapa kali, gulanya juga bertambah sebanyak itu.',
          langkah: `Cari gula untuk 1 gelas: ${c.sugar} ÷ ${c.base}. Lalu kalikan ${c.target}.`,
          pembahasan: `${c.sugar} ÷ ${c.base} × ${c.target} = ${formatRibuan(sugar)} gram.`,
        },
        explanation: `Butuh ${formatRibuan(sugar)} gram gula.`,
      },
      {
        title: 'Modal satu gelas',
        prompt: `Berapa modal untuk satu gelas, gula dan bahan lain digabung?`,
        inputType: 'currency',
        inputLabel: 'Modal per gelas (Rp)',
        inputPlaceholder: 'Contoh: 1.200',
        expectedAnswer: unit,
        hints: {
          konsep: 'Harga gula ditulis per kilogram, jadi ubah dulu gram menjadi kilogram. 1 kg = 1.000 gram.',
          langkah: `1) Biaya gula = ${koma(sugar / 1000)} kg × ${rp(c.perKg)}. 2) Bagi ${c.target} gelas. 3) Tambah ${rp(c.other)}.`,
          pembahasan: `Biaya gula ${rp(sugarCost)}, dibagi ${c.target} = ${rp(sugarCost / c.target)} per gelas. Ditambah ${rp(c.other)} menjadi ${rp(unit)}.`,
        },
        explanation: `Modal per gelas ${rp(unit)}.`,
      },
      {
        title: 'Laba lomba',
        prompt: `Kalau semua gelas laku, berapa laba Bu Tini?`,
        inputType: 'currency',
        inputLabel: 'Laba seluruhnya (Rp)',
        inputPlaceholder: 'Contoh: 60.000',
        expectedAnswer: profit,
        hints: {
          konsep: 'Laba per gelas = harga jual − modal. Laba seluruhnya = laba per gelas × banyak gelas.',
          langkah: `(${rp(c.sell)} − ${rp(unit)}) × ${c.target}.`,
          pembahasan: `${rp(c.sell - unit)} × ${c.target} = ${rp(profit)}.`,
        },
        explanation: `Laba ${rp(profit)} kalau habis semua.`,
      },
    ]
  );
}

/* ---------- 5. Data Pak Budi ---------- */

export function generateDataPengunjung(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [[24, 30, 18, 36, 27], [40, 25, 35, 20, 30], [16, 28, 22, 30, 24]]
      : grade === 8
        ? [[42, 55, 38, 61, 49], [64, 48, 72, 56, 50], [35, 47, 52, 41, 60]]
        : [[40, 62, 55, 71, 52], [50, 68, 44, 73, 65], [80, 95, 72, 87, 96]]
  );
  const n = c.length;
  const sum = c.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const sorted = [...c].sort((a, b) => a - b);
  const median = sorted[2];
  const range = sorted[4] - sorted[0];
  const goal = mean + pick([2, 3]);
  const sixth = goal * 6 - sum;
  const growth = ((c[4] - c[0]) / c[0]) * 100;
  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

  const rata: ChallengeStep = {
    title: 'Rata-rata',
    prompt: 'Berapa rata-rata pengunjung per hari?',
    inputType: 'number',
    inputLabel: 'Rata-rata pengunjung',
    inputPlaceholder: 'Contoh: 30',
    unitSuffix: 'orang',
    expectedAnswer: mean,
    hints: {
      konsep: 'Rata-rata = jumlah semua data ÷ banyak data.',
      langkah: `(${c.join(' + ')}) ÷ ${n}.`,
      pembahasan: `${sum} ÷ ${n} = ${mean}.`,
    },
    explanation: `Rata-ratanya ${mean} orang per hari.`,
  };
  const tengah: ChallengeStep = {
    title: 'Nilai tengah',
    prompt: 'Berapa median (nilai tengah) pengunjung?',
    inputType: 'number',
    inputLabel: 'Median',
    inputPlaceholder: 'Contoh: 28',
    unitSuffix: 'orang',
    expectedAnswer: median,
    hints: {
      konsep: 'Median adalah nilai paling tengah setelah data DIURUTKAN dari kecil ke besar.',
      langkah: `Urutkan dulu: ${sorted.join(', ')}. Ambil yang di tengah.`,
      pembahasan: `Urutannya ${sorted.join(', ')}. Yang ke-3 adalah ${median}.`,
    },
    explanation: `Mediannya ${median} orang.`,
  };
  const jangkauan: ChallengeStep = {
    title: 'Selisih teramai dan tersepi',
    prompt: 'Berapa selisih pengunjung hari teramai dan hari tersepi?',
    inputType: 'number',
    inputLabel: 'Jangkauan data',
    inputPlaceholder: 'Contoh: 15',
    unitSuffix: 'orang',
    expectedAnswer: range,
    hints: {
      konsep: 'Selisih data terbesar dan terkecil disebut jangkauan.',
      langkah: 'Cari batang tertinggi dan terendah di grafik, lalu kurangkan.',
      pembahasan: `${sorted[4]} − ${sorted[0]} = ${range}.`,
    },
    explanation: `Jangkauannya ${range} orang.`,
  };
  const target: ChallengeStep = {
    title: 'Target hari Sabtu',
    prompt: `Pak Budi ingin rata-rata enam hari menjadi ${goal}. Berapa pengunjung yang harus datang hari Sabtu?`,
    inputType: 'number',
    inputLabel: 'Pengunjung hari Sabtu',
    inputPlaceholder: 'Contoh: 60',
    unitSuffix: 'orang',
    expectedAnswer: sixth,
    hints: {
      konsep: 'Kerjakan terbalik: rata-rata × banyak hari = jumlah seluruh pengunjung.',
      langkah: `1) Jumlah yang dibutuhkan = ${goal} × 6. 2) Kurangi dengan jumlah lima hari, ${sum}.`,
      pembahasan: `${goal} × 6 = ${goal * 6}. Lalu ${goal * 6} − ${sum} = ${sixth}.`,
    },
    explanation: `Sabtu perlu ${sixth} pengunjung.`,
  };
  const naik: ChallengeStep = {
    title: 'Kenaikan sepekan',
    prompt: 'Dibanding Senin, pengunjung hari Jumat naik berapa persen?',
    inputType: 'percent',
    inputLabel: 'Kenaikan (%)',
    inputPlaceholder: 'Contoh: 25',
    unitSuffix: '%',
    expectedAnswer: growth,
    hints: {
      konsep: 'Persen kenaikan = selisih ÷ nilai AWAL × 100.',
      langkah: `(${c[4]} − ${c[0]}) ÷ ${c[0]} × 100.`,
      pembahasan: `${c[4] - c[0]} ÷ ${c[0]} × 100 = ${koma(growth)}%.`,
    },
    explanation: `Naik ${koma(growth)}% dari Senin ke Jumat.`,
  };

  return stepped(
    {
      id: 'data_perpus',
      category: 'Data',
      stationKind: 'event',
      stationTitle: 'Perpustakaan · Membaca Data Bersama Pak Budi',
      chapterLabel: 'Perpustakaan',
      prompt: 'Pak Budi mencatat pengunjung perpustakaan yang mampir jajan ke koperasi. Bantu ia membaca grafiknya supaya stok pekan depan pas.',
      contextData: [
        { label: 'Lama pencatatan', value: `${n} hari` },
        { label: 'Satuan', value: 'orang per hari' },
      ],
      chart: { title: 'Pengunjung per hari', unit: '', bars: c.map((value, i) => ({ label: days[i], value })) },
      cashDeltaCorrect: 12000,
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0.2,
      satisfactionDeltaWrong: -0.05,
    },
    grade === 7 ? [jangkauan, rata, tengah] : grade === 8 ? [rata, tengah, target] : [rata, tengah, target, naik]
  );
}

/* ---------- 6. Kebun ---------- */

export function generatePanenKebun(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [
          { crop: 'kangkung', beds: 4, l: 5, w: 2, ons: 5, price: 12000, loss: 0 },
          { crop: 'bayam', beds: 5, l: 4, w: 2, ons: 6, price: 10000, loss: 0 },
        ]
      : grade === 8
        ? [
            { crop: 'tomat', beds: 6, l: 4, w: 1.5, ons: 10, price: 15000, loss: 10 },
            { crop: 'terong', beds: 4, l: 5, w: 2.5, ons: 8, price: 9000, loss: 5 },
          ]
        : [
            { crop: 'cabai', beds: 4, l: 6, w: 2.5, ons: 5, price: 34000, loss: 10 },
            { crop: 'tomat', beds: 8, l: 4.5, w: 2, ons: 7.5, price: 16000, loss: 15 },
          ]
  );
  const area = c.beds * c.l * c.w;
  const kg = (area * c.ons) / 10;
  const sold = (kg * (100 - c.loss)) / 100;
  const income = sold * c.price;

  return stepped(
    {
      id: 'panen_kebun',
      category: 'Konversi Satuan',
      stationKind: 'event',
      stationTitle: `Kebun Sekolah · Panen ${c.crop}`,
      chapterLabel: 'Kebun Sekolah',
      prompt: `Kelas 7 dan 8 menanam ${c.crop} untuk dijual lewat koperasi. Ada ${c.beds} bedeng yang ukurannya sama, dan panennya sudah siap ditimbang.`,
      contextData: [
        { label: 'Bedeng', value: `${c.beds} buah, ${koma(c.l)} m × ${koma(c.w)} m` },
        { label: 'Hasil panen', value: `${koma(c.ons)} ons / m²` },
        { label: 'Harga jual', value: `${rp(c.price)} / kg` },
        ...(c.loss ? [{ label: 'Rusak saat sortir', value: `${c.loss}%` }] : []),
      ],
      cashDeltaCorrect: Math.round((income * 0.1) / 500) * 500,
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0.25,
      satisfactionDeltaWrong: -0.05,
    },
    [
      {
        title: 'Luas kebun',
        prompt: 'Berapa luas seluruh bedeng?',
        inputType: 'number',
        inputLabel: 'Luas seluruh bedeng (m²)',
        inputPlaceholder: 'Contoh: 50',
        unitSuffix: 'm²',
        expectedAnswer: area,
        hints: {
          konsep: 'Luas persegi panjang = panjang × lebar. Setelah itu kalikan banyak bedeng.',
          langkah: `${koma(c.l)} × ${koma(c.w)} × ${c.beds}.`,
          pembahasan: `${koma(c.l)} × ${koma(c.w)} = ${koma(c.l * c.w)} m² per bedeng. Dikali ${c.beds} menjadi ${area} m².`,
        },
        explanation: `Luas seluruhnya ${area} m².`,
      },
      {
        title: 'Ons menjadi kilogram',
        prompt: 'Berapa kilogram hasil panennya?',
        inputType: 'number',
        inputLabel: 'Hasil panen (kg)',
        inputPlaceholder: 'Contoh: 25',
        unitSuffix: 'kg',
        expectedAnswer: kg,
        hints: {
          konsep: '1 kg = 10 ons. Hitung hasilnya dalam ons dulu, baru ubah ke kilogram.',
          langkah: `1) ${area} × ${koma(c.ons)} ons. 2) Bagi 10.`,
          pembahasan: `${area} × ${koma(c.ons)} = ${koma(area * c.ons)} ons = ${kg} kg.`,
        },
        explanation: `Panennya ${kg} kg.`,
      },
      {
        title: 'Uang panen',
        prompt: c.loss
          ? `Setelah disortir, ${c.loss}% rusak dan tidak dijual. Berapa uang dari sisanya?`
          : 'Kalau semuanya laku, berapa uang yang didapat?',
        inputType: 'currency',
        inputLabel: 'Uang hasil panen (Rp)',
        inputPlaceholder: 'Contoh: 200.000',
        expectedAnswer: income,
        hints: {
          konsep: c.loss
            ? `Yang dijual hanya ${100 - c.loss}% dari panen. Baru kalikan dengan harga per kilogram.`
            : 'Uang = berat (kg) × harga per kilogram.',
          langkah: c.loss
            ? `1) Yang dijual = ${100 - c.loss}% × ${kg} kg. 2) Kalikan ${rp(c.price)}.`
            : `${kg} × ${rp(c.price)}.`,
          pembahasan: `${koma(sold)} kg × ${rp(c.price)} = ${rp(income)}.`,
        },
        explanation: `Hasil panen bernilai ${rp(income)}.`,
      },
    ]
  );
}

/* ---------- 7. Strategi harga Bu Ijah ---------- */

export function generateStrategiHarga(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [
          { item: 'gorengan', cost: 2000, opts: [[2500, 60], [3000, 45], [4000, 20]] },
          { item: 'es lilin', cost: 1000, opts: [[1500, 80], [2000, 50], [2500, 30]] },
        ]
      : grade === 8
        ? [
            { item: 'nasi bungkus mini', cost: 4000, opts: [[4500, 80], [5000, 60], [6000, 28]] },
            { item: 'donat', cost: 2000, opts: [[2500, 90], [3000, 65], [4000, 30]] },
          ]
        : [
            { item: 'keripik pedas', cost: 2500, opts: [[3000, 120], [3500, 90], [4500, 44]] },
            { item: 'roti bakar', cost: 5000, opts: [[6000, 70], [7500, 40], [9000, 24]] },
          ]
  );
  // Listed in no order, or the middle price would always be the answer
  c.opts = shuffled(c.opts);
  const laba = c.opts.map(([price, qty]) => (price - c.cost) * qty);
  const best = laba.indexOf(Math.max(...laba));
  const letter = ['A', 'B', 'C'];
  const pct = ((c.opts[best][0] - c.cost) / c.cost) * 100;
  const profitStep = (i: number): ChallengeStep => ({
    title: `Laba harga ${letter[i]}`,
    prompt: `Kalau memakai harga ${letter[i]} (${rp(c.opts[i][0])}), berapa laba sehari?`,
    inputType: 'currency',
    inputLabel: `Laba sehari dengan harga ${letter[i]} (Rp)`,
    inputPlaceholder: 'Contoh: 35.000',
    expectedAnswer: laba[i],
    hints: {
      konsep: 'Laba = (harga jual − modal) × banyak yang laku.',
      langkah: `(${rp(c.opts[i][0])} − ${rp(c.cost)}) × ${c.opts[i][1]}.`,
      pembahasan: `${rp(c.opts[i][0] - c.cost)} × ${c.opts[i][1]} = ${rp(laba[i])}.`,
    },
    explanation: `Laba harga ${letter[i]}: ${rp(laba[i])}.`,
  });

  return stepped(
    {
      id: 'strategi_harga',
      category: 'Persentase',
      stationKind: 'event',
      stationTitle: 'Warung Bu Ijah · Harga Mana yang Paling Untung?',
      chapterLabel: 'Kampung · Warung Bu Ijah',
      prompt: `Modal satu ${c.item} ${rp(c.cost)}. Makin murah makin laku, makin mahal makin sepi. Bu Ijah sudah mencoba tiga harga dan mencatat berapa yang laku.`,
      contextData: [
        { label: 'Barang', value: c.item },
        { label: 'Modal', value: `${rp(c.cost)} / buah` },
      ],
      table: {
        head: ['Pilihan', 'Harga jual', 'Laku sehari'],
        rows: c.opts.map(([price, qty], i) => [`Harga ${letter[i]}`, rp(price), `${qty} buah`]),
      },
      cashDeltaCorrect: 12000,
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0.25,
      satisfactionDeltaWrong: -0.05,
    },
    [
      profitStep(0),
      profitStep(1),
      {
        title: 'Pilih harga terbaik',
        prompt: 'Hitung juga harga C, lalu pilih harga yang memberi laba sehari paling besar.',
        inputType: 'choice',
        inputLabel: 'Harga dengan laba terbesar',
        expectedAnswer: best,
        choices: c.opts.map(([price], i) => ({ id: letter[i], label: `Harga ${letter[i]}`, detail: rp(price) })),
        expectedChoiceId: letter[best],
        hints: {
          konsep: 'Harga paling mahal belum tentu paling untung. Bandingkan laba sehari, bukan laba per buah.',
          langkah: `Laba C = (${rp(c.opts[2][0])} − ${rp(c.cost)}) × ${c.opts[2][1]}. Bandingkan ketiganya.`,
          pembahasan: `A ${rp(laba[0])}, B ${rp(laba[1])}, C ${rp(laba[2])}. Yang terbesar adalah Harga ${letter[best]}.`,
        },
        explanation: `Harga ${letter[best]} paling untung, ${rp(laba[best])} sehari.`,
      },
      {
        title: 'Persen untung',
        prompt: `Dengan harga terbaik itu, untungnya berapa persen dari modal?`,
        inputType: 'percent',
        inputLabel: 'Untung dari modal (%)',
        inputPlaceholder: 'Contoh: 30',
        unitSuffix: '%',
        expectedAnswer: pct,
        hints: {
          konsep: 'Persen untung = untung per buah ÷ modal × 100.',
          langkah: `(${rp(c.opts[best][0])} − ${rp(c.cost)}) ÷ ${rp(c.cost)} × 100.`,
          pembahasan: `${rp(c.opts[best][0] - c.cost)} ÷ ${rp(c.cost)} × 100 = ${koma(pct)}%.`,
        },
        explanation: `Untungnya ${pct}% dari modal.`,
      },
    ]
  );
}

/* ---------- 8. Diskon bertingkat Bang Jali ---------- */

export function generateDiskonBertingkat(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [{ base: 100000, a: 10, b: 10, rival: 20 }, { base: 80000, a: 20, b: 10, rival: 25 }]
      : grade === 8
        ? [{ base: 150000, a: 20, b: 10, rival: 25 }, { base: 200000, a: 25, b: 10, rival: 35 }]
        : [{ base: 240000, a: 25, b: 20, rival: 45 }, { base: 320000, a: 30, b: 15, rival: 40 }]
  );
  const item = pick(['karung kerupuk mentah', 'kardus buah jeruk', 'lusin toples kue']);
  const first = (c.base * (100 - c.a)) / 100;
  const last = (first * (100 - c.b)) / 100;
  const rival = (c.base * (100 - c.rival)) / 100;
  const total = 100 - (last / c.base) * 100;
  const real = Math.round(total * 100) / 100;
  const cheaper = last < rival ? 'jali' : 'rival';

  return stepped(
    {
      id: 'diskon_bertingkat',
      category: 'Persentase',
      stationKind: 'event',
      stationTitle: 'Pasar Pagi · Diskon Bertingkat Bang Jali',
      chapterLabel: 'Kampung · Pasar Pagi',
      prompt: `Bang Jali berseru, "Satu ${item} ${rp(c.base)}, diskon ${c.a}%, masih ditambah ${c.b}% lagi!" Lapak sebelah menjual barang yang sama dengan harga awal sama, tetapi diskonnya langsung ${c.rival}%.`,
      contextData: [
        { label: 'Harga awal', value: rp(c.base) },
        { label: 'Bang Jali', value: `${c.a}% lalu ${c.b}%` },
        { label: 'Lapak sebelah', value: `${c.rival}% sekali` },
      ],
      cashDeltaCorrect: 12000,
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0.2,
      satisfactionDeltaWrong: -0.05,
    },
    [
      {
        title: 'Diskon pertama',
        prompt: `Berapa harganya setelah diskon ${c.a}%?`,
        inputType: 'currency',
        inputLabel: 'Harga setelah diskon pertama (Rp)',
        inputPlaceholder: 'Contoh: 90.000',
        expectedAnswer: first,
        hints: {
          konsep: `Diskon ${c.a}% berarti kamu membayar ${100 - c.a}% dari harga awal.`,
          langkah: `${100 - c.a}/100 × ${rp(c.base)}.`,
          pembahasan: `${100 - c.a}% × ${rp(c.base)} = ${rp(first)}.`,
        },
        explanation: `Setelah diskon pertama ${rp(first)}.`,
      },
      {
        title: 'Diskon kedua',
        prompt: `Diskon ${c.b}% berikutnya dihitung dari harga yang BARU. Berapa harga akhirnya?`,
        inputType: 'currency',
        inputLabel: 'Harga akhir Bang Jali (Rp)',
        inputPlaceholder: 'Contoh: 81.000',
        expectedAnswer: last,
        hints: {
          konsep: 'Diskon kedua memotong harga yang sudah didiskon, bukan harga awal.',
          langkah: `${100 - c.b}/100 × ${rp(first)}.`,
          pembahasan: `${100 - c.b}% × ${rp(first)} = ${rp(last)}.`,
        },
        explanation: `Harga akhir Bang Jali ${rp(last)}.`,
      },
      {
        title: 'Bandingkan lapak',
        prompt: 'Hitung harga lapak sebelah. Lapak mana yang lebih murah?',
        inputType: 'choice',
        inputLabel: 'Lapak yang lebih murah',
        expectedAnswer: cheaper === 'jali' ? 0 : 1,
        choices: [
          { id: 'jali', label: 'Bang Jali', detail: `${c.a}% + ${c.b}%` },
          { id: 'rival', label: 'Lapak sebelah', detail: `${c.rival}%` },
        ],
        expectedChoiceId: cheaper,
        hints: {
          konsep: `Diskon ${c.a}% + ${c.b}% tidak sama dengan diskon ${c.a + c.b}%. Bandingkan harga akhirnya.`,
          langkah: `Lapak sebelah = ${100 - c.rival}/100 × ${rp(c.base)}.`,
          pembahasan: `Lapak sebelah ${rp(rival)}, Bang Jali ${rp(last)}. Lebih murah ${cheaper === 'jali' ? 'Bang Jali' : 'Lapak sebelah'}.`,
        },
        explanation: `${cheaper === 'jali' ? 'Bang Jali' : 'Lapak sebelah'} lebih murah ${rp(Math.abs(last - rival))}.`,
      },
      {
        title: 'Diskon sebenarnya',
        prompt: 'Jadi, diskon Bang Jali sebenarnya berapa persen dari harga awal?',
        inputType: 'percent',
        inputLabel: 'Diskon sebenarnya (%)',
        inputPlaceholder: 'Contoh: 19',
        unitSuffix: '%',
        expectedAnswer: real,
        hints: {
          konsep: 'Bandingkan seluruh potongan harga dengan harga AWAL.',
          langkah: `(${rp(c.base)} − ${rp(last)}) ÷ ${rp(c.base)} × 100.`,
          pembahasan: `${rp(c.base - last)} ÷ ${rp(c.base)} × 100 = ${koma(real)}%.`,
        },
        explanation: `Diskon sebenarnya ${koma(real)}%, bukan ${c.a + c.b}%.`,
      },
    ]
  );
}

/* ---------- 9. Timbangan grosir ---------- */

export function generateKemasUlang(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [
          { item: 'gula pasir', kg: 10, loss: 0, pack: 250, price: 160000, up: 25 },
          { item: 'kacang tanah', kg: 5, loss: 0, pack: 100, price: 150000, up: 50 },
        ]
      : grade === 8
        ? [
            { item: 'beras', kg: 25, loss: 0, pack: 500, price: 300000, up: 25 },
            { item: 'tepung terigu', kg: 20, loss: 0, pack: 400, price: 250000, up: 30 },
          ]
        : [
            { item: 'gula pasir', kg: 50, loss: 4, pack: 400, price: 720000, up: 20 },
            { item: 'kacang hijau', kg: 25, loss: 2, pack: 250, price: 588000, up: 25 },
          ]
  );
  const net = (c.kg * (100 - c.loss)) / 100;
  const packs = (net * 1000) / c.pack;
  const cost = c.price / packs;
  const sell = (cost * (100 + c.up)) / 100;
  const profit = (sell - cost) * packs;

  return stepped(
    {
      id: 'kemas_ulang',
      category: 'Proporsi',
      stationKind: 'event',
      stationTitle: `Timbangan Grosir · Kemas Ulang ${c.item}`,
      chapterLabel: 'Toko Grosir Pak Darto',
      prompt: `Satu karung ${c.item} ${c.kg} kg lebih murah daripada membeli kemasan kecil. Timbang dan bungkus ulang menjadi kemasan ${c.pack} gram untuk dijual di koperasi.${c.loss ? ` Saat dikemas, ${c.loss}% tercecer.` : ''}`,
      contextData: [
        { label: 'Isi karung', value: `${c.kg} kg` },
        { label: 'Harga karung', value: rp(c.price) },
        { label: 'Isi kemasan', value: `${c.pack} gram` },
        { label: 'Untung yang diinginkan', value: `${c.up}%` },
        ...(c.loss ? [{ label: 'Tercecer', value: `${c.loss}%` }] : []),
      ],
      cashDeltaCorrect: 15000,
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0.2,
      satisfactionDeltaWrong: -0.05,
    },
    [
      {
        title: 'Banyak kemasan',
        prompt: 'Berapa kemasan yang bisa dibuat?',
        inputType: 'number',
        inputLabel: 'Banyak kemasan',
        inputPlaceholder: 'Contoh: 40',
        unitSuffix: 'kemasan',
        expectedAnswer: packs,
        hints: {
          konsep: 'Samakan satuannya dulu: 1 kg = 1.000 gram.',
          langkah: `${c.loss ? `Yang tersisa ${100 - c.loss}% × ${c.kg} kg = ${koma(net)} kg. ` : ''}Ubah ${koma(net)} kg ke gram, lalu bagi ${c.pack}.`,
          pembahasan: `${formatRibuan(net * 1000)} gram ÷ ${c.pack} gram = ${formatRibuan(packs)} kemasan.`,
        },
        explanation: `Jadi ${packs} kemasan.`,
      },
      {
        title: 'Modal per kemasan',
        prompt: 'Berapa modal satu kemasan?',
        inputType: 'currency',
        inputLabel: 'Modal per kemasan (Rp)',
        inputPlaceholder: 'Contoh: 4.000',
        expectedAnswer: cost,
        hints: {
          konsep: 'Bagi harga satu karung dengan banyak kemasan yang jadi.',
          langkah: `${rp(c.price)} ÷ ${packs}.`,
          pembahasan: `${rp(c.price)} ÷ ${packs} = ${rp(cost)}.`,
        },
        explanation: `Modal per kemasan ${rp(cost)}.`,
      },
      {
        title: 'Harga jual',
        prompt: `Berapa harga jual satu kemasan supaya untung ${c.up}%?`,
        inputType: 'currency',
        inputLabel: 'Harga jual per kemasan (Rp)',
        inputPlaceholder: 'Contoh: 5.000',
        expectedAnswer: sell,
        hints: {
          konsep: `Harga jual = modal + ${c.up}% dari modal.`,
          langkah: `${c.up}/100 × ${rp(cost)}, lalu tambahkan ke modal.`,
          pembahasan: `${rp(cost)} + ${rp(sell - cost)} = ${rp(sell)}.`,
        },
        explanation: `Harga jual ${rp(sell)} per kemasan.`,
      },
      {
        title: 'Laba satu karung',
        prompt: 'Kalau semua kemasan laku, berapa laba dari satu karung?',
        inputType: 'currency',
        inputLabel: 'Laba satu karung (Rp)',
        inputPlaceholder: 'Contoh: 60.000',
        expectedAnswer: profit,
        hints: {
          konsep: 'Laba seluruhnya = untung per kemasan × banyak kemasan.',
          langkah: `(${rp(sell)} − ${rp(cost)}) × ${packs}.`,
          pembahasan: `${rp(sell - cost)} × ${packs} = ${rp(profit)}.`,
        },
        explanation: `Laba satu karung ${rp(profit)}.`,
      },
    ]
  );
}

/** A month of weather read off a chart, then used to stock the shelf. */
export function generateDataCuaca(grade: GradeLevel): ChallengeData {
  const days = grade === 7 ? 20 : grade === 8 ? 25 : 40;
  const [rain, cloud] = pick(
    grade === 7
      ? [[4, 6], [8, 5], [12, 3]]
      : grade === 8
        ? [[10, 7], [5, 8], [15, 4]]
        : [[14, 10], [18, 6], [6, 16]]
  );
  const share = (rain / days) * 100;
  const ahead = grade === 9 ? 20 : 30;
  const expected = (rain * ahead) / days;
  const perDay = pick([3, 4, 5]);
  const left = pick([2, 5, 6]);
  const need = expected * perDay - left;
  const buy = pick([8000, 10000]);
  const sell = buy + pick([2000, 2500]);
  const profit = expected * perDay * (sell - buy);

  const steps: ChallengeStep[] = [
    {
      title: 'Persentase hari hujan',
      prompt: `Dari ${days} hari, berapa persen yang hujan?`,
      inputType: 'percent',
      inputLabel: 'Hari hujan (%)',
      inputPlaceholder: 'Contoh: 25',
      unitSuffix: '%',
      expectedAnswer: share,
      hints: {
        konsep: 'Persentase = bagian ÷ keseluruhan × 100. Bagiannya hari hujan, keseluruhannya semua hari yang dicatat.',
        langkah: `Baca batang Hujan di grafik, lalu bagi dengan ${days} dan kalikan 100.`,
        pembahasan: `${rain} ÷ ${days} × 100 = ${koma(share)}%.`,
      },
      explanation: `Hujan turun pada ${koma(share)}% hari yang dicatat.`,
    },
    {
      title: 'Perkiraan ke depan',
      prompt: `Kalau polanya sama, kira-kira berapa hari hujan dalam ${ahead} hari berikutnya?`,
      inputType: 'number',
      inputLabel: 'Perkiraan hari hujan',
      inputPlaceholder: 'Contoh: 9',
      unitSuffix: 'hari',
      expectedAnswer: expected,
      hints: {
        konsep: 'Perkiraan = peluang × banyak hari. Peluangnya dari catatan tadi.',
        langkah: `Hitung ${koma(share)}% dari ${ahead}.`,
        pembahasan: `${koma(share)} ÷ 100 × ${ahead} = ${expected}.`,
      },
      explanation: `Sekitar ${expected} hari hujan. Ini perkiraan, bukan kepastian.`,
    },
    {
      title: 'Stok jas hujan',
      prompt: `Setiap hari hujan terjual ${perDay} jas hujan. Di rak masih ada ${left}. Berapa yang perlu dipesan?`,
      inputType: 'number',
      inputLabel: 'Pesanan jas hujan',
      inputPlaceholder: 'Contoh: 20',
      unitSuffix: 'buah',
      expectedAnswer: need,
      hints: {
        konsep: 'Pesanan = kebutuhan − stok yang masih ada.',
        langkah: `Kebutuhan = ${expected} hari × ${perDay} buah. Kurangi dengan ${left}.`,
        pembahasan: `${expected} × ${perDay} = ${expected * perDay}. Lalu ${expected * perDay} − ${left} = ${need}.`,
      },
      explanation: `Pesan ${need} jas hujan.`,
    },
  ];
  if (grade === 9) {
    steps.push({
      title: 'Perkiraan laba',
      prompt: `Harga beli ${rp(buy)}, harga jual ${rp(sell)}. Berapa laba kalau semua kebutuhan ${expected * perDay} jas hujan terjual?`,
      inputType: 'currency',
      inputLabel: 'Perkiraan laba',
      inputPlaceholder: 'Contoh: 60000',
      expectedAnswer: profit,
      hints: {
        konsep: 'Laba = (harga jual − harga beli) × banyak barang.',
        langkah: `Cari laba satu jas hujan dulu, lalu kalikan ${expected * perDay}.`,
        pembahasan: `(${rp(sell)} − ${rp(buy)}) × ${expected * perDay} = ${rp(profit)}.`,
      },
      explanation: `Perkiraan labanya ${rp(profit)}.`,
    });
  }
  return stepped(
    {
      id: 'data_cuaca',
      category: 'Data',
      stationKind: 'event',
      stationTitle: 'Perpustakaan · Catatan Cuaca Pak Budi',
      chapterLabel: 'Perpustakaan',
      prompt: `Pak Budi mencatat cuaca selama ${days} hari. Pakai catatannya untuk menyiapkan stok jas hujan di koperasi.`,
      contextData: [
        { label: 'Lama pencatatan', value: `${days} hari` },
        { label: 'Sisa jas hujan', value: `${left} buah` },
      ],
      chart: {
        title: 'Banyak hari menurut cuaca', unit: '',
        bars: [{ label: 'Cerah', value: days - rain - cloud }, { label: 'Berawan', value: cloud }, { label: 'Hujan', value: rain }],
      },
      cashDeltaCorrect: 12000,
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0.2,
      satisfactionDeltaWrong: -0.05,
    },
    steps
  );
}
