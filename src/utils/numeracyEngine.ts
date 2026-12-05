import {
  ChallengeData,
  GradeLevel,
  LedgerRow,
  ShuMemberRow,
} from '../types/game';
import { formatRibuan, formatRupiah } from './storage';

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Bab 1 / Toko Pak Darto:
 * Barang dijual per lusin (12), kodi (20), gros (144), atau pak (10/12).
 * Kadang Pak Darto menawarkan "promo" yang ternyata lebih mahal per satuan.
 */
export function generateGrosirChallenge(
  grade: GradeLevel,
  cashAvailable: number,
  mode: 'bab1' | 'bab5' | 'free',
  queueLabel?: string
): ChallengeData {
  if (mode === 'bab5') {
    const qtyNeed = grade === 7 ? 60 : grade === 8 ? 80 : 120;
    const unitPool =
      grade === 7
        ? [
            { name: 'kodi', size: 20, item: 'roti kemasan', unitPrice: 2000 },
            { name: 'lusin', size: 12, item: 'air mineral', unitPrice: 2500 },
          ]
        : grade === 8
        ? [
            { name: 'kodi', size: 20, item: 'buku tamu Pentas Seni', unitPrice: 2500 },
            { name: 'lusin', size: 12, item: 'air mineral botol', unitPrice: 2250 },
          ]
        : [
            { name: 'lusin', size: 12, item: 'goodie bag OSIS', unitPrice: 3500 },
            { name: 'kodi', size: 20, item: 'roti panitia', unitPrice: 2250 },
          ];
    const u = pickRandom(unitPool);
    const packsNeeded = qtyNeed / u.size;
    const packPrice = u.size * u.unitPrice;
    const totalCost = packsNeeded * packPrice;

    return {
      id: 'challenge_b5_osis',
      category: 'Konversi Satuan',
      stationKind: 'grosir',
      stationTitle: 'Toko Grosir Pak Darto · Pesanan Pentas Seni OSIS',
      chapterLabel: 'Bab 5 · Pesanan OSIS',
      prompt: `OSIS memesan tepat ${qtyNeed} buah ${u.item}. Pak Darto hanya menjual per ${u.name} (1 ${u.name} = ${u.size} buah) seharga ${formatRupiah(packPrice)} per ${u.name}. Hitung total biaya yang harus dibayar ke Pak Darto!`,
      contextData: [
        { label: 'Kebutuhan OSIS', value: `${qtyNeed} buah` },
        { label: `Isi 1 ${u.name}`, value: `${u.size} buah` },
        { label: `Harga 1 ${u.name}`, value: formatRupiah(packPrice) },
      ],
      inputType: 'currency',
      inputLabel: 'Total Biaya Belanja (Rp)',
      inputPlaceholder: 'Contoh: 120.000',
      expectedAnswer: totalCost,
      hints: {
        konsep: `Konversi satuan: 1 ${u.name} berisi ${u.size} buah. Cari dulu berapa ${u.name} yang diperlukan untuk memenuhi ${qtyNeed} buah.`,
        langkah: `1) Banyak ${u.name} = ${qtyNeed} ÷ ${u.size} = ${packsNeeded} ${u.name}. 2) Total biaya = ${packsNeeded} × ${formatRupiah(packPrice)}.`,
        pembahasan: `${qtyNeed} ÷ ${u.size} = ${packsNeeded} ${u.name}. Maka biayanya ${packsNeeded} × ${formatRupiah(packPrice)} = ${formatRupiah(totalCost)}.`,
      },
      explanationCorrect: `Tepat! Dibutuhkan ${packsNeeded} ${u.name} dengan total belanja ${formatRupiah(totalCost)}.`,
      cashDeltaCorrect: Math.min(95000, Math.round(totalCost * 0.35)),
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0.3,
      satisfactionDeltaWrong: -0.1,
      triggersDeliveryBox: true,
    };
  }

  // Bab 1 or Free Grosir: Unit comparison with a Trap Promo + limited cash!
  interface UnitScenario {
    item: string;
    cheapLabel: string;
    cheapUnitName: string;
    cheapQty: number;
    cheapUnitPrice: number;
    trapLabel: string;
    trapUnitName: string;
    trapQty: number;
    trapUnitPrice: number;
  }

  const scenariosByGrade: Record<GradeLevel, UnitScenario[]> = {
    7: [
      {
        item: 'buku tulis',
        cheapLabel: 'Paket Biasa (1 Kodi)',
        cheapUnitName: 'kodi',
        cheapQty: 20,
        cheapUnitPrice: 2500,
        trapLabel: 'PROMO HEMAT (1 Lusin)',
        trapUnitName: 'lusin',
        trapQty: 12,
        trapUnitPrice: 3000,
      },
      {
        item: 'pulpen hitam',
        cheapLabel: 'Paket Biasa (1 Pak)',
        cheapUnitName: 'pak',
        cheapQty: 10,
        cheapUnitPrice: 1800,
        trapLabel: 'PROMO SPESIAL (1 Lusin)',
        trapUnitName: 'lusin',
        trapQty: 12,
        trapUnitPrice: 2200,
      },
    ],
    8: [
      {
        item: 'pensil 2B',
        cheapLabel: 'Paket Grosir (1 Gros)',
        cheapUnitName: 'gros',
        cheapQty: 144,
        cheapUnitPrice: 1000,
        trapLabel: 'PROMO KILAT (1 Kodi)',
        trapUnitName: 'kodi',
        trapQty: 20,
        trapUnitPrice: 1300,
      },
      {
        item: 'buku kotak',
        cheapLabel: 'Paket Biasa (1 Kodi)',
        cheapUnitName: 'kodi',
        cheapQty: 20,
        cheapUnitPrice: 2800,
        trapLabel: 'PROMO HEMAT (1 Lusin)',
        trapUnitName: 'lusin',
        trapQty: 12,
        trapUnitPrice: 3200,
      },
    ],
    9: [
      {
        item: 'spidol papan',
        cheapLabel: 'Paket Grosir (1 Gros)',
        cheapUnitName: 'gros',
        cheapQty: 144,
        cheapUnitPrice: 1250,
        trapLabel: 'PROMO HEBOH (1 Kodi)',
        trapUnitName: 'kodi',
        trapQty: 20,
        trapUnitPrice: 1500,
      },
      {
        item: 'buku saku',
        cheapLabel: 'Paket Biasa (2 Kodi)',
        cheapUnitName: '2 kodi',
        cheapQty: 40,
        cheapUnitPrice: 2400,
        trapLabel: 'PROMO HEMAT (3 Lusin)',
        trapUnitName: '3 lusin',
        trapQty: 36,
        trapUnitPrice: 2750,
      },
    ],
  };

  const sc = pickRandom(scenariosByGrade[grade]);
  const cheapTotal = sc.cheapQty * sc.cheapUnitPrice;
  const trapTotal = sc.trapQty * sc.trapUnitPrice;
  const promoFirst = Math.random() > 0.5;

  const optCheap = {
    id: 'biasa',
    title: sc.cheapLabel,
    packDescription: `Isi ${sc.cheapQty} ${sc.item}`,
    packPrice: cheapTotal,
    unitCount: sc.cheapQty,
    isTrapPromo: false,
  };
  const optTrap = {
    id: 'promo',
    title: sc.trapLabel,
    packDescription: `Isi ${sc.trapQty} ${sc.item}`,
    packPrice: trapTotal,
    unitCount: sc.trapQty,
    isTrapPromo: true,
  };

  const compareOptions = promoFirst ? [optTrap, optCheap] : [optCheap, optTrap];

  return {
    id: mode === 'bab1' ? 'challenge_b1_grosir' : 'free_grosir',
    category: 'Konversi Satuan',
    stationKind: 'grosir',
    stationTitle:
      mode === 'bab1'
        ? 'Toko Grosir Pak Darto · Belanja Stok Awal'
        : queueLabel ?? 'Toko Grosir Pak Darto · Bandingkan Paket',
    chapterLabel:
      mode === 'bab1' ? 'Bab 1 · Rak yang Kosong' : 'Belanja Grosir',
    comparePrompt:
      'Hati-hati! Pak Darto menawarkan promo khusus. Pilih paket yang harga per satuannya PALING MURAH (dan cukup dengan kas):',
    compareOptions,
    expectedChoiceId: 'biasa',
    prompt: `Setelah membandingkan kedua penawaran untuk ${sc.item} dengan kas tersedia ${formatRupiah(cashAvailable)}, ketik harga per 1 buah dari paket yang paling hemat!`,
    contextData: [
      { label: 'Kas Koperasi', value: formatRupiah(cashAvailable) },
      { label: '1 Lusin / 1 Kodi', value: '12 buah / 20 buah' },
      { label: '1 Gros', value: '144 buah (12 lusin)' },
    ],
    inputType: 'currency',
    inputLabel: `Harga Satuan Termurah per 1 ${sc.item} (Rp)`,
    inputPlaceholder: 'Ketik angka, misal 2.500',
    expectedAnswer: sc.cheapUnitPrice,
    hints: {
      konsep:
        'Jangan langsung percaya tulisan "PROMO"! Hitung harga per 1 barang dengan membagi Harga Paket ÷ Jumlah Isi (lusin = 12, kodi = 20, gros = 144).',
      langkah: `Hitung ${optTrap.packPrice.toLocaleString('id-ID')} ÷ ${optTrap.unitCount} dan bandingkan dengan ${optCheap.packPrice.toLocaleString('id-ID')} ÷ ${optCheap.unitCount}.`,
      pembahasan: `Paket "${sc.trapLabel}" = ${formatRupiah(trapTotal)} ÷ ${sc.trapQty} = ${formatRupiah(sc.trapUnitPrice)}/buah. Paket "${sc.cheapLabel}" = ${formatRupiah(cheapTotal)} ÷ ${sc.cheapQty} = ${formatRupiah(sc.cheapUnitPrice)}/buah. Jadi yang benar-benar hemat adalah ${sc.cheapLabel} (${formatRupiah(sc.cheapUnitPrice)}/buah)!`,
    },
    explanationCorrect: `Jeli sekali! ${sc.cheapLabel} ternyata lebih murah (${formatRupiah(sc.cheapUnitPrice)}/buah) dibanding promo Pak Darto (${formatRupiah(sc.trapUnitPrice)}/buah). Kardus stok segera dikirim ke rak Koperasi!`,
    cashDeltaCorrect: mode === 'bab1' ? -Math.min(45000, cheapTotal) : 0,
    cashDeltaWrong: 0,
    satisfactionDeltaCorrect: 0.25,
    satisfactionDeltaWrong: -0.1,
    triggersDeliveryBox: true,
  };
}

/**
 * Bab 2 / Papan Harga:
 * Hitung harga jual dari persentase keuntungan, dibulatkan ke Rp500 terdekat.
 */
export function generatePapanHargaChallenge(
  grade: GradeLevel,
  mode: 'bab2' | 'free'
): ChallengeData {
  // Pasangan (hargaBeli, labaPct) yang hasil exact-nya bukan kelipatan 500 dan tidak ambigu (tidak berakhir 250/750)
  const poolByGrade: Record<
    GradeLevel,
    { item: string; beli: number; pct: number }[]
  > = {
    7: [
      { item: 'Buku Tulis Sinar', beli: 3200, pct: 20 }, // 3840 -> 4000
      { item: 'Pulpen Gel', beli: 2400, pct: 25 }, // 3000 -> wait pick non-round:
      { item: 'Penggaris Mika', beli: 1800, pct: 20 }, // 2160 -> 2000
      { item: 'Penghapus Karet', beli: 1400, pct: 20 }, // 1680 -> 1500
    ],
    8: [
      { item: 'Buku Gambar A4', beli: 3400, pct: 15 }, // 3910 -> 4000
      { item: 'Spidol Warna', beli: 4200, pct: 15 }, // 4830 -> 5000
      { item: 'Rautan Meja', beli: 5600, pct: 15 }, // 6440 -> 6500
    ],
    9: [
      { item: 'Map Kancing', beli: 3800, pct: 18 }, // 4484 -> 4500
      { item: 'Stabilo Pastel', beli: 4600, pct: 15 }, // 5290 -> 5500
      { item: 'Tipe-X Roll', beli: 6200, pct: 12 }, // 6944 -> 7000
    ],
  };

  // Filter out any accidental exact 500 multiple just in case
  const candidates = poolByGrade[grade].filter(
    (c) => (c.beli * (100 + c.pct)) / 100 % 500 !== 0
  );
  const picked = pickRandom(candidates);
  const rawPrice = Math.round((picked.beli * (100 + picked.pct)) / 100);
  const roundedPrice = Math.round(rawPrice / 500) * 500;

  return {
    id: mode === 'bab2' ? 'challenge_b2_harga' : 'free_rak',
    category: 'Persentase',
    stationKind: 'papan_harga',
    stationTitle: 'Papan Harga Koperasi · Menetapkan Harga Jual',
    chapterLabel:
      mode === 'bab2' ? 'Bab 2 · Harga yang Adil' : 'Papan Harga Koperasi',
    prompt: `Harga beli 1 ${picked.item} adalah ${formatRupiah(picked.beli)}. Koperasi menargetkan keuntungan ${picked.pct}%. Agar mudah memberi kembalian, bulatkan harga jual ke Rp500 terdekat. Berapa harga jual yang harus ditulis di papan?`,
    contextData: [
      { label: 'Nama Barang', value: picked.item },
      { label: 'Harga Beli (Modal)', value: formatRupiah(picked.beli) },
      { label: 'Target Keuntungan', value: `${picked.pct}%` },
    ],
    inputType: 'currency',
    inputLabel: 'Harga Jual Dibulatkan ke Rp500 Terdekat (Rp)',
    inputPlaceholder: 'Contoh: 4.000',
    expectedAnswer: roundedPrice,
    hints: {
      konsep:
        'Harga Jual Awal = Harga Beli + (Persentase Untung × Harga Beli). Setelah ketemu, bulatkan ke kelipatan Rp500 terdekat (misal Rp3.840 menjadi Rp4.000, sedangkan Rp3.680 menjadi Rp3.500).',
      langkah: `1) Hitung untung = ${picked.pct}% × ${formatRupiah(picked.beli)}. 2) Tambahkan ke ${formatRupiah(picked.beli)}. 3) Bulatkan ke kelipatan 500 terdekat.`,
      pembahasan: `Untung = ${picked.pct}/100 × ${formatRibuan(picked.beli)} = ${formatRupiah(rawPrice - picked.beli)}. Harga mentah = ${formatRupiah(rawPrice)}. Dibulatkan ke Rp500 terdekat menjadi ${formatRupiah(roundedPrice)}.`,
    },
    explanationCorrect: `Tepat! Harga sebelum pembulatan adalah ${formatRupiah(rawPrice)}, lalu dibulatkan ke Rp500 terdekat menjadi ${formatRupiah(roundedPrice)}.`,
    cashDeltaCorrect: mode === 'bab2' ? 0 : 5000,
    cashDeltaWrong: 0,
    satisfactionDeltaCorrect: 0.2,
    satisfactionDeltaWrong: -0.1,
  };
}

/**
 * Bab 3 / Meja Kasir:
 * NPC antre membawa daftar belanja. Murid menghitung total, diskon, dan kembalian.
 */
export function generateKasirChallenge(
  grade: GradeLevel,
  mode: 'bab3' | 'free',
  buyerLabel = 'Riko (Kelas 8B)'
): ChallengeData {
  const itemA = pickRandom([
    { name: 'Buku Tulis', price: grade === 7 ? 3500 : grade === 8 ? 3800 : 4200 },
    { name: 'Roti Cokelat', price: grade === 7 ? 2500 : grade === 8 ? 3000 : 3500 },
  ]);
  const itemB = pickRandom([
    { name: 'Pulpen', price: grade === 7 ? 2000 : 2500 },
    { name: 'Air Mineral', price: grade === 7 ? 2000 : 2500 },
  ]);

  const qtyA = randInt(2, grade === 7 ? 3 : 4);
  const qtyB = randInt(1, 3);
  const subTotal = qtyA * itemA.price + qtyB * itemB.price;

  let discountAmount = 0;
  let discountLabel = '';
  if (grade === 7) {
    discountAmount = pickRandom([500, 1000, 1500]);
    discountLabel = `Potongan langsung ${formatRupiah(discountAmount)}`;
  } else {
    // Pastikan diskon persentase bulat ratusan/ribuan
    const pct = grade === 8 ? 10 : pickRandom([10, 20]);
    // Adjust subtotal implicitly by picking clean prices; if not clean 100 multiple, round nicely
    const rawDisc = Math.round((subTotal * pct) / 100);
    discountAmount = Math.round(rawDisc / 100) * 100;
    discountLabel = `Diskon Istirahat ${pct}% (${formatRupiah(discountAmount)})`;
  }

  const totalAfterDisc = subTotal - discountAmount;
  const paidBill =
    totalAfterDisc <= 10000
      ? 10000
      : totalAfterDisc <= 20000
      ? 20000
      : 50000;
  const change = paidBill - totalAfterDisc;

  return {
    id: mode === 'bab3' ? 'challenge_b3_istirahat' : 'free_kasir',
    category: 'Bilangan',
    stationKind: 'kasir',
    stationTitle: 'Meja Kasir Koperasi · Layani Antrean Pembeli',
    chapterLabel:
      mode === 'bab3' ? 'Bab 3 · Jam Istirahat yang Sibuk' : 'Kasir Koperasi',
    prompt: `${buyerLabel} ingin membeli ${qtyA} ${itemA.name} (@${formatRupiah(itemA.price)}) dan ${qtyB} ${itemB.name} (@${formatRupiah(itemB.price)}). Ada ${discountLabel.toLowerCase()}. Jika ia membayar dengan uang ${formatRupiah(paidBill)}, berapa uang KEMBALIAN yang harus diberikan?`,
    contextData: [
      { label: `${qtyA} × ${itemA.name}`, value: `@${formatRupiah(itemA.price)}` },
      { label: `${qtyB} × ${itemB.name}`, value: `@${formatRupiah(itemB.price)}` },
      { label: 'Diskon & Bayar', value: `${discountLabel} · Bayar ${formatRupiah(paidBill)}` },
    ],
    inputType: 'currency',
    inputLabel: 'Uang Kembalian Pembeli (Rp)',
    inputPlaceholder: 'Contoh: 4.500',
    expectedAnswer: change,
    hints: {
      konsep:
        'Total Bayar = (Jumlah × Harga Barang) − Diskon. Lalu Kembalian = Uang Pembeli − Total Bayar.',
      langkah: `1) Hitung belanja ${qtyA}×${formatRibuan(itemA.price)} + ${qtyB}×${formatRibuan(itemB.price)}. 2) Kurangi diskon ${formatRupiah(discountAmount)}. 3) Kurangkan hasilnya dari ${formatRupiah(paidBill)}.`,
      pembahasan: `Subtotal = ${formatRupiah(qtyA * itemA.price)} + ${formatRupiah(qtyB * itemB.price)} = ${formatRupiah(subTotal)}. Setelah diskon ${formatRupiah(discountAmount)} menjadi ${formatRupiah(totalAfterDisc)}. Kembalian = ${formatRupiah(paidBill)} − ${formatRupiah(totalAfterDisc)} = ${formatRupiah(change)}.`,
    },
    explanationCorrect: `Pas! Total belanja ${formatRupiah(totalAfterDisc)}, kembalian ${formatRupiah(change)}. ${buyerLabel} tersenyum puas!`,
    cashDeltaCorrect: totalAfterDisc,
    cashDeltaWrong: -2000,
    satisfactionDeltaCorrect: 0.25,
    satisfactionDeltaWrong: -0.35,
  };
}

/**
 * Kejadian Acak:
 * 1) Harga grosir naik X%
 * 2) Roti kedaluwarsa
 * 3) Barang rusak
 */
export function generateRandomEventChallenge(grade: GradeLevel): ChallengeData {
  const kind = pickRandom(['naik_harga', 'roti_kedaluwarsa', 'barang_rusak'] as const);

  if (kind === 'naik_harga') {
    const oldPrice = grade === 7 ? 3000 : grade === 8 ? 4000 : 4500;
    const pct = grade === 7 ? 10 : grade === 8 ? 15 : 20;
    const newPrice = Math.round((oldPrice * (100 + pct)) / 100);
    return {
      id: `event_naik_${Date.now()}`,
      category: 'Persentase',
      stationKind: 'event',
      stationTitle: 'Kabar Mendadak · Harga Grosir Naik!',
      chapterLabel: 'Kejadian Acak Koperasi',
      prompt: `Harga kertas dan buku tulis dari pemasok mendadak naik ${pct}%! Jika harga modal sebelumnya ${formatRupiah(oldPrice)} per buah, berapa harga modal BARU per buah sekarang?`,
      contextData: [
        { label: 'Harga Lama', value: formatRupiah(oldPrice) },
        { label: 'Kenaikan Harga', value: `+${pct}%` },
        { label: 'Dampak', value: 'Modal belanja naik' },
      ],
      inputType: 'currency',
      inputLabel: 'Harga Modal Baru (Rp)',
      inputPlaceholder: 'Ketik angka',
      expectedAnswer: newPrice,
      hints: {
        konsep: 'Kenaikan harga X% berarti Harga Baru = Harga Lama + (X% × Harga Lama).',
        langkah: `Hitung ${pct}% × ${formatRupiah(oldPrice)}, lalu tambahkan ke ${formatRupiah(oldPrice)}.`,
        pembahasan: `Kenaikan = ${pct}/100 × ${formatRibuan(oldPrice)} = ${formatRupiah(newPrice - oldPrice)}. Harga baru = ${formatRupiah(oldPrice)} + ${formatRupiah(newPrice - oldPrice)} = ${formatRupiah(newPrice)}.`,
      },
      explanationCorrect: `Tepat! Harga modal baru menjadi ${formatRupiah(newPrice)}. Pengurus harus cermat menyesuaikan anggaran.`,
      cashDeltaCorrect: 10000,
      cashDeltaWrong: -3000,
      satisfactionDeltaCorrect: 0.15,
      satisfactionDeltaWrong: -0.15,
    };
  }

  if (kind === 'roti_kedaluwarsa') {
    const totalRoti = grade === 7 ? 20 : grade === 8 ? 40 : 50;
    const expiredPct = grade === 7 ? 10 : grade === 8 ? 15 : 20;
    const pricePerRoti = grade === 7 ? 2000 : 2500;
    const expiredCount = (totalRoti * expiredPct) / 100;
    const lossRp = expiredCount * pricePerRoti;

    return {
      id: `event_roti_${Date.now()}`,
      category: 'Persentase',
      stationKind: 'event',
      stationTitle: 'Kejadian Acak · Roti Kedaluwarsa di Rak!',
      chapterLabel: 'Kejadian Acak Koperasi',
      prompt: `Saat memeriksa rak camilan, ternyata ${expiredPct}% dari ${totalRoti} roti (harga modal @${formatRupiah(pricePerRoti)}) sudah melewati tanggal kedaluwarsa dan tidak boleh dijual! Berapa total kerugian Rupiah akibat roti yang kedaluwarsa tersebut?`,
      contextData: [
        { label: 'Jumlah Roti Awal', value: `${totalRoti} buah` },
        { label: 'Kedaluwarsa', value: `${expiredPct}%` },
        { label: 'Harga Modal / Roti', value: formatRupiah(pricePerRoti) },
      ],
      inputType: 'currency',
      inputLabel: 'Total Kerugian Roti Kedaluwarsa (Rp)',
      inputPlaceholder: 'Ketik angka kerugian',
      expectedAnswer: lossRp,
      hints: {
        konsep: 'Cari dulu berapa jumlah roti yang kedaluwarsa, lalu kalikan dengan harga modal tiap roti.',
        langkah: `1) Roti rusak = ${expiredPct}% × ${totalRoti} buah. 2) Kerugian = jumlah roti kedaluwarsa × ${formatRupiah(pricePerRoti)}.`,
        pembahasan: `${expiredPct}% × ${totalRoti} = ${expiredCount} roti kedaluwarsa. Kerugian = ${expiredCount} × ${formatRupiah(pricePerRoti)} = ${formatRupiah(lossRp)}.`,
      },
      explanationCorrect: `Benar! ${expiredCount} roti disingkirkan demi kesehatan siswa, dengan kerugian ${formatRupiah(lossRp)} yang langsung dicatat rapi.`,
      cashDeltaCorrect: 8000,
      cashDeltaWrong: -lossRp,
      satisfactionDeltaCorrect: 0.2,
      satisfactionDeltaWrong: -0.25,
    };
  }

  // Barang rusak
  const boxes = grade === 7 ? 2 : 3;
  const perBox = 12;
  const damaged = grade === 7 ? 4 : grade === 8 ? 6 : 9;
  const unitVal = grade === 7 ? 2500 : 3000;
  const totalItems = boxes * perBox;
  const remainingGood = totalItems - damaged;
  const remainingValue = remainingGood * unitVal;

  return {
    id: `event_rusak_${Date.now()}`,
    category: 'Bilangan',
    stationKind: 'event',
    stationTitle: 'Kejadian Acak · Kardus Bocor Terkena Hujan!',
    chapterLabel: 'Kejadian Acak Koperasi',
    prompt: `Sebanyak ${boxes} lusin buku tulis (@${formatRupiah(unitVal)}) kehujanan di gudang sehingga ${damaged} buah rusak tidak bisa dijual. Berapa nilai uang (Rp) dari sisa buku yang masih bagus?`,
    contextData: [
      { label: 'Stok Awal', value: `${boxes} lusin (${totalItems} buah)` },
      { label: 'Buku Rusak', value: `${damaged} buah` },
      { label: 'Harga per Buku', value: formatRupiah(unitVal) },
    ],
    inputType: 'currency',
    inputLabel: 'Nilai Sisa Buku yang Bagus (Rp)',
    inputPlaceholder: 'Ketik total nilai sisa',
    expectedAnswer: remainingValue,
    hints: {
      konsep: '1 lusin = 12 buah. Hitung sisa buku yang masih baik, lalu kalikan dengan harga per buku.',
      langkah: `1) Total awal = ${boxes} × 12 = ${totalItems}. 2) Sisa baik = ${totalItems} − ${damaged}. 3) Kalikan dengan ${formatRupiah(unitVal)}.`,
      pembahasan: `Sisa buku bagus = ${totalItems} − ${damaged} = ${remainingGood} buah. Nilai sisa = ${remainingGood} × ${formatRupiah(unitVal)} = ${formatRupiah(remainingValue)}.`,
    },
    explanationCorrect: `Cermat! Sisa ${remainingGood} buku masih bernilai ${formatRupiah(remainingValue)} dan siap diselamatkan.`,
    cashDeltaCorrect: 10000,
    cashDeltaWrong: -4000,
    satisfactionDeltaCorrect: 0.15,
    satisfactionDeltaWrong: -0.2,
  };
}

/**
 * Bab 4: Buku Kas & Grafik Batang Penjualan.
 * Murid menemukan baris yang salah di buku kas, lalu menghitung persentase perubahan.
 */
export function generateBab4AuditChallenge(grade: GradeLevel): ChallengeData {
  // Choose clean base & target sales so percent change is an exact integer
  const setsByGrade: Record<
    GradeLevel,
    {
      sales: [number, number, number, number];
      errIdx: number;
      wrongRecorded: number;
      fromIdx: number;
      toIdx: number;
      pctChange: number;
    }[]
  > = {
    7: [
      {
        sales: [40000, 50000, 45000, 60000], // Sen->Sel: +25%
        errIdx: 2,
        wrongRecorded: 35000,
        fromIdx: 0,
        toIdx: 1,
        pctChange: 25,
      },
      {
        sales: [50000, 40000, 60000, 75000], // Rab->Kam: +25%
        errIdx: 1,
        wrongRecorded: 55000,
        fromIdx: 2,
        toIdx: 3,
        pctChange: 25,
      },
    ],
    8: [
      {
        sales: [50000, 60000, 48000, 72000], // Sen->Sel: +20%
        errIdx: 2,
        wrongRecorded: 38000,
        fromIdx: 0,
        toIdx: 1,
        pctChange: 20,
      },
      {
        sales: [40000, 56000, 64000, 80000], // Sen->Sel: +40%
        errIdx: 3,
        wrongRecorded: 68000,
        fromIdx: 0,
        toIdx: 1,
        pctChange: 40,
      },
    ],
    9: [
      {
        sales: [60000, 81000, 54000, 90000], // Sen->Sel: +35%
        errIdx: 2,
        wrongRecorded: 64000,
        fromIdx: 0,
        toIdx: 1,
        pctChange: 35,
      },
      {
        sales: [80000, 92000, 75000, 105000], // Sen->Sel: +15%
        errIdx: 2,
        wrongRecorded: 65000,
        fromIdx: 0,
        toIdx: 1,
        pctChange: 15,
      },
    ],
  };

  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis'];
  const picked = pickRandom(setsByGrade[grade]);

  const ledgerRows: LedgerRow[] = days.map((day, idx) => ({
    day,
    note:
      idx === picked.errIdx
        ? 'Penjualan Harian (Periksa Nota!)'
        : 'Penjualan Harian Sesuai Nota',
    recordedIncome:
      idx === picked.errIdx ? picked.wrongRecorded : picked.sales[idx],
    actualSales: picked.sales[idx],
    isErrorRow: idx === picked.errIdx,
  }));

  const fromDay = days[picked.fromIdx];
  const toDay = days[picked.toIdx];
  const fromVal = picked.sales[picked.fromIdx];
  const toVal = picked.sales[picked.toIdx];

  return {
    id: 'challenge_b4_bukukas',
    category: 'Data',
    stationKind: 'audit',
    stationTitle: 'Meja Kasir · Audit Buku Kas & Grafik Penjualan',
    chapterLabel: 'Bab 4 · Buku Kas yang Hilang',
    ledgerRows,
    ledgerQuestionPrompt:
      'Langkah 1: Klik baris di Buku Kas yang catatannya TIDAK cocok dengan Grafik Batang Penjualan Asli!',
    expectedChoiceId: days[picked.errIdx],
    prompt: `Langkah 2: Berdasarkan Grafik Penjualan Asli, hitung persentase kenaikan penjualan dari hari ${fromDay} (${formatRupiah(fromVal)}) ke hari ${toDay} (${formatRupiah(toVal)})!`,
    contextData: [
      { label: `Asli ${fromDay}`, value: formatRupiah(fromVal) },
      { label: `Asli ${toDay}`, value: formatRupiah(toVal) },
      { label: 'Selisih Penjualan', value: formatRupiah(toVal - fromVal) },
    ],
    inputType: 'percent',
    inputLabel: 'Persentase Kenaikan Penjualan (%)',
    inputPlaceholder: 'Contoh: 25',
    expectedAnswer: picked.pctChange,
    unitSuffix: '%',
    hints: {
      konsep:
        'Pertama cocokkan angka "Catatan Sari" dengan tinggi batang "Penjualan Asli" untuk menemukan hari yang salah. Kedua, Persentase Perubahan = (Selisih ÷ Nilai Awal) × 100%.',
      langkah: `1) Temukan baris di mana Catatan Sari ≠ Grafik Asli (${days[picked.errIdx]}). 2) Hitung (${formatRibuan(toVal)} − ${formatRibuan(fromVal)}) ÷ ${formatRibuan(fromVal)} × 100%.`,
      pembahasan: `Kesalahan catat terjadi pada hari ${days[picked.errIdx]} (tercatat ${formatRupiah(picked.wrongRecorded)}, padahal grafik asli ${formatRupiah(picked.sales[picked.errIdx])}). Kenaikan ${fromDay}→${toDay} = ${formatRupiah(toVal - fromVal)} ÷ ${formatRupiah(fromVal)} × 100% = ${picked.pctChange}%.`,
    },
    explanationCorrect: `Audit berhasil! Kesalahan pada hari ${days[picked.errIdx]} telah diperbaiki dan kenaikan penjualan ${fromDay}→${toDay} adalah ${picked.pctChange}%.`,
    cashDeltaCorrect: 25000,
    cashDeltaWrong: 0,
    satisfactionDeltaCorrect: 0.3,
    satisfactionDeltaWrong: -0.1,
  };
}

/**
 * Bab 6: Pembagian SHU proporsional berdasarkan jasa modal dan jasa usaha kepada 5 anggota.
 */
export function generateBab6ShuChallenge(
  grade: GradeLevel,
  playerName: string
): ChallengeData {
  const pName = playerName || 'Pengurus';

  // Clean proportions so modalShu & usahaShu divide cleanly into whole Rupiah!
  const presets: Record<
    GradeLevel,
    {
      totalShu: number;
      modalSharePct: number;
      usahaSharePct: number;
      members: ShuMemberRow[];
      targetIdx: number;
    }
  > = {
    7: {
      totalShu: 200000,
      modalSharePct: 40, // 80.000
      usahaSharePct: 60, // 120.000
      members: [
        { name: pName, simpanan: 100000, belanja: 60000 }, // 25% modal, 20% usaha -> 20k + 24k = 44k
        { name: 'Sari', simpanan: 80000, belanja: 90000 }, // 20% modal, 30% usaha -> 16k + 36k = 52k
        { name: 'Dimas', simpanan: 100000, belanja: 60000 },
        { name: 'Riko', simpanan: 60000, belanja: 45000 },
        { name: 'Nabila', simpanan: 60000, belanja: 45000 },
      ], // Total simpanan = 400.000, Total belanja = 300.000
      targetIdx: 1, // Sari: 52.000
    },
    8: {
      totalShu: 300000,
      modalSharePct: 40, // 120.000
      usahaSharePct: 60, // 180.000
      members: [
        { name: pName, simpanan: 120000, belanja: 150000 },
        { name: 'Sari', simpanan: 100000, belanja: 100000 },
        { name: 'Dimas', simpanan: 150000, belanja: 100000 }, // 30% modal (36k) + 20% usaha (36k) = 72k
        { name: 'Riko', simpanan: 80000, belanja: 100000 },
        { name: 'Nabila', simpanan: 50000, belanja: 50000 },
      ], // Total simpanan = 500.000, Total belanja = 500.000
      targetIdx: 2, // Dimas: 72.000
    },
    9: {
      totalShu: 500000,
      modalSharePct: 30, // 150.000
      usahaSharePct: 70, // 350.000
      members: [
        { name: pName, simpanan: 150000, belanja: 200000 }, // 25% modal (37.500) + 20% usaha (70.000) = 107.500
        { name: 'Sari', simpanan: 120000, belanja: 250000 },
        { name: 'Dimas', simpanan: 180000, belanja: 200000 }, // 30% modal (45.000) + 20% usaha (70.000) = 115.000
        { name: 'Riko', simpanan: 90000, belanja: 150000 },
        { name: 'Nabila', simpanan: 60000, belanja: 200000 },
      ], // Total simpanan = 600.000, Total belanja = 1.000.000
      targetIdx: 0, // Player: 107.500
    },
  };

  const preset = presets[grade];
  const totalModal = preset.members.reduce((s, m) => s + m.simpanan, 0);
  const totalUsaha = preset.members.reduce((s, m) => s + m.belanja, 0);
  const modalPool = (preset.totalShu * preset.modalSharePct) / 100;
  const usahaPool = (preset.totalShu * preset.usahaSharePct) / 100;

  const target = preset.members[preset.targetIdx];
  const jasaModalMember = Math.round((target.simpanan / totalModal) * modalPool);
  const jasaUsahaMember = Math.round((target.belanja / totalUsaha) * usahaPool);
  const totalMemberShu = jasaModalMember + jasaUsahaMember;

  return {
    id: 'challenge_b6_shu',
    category: 'Proporsi',
    stationKind: 'shu',
    stationTitle: 'Meja Kasir · Pembagian SHU Proporsional (5 Anggota)',
    chapterLabel: 'Bab 6 · Hari Pembagian SHU',
    shuTable: {
      totalShu: preset.totalShu,
      modalSharePct: preset.modalSharePct,
      usahaSharePct: preset.usahaSharePct,
      totalModal,
      totalUsaha,
      targetMember: target.name,
      members: preset.members,
    },
    prompt: `Total SHU yang dibagikan kepada 5 anggota adalah ${formatRupiah(preset.totalShu)}, terdiri dari ${preset.modalSharePct}% Jasa Modal (${formatRupiah(modalPool)}) dan ${preset.usahaSharePct}% Jasa Usaha (${formatRupiah(usahaPool)}). Hitung total SHU yang diterima oleh ${target.name}!`,
    contextData: [
      { label: `Simpanan ${target.name}`, value: `${formatRupiah(target.simpanan)} / ${formatRupiah(totalModal)}` },
      { label: `Belanja ${target.name}`, value: `${formatRupiah(target.belanja)} / ${formatRupiah(totalUsaha)}` },
      { label: 'Dana Modal / Usaha', value: `${formatRupiah(modalPool)} / ${formatRupiah(usahaPool)}` },
    ],
    inputType: 'currency',
    inputLabel: `Total SHU Diterima ${target.name} (Rp)`,
    inputPlaceholder: 'Contoh: 52.000',
    expectedAnswer: totalMemberShu,
    hints: {
      konsep:
        'SHU Anggota = Jasa Modal Anggota + Jasa Usaha Anggota. Jasa Modal = (Simpanan Anggota ÷ Total Simpanan) × Dana Jasa Modal. Jasa Usaha = (Belanja Anggota ÷ Total Belanja) × Dana Jasa Usaha.',
      langkah: `1) Jasa Modal ${target.name} = (${formatRibuan(target.simpanan)} ÷ ${formatRibuan(totalModal)}) × ${formatRupiah(modalPool)}. 2) Jasa Usaha = (${formatRibuan(target.belanja)} ÷ ${formatRibuan(totalUsaha)}) × ${formatRupiah(usahaPool)}. 3) Jumlahkan keduanya!`,
      pembahasan: `Jasa Modal = ${formatRupiah(jasaModalMember)} dan Jasa Usaha = ${formatRupiah(jasaUsahaMember)}. Total SHU ${target.name} = ${formatRupiah(jasaModalMember)} + ${formatRupiah(jasaUsahaMember)} = ${formatRupiah(totalMemberShu)}.`,
    },
    explanationCorrect: `Sempurna! ${target.name} menerima ${formatRupiah(jasaModalMember)} (Jasa Modal) + ${formatRupiah(jasaUsahaMember)} (Jasa Usaha) = ${formatRupiah(totalMemberShu)} secara adil dan proporsional!`,
    cashDeltaCorrect: 100000,
    cashDeltaWrong: 0,
    satisfactionDeltaCorrect: 0.4,
    satisfactionDeltaWrong: -0.1,
  };
}

/**
 * Bab 2 / Papan Harga: harga pokok penjualan (HPP) ke harga jual.
 *
 * The co-op buys by the pack and sells by the piece, and the board price has
 * to cover the cost plus a margin, rounded to a coin pupils actually carry.
 * This is the arithmetic a real pengurus does before writing the board.
 */
export function generateHppMarginChallenge(grade: GradeLevel): ChallengeData {
  const items =
    grade === 7
      ? [
          { name: 'buku tulis', packName: 'lusin', packSize: 12, packCost: 24000, margin: 25 },
          { name: 'pulpen', packName: 'pak', packSize: 10, packCost: 15000, margin: 20 },
        ]
      : grade === 8
      ? [
          { name: 'pensil 2B', packName: 'lusin', packSize: 12, packCost: 21000, margin: 30 },
          { name: 'penghapus', packName: 'kodi', packSize: 20, packCost: 24000, margin: 25 },
        ]
      : [
          { name: 'buku gambar', packName: 'lusin', packSize: 12, packCost: 42000, margin: 35 },
          { name: 'spidol', packName: 'pak', packSize: 10, packCost: 38000, margin: 30 },
        ];
  const it = pickRandom(items);
  const hpp = it.packCost / it.packSize;
  const withMargin = hpp * (1 + it.margin / 100);
  // Pupils pay in 500s, so the board price is rounded up to the next 500.
  const price = Math.ceil(withMargin / 500) * 500;

  return {
    id: 'challenge_b2_hpp',
    category: 'Persentase',
    stationKind: 'papan_harga',
    stationTitle: 'Papan Harga Koperasi · Menentukan Harga Jual',
    chapterLabel: 'Bab 2 · Harga yang Masuk Akal',
    prompt: `Koperasi membeli ${it.name} seharga ${formatRupiah(it.packCost)} per ${it.packName} (isi ${it.packSize}). Bu Rahma meminta keuntungan ${it.margin}% dari harga pokok, lalu harga jual DIBULATKAN KE ATAS ke kelipatan Rp500 supaya mudah dikembalikan. Berapa harga jual satu ${it.name}?`,
    contextData: [
      { label: `Harga 1 ${it.packName}`, value: formatRupiah(it.packCost) },
      { label: `Isi 1 ${it.packName}`, value: `${it.packSize} buah` },
      { label: 'Keuntungan diminta', value: `${it.margin}%` },
      { label: 'Pembulatan', value: 'ke atas, kelipatan Rp500' },
    ],
    inputType: 'currency',
    inputLabel: 'Harga Jual per Buah (Rp)',
    inputPlaceholder: 'Contoh: 2.500',
    expectedAnswer: price,
    hints: {
      konsep:
        'Harga pokok per buah = Harga Paket ÷ Isi. Lalu tambahkan keuntungan dalam persen, baru bulatkan ke atas.',
      langkah: `1) HPP = ${formatRupiah(it.packCost)} ÷ ${it.packSize}. 2) Tambah ${it.margin}%: HPP × ${(1 + it.margin / 100).toFixed(2)}. 3) Bulatkan ke atas ke kelipatan 500.`,
      pembahasan: `HPP = ${formatRupiah(it.packCost)} ÷ ${it.packSize} = ${formatRupiah(hpp)}. Dengan untung ${it.margin}% menjadi ${formatRupiah(Math.round(withMargin))}. Dibulatkan ke atas ke kelipatan Rp500 = ${formatRupiah(price)}.`,
    },
    explanationCorrect: `Tepat! Harga pokoknya ${formatRupiah(hpp)}, dan dengan untung ${it.margin}% harga jualnya menjadi ${formatRupiah(price)} per buah.`,
    cashDeltaCorrect: 0,
    cashDeltaWrong: 0,
    satisfactionDeltaCorrect: 0.2,
    satisfactionDeltaWrong: -0.1,
  };
}

/**
 * Bab 3 / Rak Snack: barang mendekati kedaluwarsa.
 *
 * Every school co-op loses money to snacks nobody bought in time. Clearing
 * them at a discount beats throwing them away, and working out which is
 * which is a percentage problem with a real answer.
 */
export function generateKedaluwarsaChallenge(grade: GradeLevel): ChallengeData {
  const cases =
    grade === 7
      ? [{ item: 'roti cokelat', qty: 8, normal: 3000, disc: 25 }]
      : grade === 8
      ? [{ item: 'susu kotak', qty: 12, normal: 4500, disc: 30 }]
      : [{ item: 'roti isi keju', qty: 15, normal: 5500, disc: 40 }];
  const c = pickRandom(cases);
  const discounted = c.normal * (1 - c.disc / 100);
  const total = Math.round(discounted * c.qty);

  return {
    id: 'challenge_b3_kedaluwarsa',
    category: 'Persentase',
    stationKind: 'event',
    stationTitle: 'Rak Snack · Barang Mendekati Kedaluwarsa',
    chapterLabel: 'Bab 3 · Jangan Sampai Terbuang',
    prompt: `Ada ${c.qty} ${c.item} yang kedaluwarsa lusa. Harga normalnya ${formatRupiah(c.normal)}. Daripada terbuang, Bu Rahma menyuruh menjualnya dengan diskon ${c.disc}%. Kalau semuanya laku, berapa uang yang masuk ke kas?`,
    contextData: [
      { label: 'Jumlah barang', value: `${c.qty} buah` },
      { label: 'Harga normal', value: formatRupiah(c.normal) },
      { label: 'Diskon', value: `${c.disc}%` },
    ],
    inputType: 'currency',
    inputLabel: 'Total Uang Masuk (Rp)',
    inputPlaceholder: 'Contoh: 18.000',
    expectedAnswer: total,
    hints: {
      konsep:
        'Diskon memotong harga. Harga setelah diskon = Harga Normal × (100% − diskon). Baru dikalikan jumlah barang.',
      langkah: `1) Harga diskon = ${formatRupiah(c.normal)} × ${(1 - c.disc / 100).toFixed(2)}. 2) Total = harga diskon × ${c.qty}.`,
      pembahasan: `Diskon ${c.disc}% dari ${formatRupiah(c.normal)} menyisakan ${formatRupiah(discounted)} per buah. Total ${c.qty} × ${formatRupiah(discounted)} = ${formatRupiah(total)}.`,
    },
    explanationCorrect: `Betul! Dijual ${formatRupiah(discounted)} per buah, ${c.qty} buah masuk ${formatRupiah(total)} ke kas — jauh lebih baik daripada terbuang.`,
    cashDeltaCorrect: total,
    cashDeltaWrong: -2000,
    satisfactionDeltaCorrect: 0.25,
    satisfactionDeltaWrong: -0.15,
  };
}

/**
 * Bab 4 / Stok Opname: catatan buku versus hitungan fisik.
 *
 * A real co-op counts the shelves against the book every so often, and the
 * gap is the thing worth teaching: how big it is, and how big it is as a
 * share of what the book claimed.
 */
export function generateStokOpnameChallenge(grade: GradeLevel): ChallengeData {
  const cases =
    grade === 7
      ? [{ item: 'buku tulis', book: 40, real: 36 }]
      : grade === 8
      ? [{ item: 'pulpen', book: 80, real: 74 }]
      : [{ item: 'penghapus', book: 120, real: 108 }];
  const c = pickRandom(cases);
  const gap = c.book - c.real;
  const pct = (gap / c.book) * 100;

  return {
    id: 'challenge_b4_opname',
    category: 'Persentase',
    stationKind: 'audit',
    stationTitle: 'Stok Opname · Catatan vs Hitungan Fisik',
    chapterLabel: 'Bab 4 · Menghitung Ulang Rak',
    prompt: `Stok opname bulanan. Buku stok mencatat ${c.book} ${c.item}, tetapi setelah dihitung satu per satu di rak hanya ada ${c.real}. Berapa PERSEN selisihnya terhadap catatan buku?`,
    contextData: [
      { label: 'Catatan buku stok', value: `${c.book} buah` },
      { label: 'Hitungan fisik di rak', value: `${c.real} buah` },
      { label: 'Selisih', value: 'cari sendiri' },
    ],
    inputType: 'percent',
    inputLabel: 'Selisih terhadap Catatan (%)',
    inputPlaceholder: 'Contoh: 10',
    expectedAnswer: pct,
    unitSuffix: '%',
    hints: {
      konsep:
        'Selisih = Catatan − Fisik. Persentasenya dihitung TERHADAP CATATAN, bukan terhadap hitungan fisik.',
      langkah: `1) Selisih = ${c.book} − ${c.real}. 2) Persen = (Selisih ÷ ${c.book}) × 100.`,
      pembahasan: `Selisih = ${c.book} − ${c.real} = ${gap} buah. Persentase = (${gap} ÷ ${c.book}) × 100 = ${pct.toFixed(1)}%.`,
    },
    explanationCorrect: `Tepat, selisihnya ${gap} buah atau ${pct.toFixed(1)}% dari catatan. Selisih sebesar ini harus dicatat dan dicari sebabnya, bukan didiamkan.`,
    cashDeltaCorrect: 15000,
    cashDeltaWrong: 0,
    satisfactionDeltaCorrect: 0.25,
    satisfactionDeltaWrong: -0.1,
  };
}

/**
 * Bab 5 / Barang Titipan: konsinyasi dari siswa.
 *
 * Pupils bring home-made snacks for the co-op to sell and take a cut. The
 * payout is the arithmetic, and the fairness of the cut is the lesson.
 */
export function generateTitipanChallenge(grade: GradeLevel): ChallengeData {
  const cases =
    grade === 7
      ? [{ item: 'kue bolu', qty: 20, price: 2500, fee: 20 }]
      : grade === 8
      ? [{ item: 'keripik singkong', qty: 25, price: 4000, fee: 25 }]
      : [{ item: 'risoles', qty: 32, price: 3500, fee: 30 }];
  const c = pickRandom(cases);
  const gross = c.qty * c.price;
  const share = Math.round((gross * c.fee) / 100);
  const payout = gross - share;

  return {
    id: 'challenge_b5_titipan',
    category: 'Proporsi',
    stationKind: 'event',
    stationTitle: 'Barang Titipan Siswa · Bagi Hasil',
    chapterLabel: 'Bab 5 · Titipan Teman',
    prompt: `Seorang siswa menitipkan ${c.qty} ${c.item} untuk dijual di koperasi, harga ${formatRupiah(c.price)} per buah. Kesepakatannya koperasi mengambil ${c.fee}% dari hasil penjualan sebagai jasa. Kalau semuanya laku, berapa uang yang harus DISERAHKAN kepada siswa itu?`,
    contextData: [
      { label: 'Jumlah titipan', value: `${c.qty} buah` },
      { label: 'Harga jual', value: `${formatRupiah(c.price)} / buah` },
      { label: 'Bagian koperasi', value: `${c.fee}%` },
    ],
    inputType: 'currency',
    inputLabel: 'Uang untuk Pemilik Titipan (Rp)',
    inputPlaceholder: 'Contoh: 40.000',
    expectedAnswer: payout,
    hints: {
      konsep:
        'Hitung dulu seluruh hasil penjualan. Koperasi mengambil sebagian sebagai jasa; sisanya hak pemilik titipan.',
      langkah: `1) Hasil penjualan = ${c.qty} × ${formatRupiah(c.price)}. 2) Bagian koperasi = ${c.fee}% dari hasil itu. 3) Hak siswa = hasil − bagian koperasi.`,
      pembahasan: `Hasil penjualan = ${c.qty} × ${formatRupiah(c.price)} = ${formatRupiah(gross)}. Bagian koperasi ${c.fee}% = ${formatRupiah(share)}. Yang diserahkan ke siswa = ${formatRupiah(gross)} − ${formatRupiah(share)} = ${formatRupiah(payout)}.`,
    },
    explanationCorrect: `Betul. Dari ${formatRupiah(gross)} hasil penjualan, koperasi menerima jasa ${formatRupiah(share)} dan siswa menerima ${formatRupiah(payout)}. Catat di buku titipan supaya tidak ada salah paham.`,
    cashDeltaCorrect: share,
    cashDeltaWrong: -2500,
    satisfactionDeltaCorrect: 0.3,
    satisfactionDeltaWrong: -0.15,
  };
}

/**
 * Bab 6 / Simpanan Anggota: simpanan pokok dan simpanan wajib.
 *
 * The savings members pay in are what a co-operative actually runs on, and
 * the game talked about SHU without ever showing where the modal came from.
 */
export function generateSimpananChallenge(grade: GradeLevel): ChallengeData {
  const cases =
    grade === 7
      ? [{ members: 20, pokok: 10000, wajib: 2000, months: 6 }]
      : grade === 8
      ? [{ members: 35, pokok: 15000, wajib: 2500, months: 8 }]
      : [{ members: 48, pokok: 20000, wajib: 3000, months: 10 }];
  const c = pickRandom(cases);
  const totalPokok = c.members * c.pokok;
  const totalWajib = c.members * c.wajib * c.months;
  const total = totalPokok + totalWajib;

  return {
    id: 'challenge_b6_simpanan',
    category: 'Bilangan',
    stationKind: 'shu',
    stationTitle: 'Buku Simpanan Anggota · Modal Koperasi',
    chapterLabel: 'Bab 6 · Dari Mana Modalnya',
    prompt: `Koperasi punya ${c.members} anggota. Setiap anggota membayar simpanan pokok ${formatRupiah(c.pokok)} SATU KALI saat mendaftar, ditambah simpanan wajib ${formatRupiah(c.wajib)} SETIAP BULAN. Setelah ${c.months} bulan berjalan, berapa total simpanan yang terkumpul?`,
    contextData: [
      { label: 'Jumlah anggota', value: `${c.members} siswa` },
      { label: 'Simpanan pokok', value: `${formatRupiah(c.pokok)} (sekali)` },
      { label: 'Simpanan wajib', value: `${formatRupiah(c.wajib)} / bulan` },
      { label: 'Sudah berjalan', value: `${c.months} bulan` },
    ],
    inputType: 'currency',
    inputLabel: 'Total Simpanan Terkumpul (Rp)',
    inputPlaceholder: 'Contoh: 440.000',
    expectedAnswer: total,
    hints: {
      konsep:
        'Simpanan pokok dibayar sekali saja, simpanan wajib dibayar berulang tiap bulan. Hitung keduanya terpisah lalu jumlahkan.',
      langkah: `1) Pokok = ${c.members} × ${formatRupiah(c.pokok)}. 2) Wajib = ${c.members} × ${formatRupiah(c.wajib)} × ${c.months} bulan. 3) Jumlahkan keduanya.`,
      pembahasan: `Simpanan pokok = ${c.members} × ${formatRupiah(c.pokok)} = ${formatRupiah(totalPokok)}. Simpanan wajib = ${c.members} × ${formatRupiah(c.wajib)} × ${c.months} = ${formatRupiah(totalWajib)}. Total = ${formatRupiah(total)}.`,
    },
    explanationCorrect: `Tepat! Modal koperasi terkumpul ${formatRupiah(total)} — ${formatRupiah(totalPokok)} dari simpanan pokok dan ${formatRupiah(totalWajib)} dari simpanan wajib. Inilah uang yang dipakai belanja stok selama ini.`,
    cashDeltaCorrect: 20000,
    cashDeltaWrong: 0,
    satisfactionDeltaCorrect: 0.3,
    satisfactionDeltaWrong: -0.1,
  };
}
