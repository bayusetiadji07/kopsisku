import { ChallengeData, ChallengeStep, GradeLevel, HabitId, NumeracyCategory } from '../types/game';
import { jam } from './dayCycle';
import { pick, shuffled, stepped } from './shopChallenges';
import { formatRibuan, formatRupiah as rp } from './storage';

/**
 * The daily habits, each met as a piece of co-op work: a text to read, then
 * figures to work out from it. The reading step always comes first, because
 * the arithmetic only makes sense to someone who has understood the text.
 */

type Text = NonNullable<ChallengeData['passage']>;

export const base = (
  o: {
    id: string;
    category: NumeracyCategory;
    title: string;
    label: string;
    prompt: string;
    passage: Text;
    habit?: HabitId;
    minutes: number;
    cash?: number;
  } & Pick<ChallengeData, 'table' | 'chart'>
) => ({
  id: o.id,
  category: o.category,
  stationKind: 'kebiasaan' as const,
  stationTitle: o.title,
  chapterLabel: o.label,
  prompt: o.prompt,
  passage: o.passage,
  contextData: [],
  table: o.table,
  chart: o.chart,
  habit: o.habit,
  minutes: o.minutes,
  cashDeltaCorrect: o.cash ?? 0,
  cashDeltaWrong: 0,
  satisfactionDeltaCorrect: 0.05,
  satisfactionDeltaWrong: 0,
});

/** A question answered from the text; the first option given is the right one. */
export function baca(
  prompt: string,
  options: [string, string, string],
  why: string,
  title = 'Pahami bacaan'
): ChallengeStep {
  const [right] = options;
  return {
    title,
    prompt,
    skill: 'literasi',
    inputType: 'choice',
    inputLabel: 'Pilih jawaban',
    expectedAnswer: 0,
    expectedChoiceId: right,
    choices: shuffled(options).map((label) => ({ id: label, label })),
    hints: {
      konsep: 'Jawabannya ada di dalam teks. Baca lagi pelan-pelan, jangan menebak dari pengalaman sendiri.',
      langkah: 'Cari kalimat yang membahas hal yang ditanyakan, lalu cocokkan setiap pilihan dengan kalimat itu.',
      pembahasan: `${why} Jadi, jawabannya: ${right}.`,
    },
    // read later on the worksheet, away from its question
    explanation: why,
  };
}

/* ---------- 1. Bangun pagi ---------- */

export function generateJadwalPagi(grade: GradeLevel): ChallengeData {
  const rapi = pick([20, 25, 30]);
  const jalan = pick([10, 20, 25]);
  const tidur = pick([1245, 1260, 1275, 1290]);
  const lama = 1440 - tidur + 285;
  const berangkat = 405 - rapi - jalan;
  const luang = berangkat - 285;
  const [atas, bawah] = grade === 9 ? [3, 5] : [2, 5];
  const steps: ChallengeStep[] = [
    pick([
      baca(
        'Mengapa kamu yang harus membawa kunci lemari kas?',
        ['Dimas baru datang setelah apel', 'Dimas menghilangkan kuncinya', 'Sari sedang sakit'],
        'Sari menulis bahwa Dimas, yang biasanya membawa kunci, baru datang setelah apel.'
      ),
      baca(
        'Kapan rak koperasi harus sudah rapi?',
        ['15 menit sebelum bel masuk', 'Tepat saat bel masuk', 'Setelah apel selesai'],
        'Pesan itu meminta rak sudah rapi 15 menit sebelum bel masuk pukul 07.00.'
      ),
    ]),
    {
      title: 'Lama tidur',
      prompt: `Semalam kamu tidur pukul ${jam(tidur)} dan bangun pukul 04.45. Berapa menit kamu tidur?`,
      inputType: 'number',
      inputLabel: 'Lama tidur',
      inputPlaceholder: 'Contoh: 400',
      unitSuffix: 'menit',
      expectedAnswer: lama,
      hints: {
        konsep: 'Waktu yang melewati tengah malam dihitung dua bagian: sampai pukul 24.00, lalu dari pukul 00.00.',
        langkah: `Dari pukul ${jam(tidur)} ke 24.00 ada ${1440 - tidur} menit. Tambahkan 4 jam 45 menit setelahnya. Ingat, 1 jam = 60 menit.`,
        pembahasan: `${1440 - tidur} + (4 × 60 + 45) = ${1440 - tidur} + 285 = ${lama} menit.`,
      },
      explanation: `Lama tidur ${lama} menit.`,
    },
    {
      title: 'Jam berangkat',
      prompt: 'Paling lambat pukul berapa kamu harus berangkat dari rumah?',
      inputType: 'choice',
      inputLabel: 'Pilih jam berangkat',
      expectedAnswer: 0,
      expectedChoiceId: jam(berangkat),
      choices: shuffled([berangkat, berangkat + 15, berangkat + jalan]).map((m) => ({ id: jam(m), label: jam(m) })),
      hints: {
        konsep: 'Hitung mundur dari batas waktunya: kapan rak harus rapi, kapan mulai merapikan, lalu kapan berangkat.',
        langkah: `Rak harus rapi pukul 06.45. Mundur ${rapi} menit untuk merapikan, lalu mundur lagi ${jalan} menit untuk perjalanan.`,
        pembahasan: `06.45 − ${rapi} menit = ${jam(405 - rapi)}. Lalu ${jam(405 - rapi)} − ${jalan} menit = ${jam(berangkat)}.`,
      },
      explanation: `Berangkat paling lambat pukul ${jam(berangkat)}.`,
    },
    {
      title: 'Waktu bersiap',
      prompt: 'Dari pukul 04.45 sampai jam berangkat itu, berapa menit waktumu untuk beribadah, mandi, dan sarapan?',
      inputType: 'number',
      inputLabel: 'Waktu bersiap',
      inputPlaceholder: 'Contoh: 50',
      unitSuffix: 'menit',
      expectedAnswer: luang,
      hints: {
        konsep: 'Lama waktu = jam selesai dikurangi jam mulai.',
        langkah: `Dari 04.45 ke 05.45 ada 60 menit. Lalu lanjutkan sampai pukul ${jam(berangkat)}.`,
        pembahasan: `Dari 04.45 sampai ${jam(berangkat)} ada ${luang} menit.`,
      },
      explanation: `Waktu bersiap ${luang} menit.`,
    },
  ];
  if (grade >= 8) {
    const bagian = (luang * atas) / bawah;
    steps.push({
      title: 'Bagi waktu',
      prompt: `Kamu memakai ${atas}/${bawah} dari waktu itu untuk mandi dan sarapan. Berapa menit?`,
      inputType: 'number',
      inputLabel: 'Mandi dan sarapan',
      inputPlaceholder: 'Contoh: 30',
      unitSuffix: 'menit',
      expectedAnswer: bagian,
      hints: {
        konsep: 'Pecahan dari suatu jumlah: bagi dengan penyebut, lalu kali dengan pembilang.',
        langkah: `Bagi ${luang} dengan ${bawah}, lalu kalikan dengan ${atas}.`,
        pembahasan: `${luang} ÷ ${bawah} × ${atas} = ${bagian} menit.`,
      },
      explanation: `Mandi dan sarapan ${bagian} menit.`,
    });
  }
  return stepped(
    base({
      id: 'habit_jadwal_pagi',
      category: 'Konversi Satuan',
      title: 'Jadwal Pagi Petugas Piket',
      label: 'Bangun Pagi',
      habit: 'bangun_pagi',
      minutes: 10,
      prompt: 'Weker berbunyi pukul 04.45. Ada pesan dari Sari di grup pengurus. Baca, lalu susun jadwal pagimu.',
      passage: {
        title: 'Pesan di Grup Pengurus Kopsis',
        byline: 'Sari · tadi malam',
        paragraphs: [
          'Teman-teman, besok giliran kita piket buka koperasi. Rak harus sudah rapi 15 menit sebelum bel masuk pukul 07.00.',
          `Merapikan rak biasanya perlu ${rapi} menit. Rumahmu ke sekolah ${jalan} menit jalan kaki, jadi hitung baik-baik, ya.`,
          'Biasanya Dimas yang membawa kunci lemari kas. Karena besok ia baru datang setelah apel, tolong kamu yang bawa kuncinya.',
        ],
      },
    }),
    steps
  );
}

/* ---------- 2. Beribadah: amanah memegang uang orang ---------- */

export function generateAmanah(grade: GradeLevel): ChallengeData {
  const belanja = pick([32000, 34000, 37000, 41000, 43000]);
  const kembali = 50000 - belanja;
  const lebih = pick([2000, 5000, 10000]);
  const laba = pick([80000, 120000, 160000, 200000]);
  const pct = grade === 7 ? 10 : pick([5, 15]);
  const sosial = (laba * pct) / 100;
  const steps: ChallengeStep[] = [
    pick([
      baca(
        'Mengapa Dina kembali ke pasar?',
        ['Ia ingin jujur walau tidak ada yang tahu', 'Ia takut dimarahi Bu Rahma', 'Ada barang yang lupa dibeli'],
        'Temannya berkata tidak ada yang tahu, tetapi Dina teringat doanya dan tetap mengembalikan uang yang bukan haknya.'
      ),
      baca(
        'Kata “amanah” dalam cerita itu paling dekat artinya dengan…',
        ['dapat dipercaya menjaga titipan', 'pandai menawar harga', 'berani bepergian sendiri'],
        'Uang itu titipan anggota koperasi, dan Dina menjaganya dengan jujur.'
      ),
    ]),
    {
      title: 'Kembalian yang benar',
      prompt: 'Berapa kembalian yang seharusnya diterima Dina?',
      inputType: 'currency',
      inputLabel: 'Kembalian seharusnya',
      inputPlaceholder: 'Contoh: 12.500',
      expectedAnswer: kembali,
      hints: {
        konsep: 'Kembalian = uang yang dibayarkan − harga belanja.',
        langkah: `Kurangkan ${rp(belanja)} dari Rp50.000.`,
        pembahasan: `Rp50.000 − ${rp(belanja)} = ${rp(kembali)}.`,
      },
      explanation: `Kembalian seharusnya ${rp(kembali)}.`,
    },
    {
      title: 'Uang yang dikembalikan',
      prompt: 'Berapa rupiah yang harus Dina kembalikan kepada Bang Jali?',
      inputType: 'currency',
      inputLabel: 'Kelebihan kembalian',
      inputPlaceholder: 'Contoh: 1.500',
      expectedAnswer: lebih,
      hints: {
        konsep: 'Kelebihan = uang yang diterima − uang yang seharusnya diterima.',
        langkah: `Dina menerima ${rp(kembali + lebih)}. Kurangi dengan kembalian yang benar.`,
        pembahasan: `${rp(kembali + lebih)} − ${rp(kembali)} = ${rp(lebih)}.`,
      },
      explanation: `Dina mengembalikan ${rp(lebih)}.`,
    },
    {
      title: 'Dana sosial',
      prompt: `Laba koperasi minggu ini ${rp(laba)}. Pengurus sepakat menyisihkan ${pct}% untuk dana sosial. Berapa rupiah?`,
      inputType: 'currency',
      inputLabel: 'Dana sosial',
      inputPlaceholder: 'Contoh: 7.500',
      expectedAnswer: sosial,
      hints: {
        konsep: 'Persen berarti per seratus.',
        langkah: `Hitung ${pct}/100 dari ${rp(laba)}. Cari 10% dulu bila lebih mudah.`,
        pembahasan: `${pct}/100 × ${rp(laba)} = ${rp(sosial)}.`,
      },
      explanation: `Dana sosial ${rp(sosial)}.`,
    },
  ];
  if (grade === 9) {
    const yatim = (sosial * 3) / 5;
    steps.push({
      title: 'Bagi dua tujuan',
      prompt: 'Dana sosial itu dibagi 3 : 2 untuk teman yang kesulitan dan untuk kotak obat UKS. Berapa bagian untuk teman yang kesulitan?',
      inputType: 'currency',
      inputLabel: 'Bagian teman',
      inputPlaceholder: 'Contoh: 4.500',
      expectedAnswer: yatim,
      hints: {
        konsep: 'Perbandingan 3 : 2 berarti semuanya ada 5 bagian.',
        langkah: `Bagi dana sosial menjadi 5 bagian, lalu ambil 3 bagian.`,
        pembahasan: `3/5 × ${rp(sosial)} = ${rp(yatim)}.`,
      },
      explanation: `Untuk teman yang kesulitan ${rp(yatim)}.`,
    });
  }
  return stepped(
    base({
      id: 'habit_amanah',
      category: 'Persentase',
      title: 'Belajar Amanah Memegang Uang',
      label: 'Beribadah',
      minutes: 10,
      prompt: 'Setelah beribadah, kamu membaca cerita pendek tentang menjaga kepercayaan.',
      passage: {
        title: 'Kembalian yang Berlebih',
        byline: 'Cerita pendek',
        paragraphs: [
          `Dina membeli sayur untuk kantin memakai uang koperasi. Belanjaannya ${rp(belanja)} dan ia membayar dengan selembar Rp50.000. Bang Jali yang sedang sibuk memberinya kembalian ${rp(kembali + lebih)}.`,
          'Di jalan, Dina menghitung lagi. Uangnya kelebihan. “Sudahlah, tidak ada yang tahu,” bisik temannya.',
          'Dina teringat doanya tadi pagi: semoga bisa menjadi orang yang amanah. Uang koperasi adalah titipan banyak orang. Ia pun berbalik arah menuju pasar.',
        ],
      },
    }),
    steps
  );
}

/* ---------- 3. Berolahraga ---------- */

export function generateLombaLari(grade: GradeLevel): ChallengeData {
  const putaran = pick([200, 250]);
  const kali = pick([4, 6, 8]);
  const pelari = pick([24, 32, 40]);
  const jarak = putaran * kali;
  const gelas = (pelari * kali) / 2;
  const liter = gelas / 4;
  const dus = Math.ceil(gelas / 48);
  const waktu = pick([4, 5, 8, 10].filter((t) => jarak % t === 0));
  const steps: ChallengeStep[] = [
    pick([
      baca(
        'Apa tugas koperasi sekolah dalam lomba ini?',
        ['Menyediakan air minum pelari', 'Mencatat waktu setiap pelari', 'Menyiapkan hadiah juara'],
        'Paragraf kedua menyebut koperasi bertugas menyediakan air minum.'
      ),
      baca(
        'Apa yang wajib dilakukan peserta sebelum berlari?',
        ['Pemanasan selama 10 menit', 'Minum dua gelas air', 'Berlari satu putaran percobaan'],
        'Pengumuman itu mewajibkan pemanasan 10 menit agar otot tidak cedera.'
      ),
    ]),
    {
      title: 'Jarak lari',
      prompt: 'Berapa meter jarak yang ditempuh setiap pelari?',
      inputType: 'number',
      inputLabel: 'Jarak',
      inputPlaceholder: 'Contoh: 900',
      unitSuffix: 'meter',
      expectedAnswer: jarak,
      hints: {
        konsep: 'Jarak seluruhnya = panjang satu putaran × banyak putaran.',
        langkah: `Kalikan ${putaran} meter dengan ${kali} putaran.`,
        pembahasan: `${putaran} × ${kali} = ${formatRibuan(jarak)} meter.`,
      },
      explanation: `Setiap pelari menempuh ${formatRibuan(jarak)} meter.`,
    },
    {
      title: 'Gelas air',
      prompt: 'Berapa gelas air yang harus disiapkan koperasi untuk semua pelari?',
      inputType: 'number',
      inputLabel: 'Banyak gelas',
      inputPlaceholder: 'Contoh: 70',
      unitSuffix: 'gelas',
      expectedAnswer: gelas,
      hints: {
        konsep: 'Cari dulu jatah satu pelari, baru kalikan dengan banyak pelari.',
        langkah: `Satu gelas setiap 2 putaran, dan ada ${kali} putaran. Setelah itu kalikan dengan ${pelari} pelari.`,
        pembahasan: `Satu pelari: ${kali} ÷ 2 = ${kali / 2} gelas. Semua: ${kali / 2} × ${pelari} = ${gelas} gelas.`,
      },
      explanation: `Air yang disiapkan ${gelas} gelas.`,
    },
    {
      title: 'Ubah ke liter',
      prompt: 'Satu gelas berisi 250 mililiter. Berapa liter air semuanya?',
      inputType: 'number',
      inputLabel: 'Volume air',
      inputPlaceholder: 'Contoh: 15',
      unitSuffix: 'liter',
      expectedAnswer: liter,
      hints: {
        konsep: '1 liter = 1.000 mililiter, jadi 4 gelas berisi 250 mililiter sama dengan 1 liter.',
        langkah: `Bagi ${gelas} gelas dengan 4.`,
        pembahasan: `${gelas} × 250 ml = ${formatRibuan(gelas * 250)} ml = ${liter} liter.`,
      },
      explanation: `Volume airnya ${liter} liter.`,
    },
  ];
  if (grade >= 8) {
    steps.push({
      title: 'Pesan per dus',
      prompt: 'Air gelas dijual per dus isi 48. Paling sedikit berapa dus yang harus dibeli koperasi?',
      inputType: 'number',
      inputLabel: 'Banyak dus',
      inputPlaceholder: 'Contoh: 5',
      unitSuffix: 'dus',
      expectedAnswer: dus,
      hints: {
        konsep: 'Dus tidak bisa dibeli setengah. Kalau hasil baginya bersisa, bulatkan ke atas.',
        langkah: `Bagi ${gelas} dengan 48, lalu periksa apakah masih ada pelari yang belum kebagian.`,
        pembahasan: `${gelas} ÷ 48 dibulatkan ke atas menjadi ${dus} dus (isi ${dus * 48} gelas).`,
      },
      explanation: `Koperasi membeli ${dus} dus.`,
    });
  }
  if (grade === 9) {
    steps.push({
      title: 'Kecepatan',
      prompt: `Pelari tercepat selesai dalam ${waktu} menit. Berapa meter yang ia tempuh setiap menit?`,
      inputType: 'number',
      inputLabel: 'Kecepatan rata-rata',
      inputPlaceholder: 'Contoh: 180',
      unitSuffix: 'm/menit',
      expectedAnswer: jarak / waktu,
      hints: {
        konsep: 'Kecepatan rata-rata = jarak ÷ waktu.',
        langkah: `Bagi jarak lari dengan ${waktu} menit.`,
        pembahasan: `${formatRibuan(jarak)} ÷ ${waktu} = ${formatRibuan(jarak / waktu)} meter per menit.`,
      },
      explanation: `Kecepatannya ${formatRibuan(jarak / waktu)} meter per menit.`,
    });
  }
  return stepped(
    base({
      id: 'habit_lomba_lari',
      category: 'Konversi Satuan',
      title: 'Latihan Lari dan Pos Air Minum',
      label: 'Berolahraga',
      habit: 'berolahraga',
      minutes: 40,
      prompt: 'Setelah pemanasan dan berlari bersama, Pak Joko memberimu selebaran lomba. Koperasi ikut bertugas.',
      passage: {
        title: 'Lomba Lari Warga dan Pelajar',
        byline: 'Pak Joko, guru PJOK',
        paragraphs: [
          `Lomba diadakan di lapangan warga. Satu putaran lintasan panjangnya ${putaran} meter dan setiap peserta berlari ${kali} putaran. Peserta wajib pemanasan 10 menit agar otot tidak cedera.`,
          `Koperasi sekolah bertugas menyediakan air minum untuk ${pelari} pelari. Setiap pelari mendapat satu gelas air setiap selesai 2 putaran.`,
        ],
      },
    }),
    steps
  );
}

/* ---------- 4. Makan sehat dan bergizi ---------- */

export function generateLabelGizi(grade: GradeLevel): ChallengeData {
  let teh = 10;
  let saji = 3;
  let susu = 14;
  // Per serving the tea must look better, and per bottle be worse
  do {
    teh = pick([8, 9, 10, 11, 12]);
    saji = pick([2, 3]);
    susu = pick([13, 14, 15, 16]);
  } while (teh * saji <= susu + 3);
  const total = teh * saji;
  const beda = total - susu;
  const steps: ChallengeStep[] = [
    pick([
      baca(
        'Angka gula pada label itu berlaku untuk apa?',
        ['Satu sajian', 'Satu botol penuh', 'Satu hari penuh'],
        'Ibu menjelaskan bahwa angka gula pada label adalah untuk satu sajian.'
      ),
      baca(
        'Apa pesan utama Ibu?',
        ['Periksa takaran saji sebelum membandingkan gula', 'Jangan pernah minum teh', 'Pilih minuman yang botolnya paling besar'],
        'Ibu meminta kamu membaca takaran saji lebih dulu karena angka gula dihitung per sajian.'
      ),
    ]),
    {
      title: 'Gula sebotol',
      prompt: 'Berapa gram gula dalam satu botol Teh Manis?',
      inputType: 'number',
      inputLabel: 'Gula sebotol',
      inputPlaceholder: 'Contoh: 26',
      unitSuffix: 'gram',
      expectedAnswer: total,
      hints: {
        konsep: 'Gula sebotol = gula per sajian × banyak sajian dalam botol.',
        langkah: `Kalikan ${teh} gram dengan ${saji} sajian.`,
        pembahasan: `${teh} × ${saji} = ${total} gram.`,
      },
      explanation: `Sebotol Teh Manis mengandung ${total} gram gula.`,
    },
    {
      title: 'Persen batas harian',
      prompt: 'Berapa persen dari batas gula 50 gram sehari yang habis oleh sebotol Teh Manis?',
      inputType: 'percent',
      inputLabel: 'Bagian dari batas',
      inputPlaceholder: 'Contoh: 45',
      unitSuffix: '%',
      expectedAnswer: total * 2,
      hints: {
        konsep: 'Persentase = bagian ÷ keseluruhan × 100%.',
        langkah: `Bagi ${total} dengan 50, lalu kalikan 100%.`,
        pembahasan: `${total}/50 × 100% = ${total * 2}%.`,
      },
      explanation: `Sebotol Teh Manis menghabiskan ${total * 2}% batas gula harian.`,
    },
    {
      title: 'Pilih untuk kopsis',
      prompt: 'Minuman mana yang gulanya lebih sedikit per botol, sehingga layak dipajang paling depan?',
      inputType: 'choice',
      inputLabel: 'Pilih minuman',
      expectedAnswer: 0,
      expectedChoiceId: 'susu',
      choices: shuffled([
        { id: 'susu', label: 'Susu Kedelai' },
        { id: 'teh', label: 'Teh Manis' },
      ]),
      hints: {
        konsep: 'Bandingkan gula untuk ukuran yang sama, yaitu satu botol.',
        langkah: 'Susu Kedelai hanya satu sajian per botol. Bandingkan gulanya dengan gula sebotol Teh Manis.',
        pembahasan: `Susu Kedelai ${susu} gram sebotol, Teh Manis ${total} gram sebotol. Pilih Susu Kedelai.`,
      },
      explanation: `Susu Kedelai lebih rendah gula: ${susu} gram sebotol.`,
    },
  ];
  if (grade >= 8) {
    steps.push({
      title: 'Sisa jatah gula',
      prompt: 'Setelah minum sebotol Teh Manis, berapa gram lagi jatah gula hari itu?',
      inputType: 'number',
      inputLabel: 'Sisa jatah',
      inputPlaceholder: 'Contoh: 12',
      unitSuffix: 'gram',
      expectedAnswer: 50 - total,
      hints: {
        konsep: 'Sisa = batas harian − yang sudah diminum.',
        langkah: 'Kurangkan gula sebotol Teh Manis dari 50 gram.',
        pembahasan: `50 − ${total} = ${50 - total} gram.`,
      },
      explanation: `Sisa jatah gula ${50 - total} gram.`,
    });
  }
  if (grade === 9) {
    steps.push({
      title: 'Dampak ke pembeli',
      prompt: 'Koperasi menjual 40 botol Teh Manis sehari. Bila 25% diganti Susu Kedelai, berapa gram gula yang berkurang?',
      inputType: 'number',
      inputLabel: 'Gula berkurang',
      inputPlaceholder: 'Contoh: 95',
      unitSuffix: 'gram',
      expectedAnswer: 10 * beda,
      hints: {
        konsep: 'Cari banyak botol yang diganti, lalu kalikan dengan selisih gula per botol.',
        langkah: `25% dari 40 botol adalah 10 botol. Selisih gula per botol: ${total} − ${susu} gram.`,
        pembahasan: `10 × (${total} − ${susu}) = 10 × ${beda} = ${10 * beda} gram.`,
      },
      explanation: `Gula yang berkurang ${10 * beda} gram sehari.`,
    });
  }
  return stepped(
    base({
      id: 'habit_label_gizi',
      category: 'Persentase',
      title: 'Sarapan dan Label Gizi',
      label: 'Makan Sehat dan Bergizi',
      habit: 'makan_sehat',
      minutes: 20,
      prompt: 'Kamu sarapan nasi, telur, sayur bening, dan pisang. Di meja ada dua contoh minuman yang ditawarkan ke koperasi.',
      passage: {
        title: 'Pesan Ibu di Meja Makan',
        byline: 'Percakapan saat sarapan',
        paragraphs: [
          '“Sebelum memilih minuman untuk koperasi, baca dulu takaran sajinya,” kata Ibu. “Angka gula pada label itu untuk satu sajian, bukan untuk satu botol.”',
          'Kementerian Kesehatan menganjurkan gula paling banyak 50 gram per orang dalam sehari.',
        ],
      },
      table: {
        head: ['Minuman', 'Gula per sajian', 'Sajian per botol'],
        rows: [
          ['Teh Manis', `${teh} gram`, `${saji}`],
          ['Susu Kedelai', `${susu} gram`, '1'],
        ],
      },
    }),
    steps
  );
}

/* ---------- 5. Gemar belajar ---------- */

export function generateKelasBuNila(grade: GradeLevel): ChallengeData {
  const awal = pick([200, 250, 400]);
  const pct = pick([20, 30, 40, 60]);
  const turun = (awal * pct) / 100;
  const akhir = awal - turun;
  const steps: ChallengeStep[] = [
    baca(
      'Apa gagasan utama tulisan itu?',
      ['Potongan harga membuat pemakaian kantong plastik berkurang', 'Koperasi harus menaikkan harga kantong plastik', 'Siswa tidak suka berbelanja di koperasi'],
      'Tulisan itu menceritakan pemakaian kantong sebelum dan sesudah ada potongan harga, lalu hasilnya turun.',
      'Gagasan utama'
    ),
    baca(
      'Kalimat mana yang berupa pendapat, bukan fakta?',
      ['Kantong kain jauh lebih keren', 'Pemakaian kantong dicatat setiap hari', 'Pembeli yang membawa tas mendapat potongan Rp500'],
      'Fakta dapat diperiksa kebenarannya. “Lebih keren” bergantung pada perasaan penulis.',
      'Fakta atau pendapat'
    ),
    {
      title: 'Penurunan',
      prompt: 'Berapa kantong lebih sedikit pada minggu kedua dibanding minggu pertama?',
      inputType: 'number',
      inputLabel: 'Penurunan',
      inputPlaceholder: 'Contoh: 65',
      unitSuffix: 'kantong',
      expectedAnswer: turun,
      hints: {
        konsep: 'Penurunan = jumlah awal − jumlah akhir.',
        langkah: `Kurangkan ${akhir} dari ${awal}.`,
        pembahasan: `${awal} − ${akhir} = ${turun} kantong.`,
      },
      explanation: `Pemakaian turun ${turun} kantong.`,
    },
    {
      title: 'Persen penurunan',
      prompt: 'Berapa persen penurunannya dari minggu pertama?',
      inputType: 'percent',
      inputLabel: 'Persentase penurunan',
      inputPlaceholder: 'Contoh: 35',
      unitSuffix: '%',
      expectedAnswer: pct,
      hints: {
        konsep: 'Bandingkan penurunan dengan jumlah awal, bukan dengan jumlah akhir.',
        langkah: `Bagi ${turun} dengan ${awal}, lalu kalikan 100%.`,
        pembahasan: `${turun}/${awal} × 100% = ${pct}%.`,
      },
      explanation: `Penurunannya ${pct}%.`,
    },
  ];
  if (grade >= 8) {
    steps.push({
      title: 'Rata-rata harian',
      prompt: 'Berapa rata-rata pemakaian kantong per hari pada minggu pertama?',
      inputType: 'number',
      inputLabel: 'Rata-rata',
      inputPlaceholder: 'Contoh: 35',
      unitSuffix: 'kantong',
      expectedAnswer: awal / 5,
      hints: {
        konsep: 'Rata-rata = jumlah seluruhnya ÷ banyak hari.',
        langkah: `Bagi ${awal} kantong dengan 5 hari sekolah.`,
        pembahasan: `${awal} ÷ 5 = ${awal / 5} kantong per hari.`,
      },
      explanation: `Rata-rata ${awal / 5} kantong per hari.`,
    });
  }
  if (grade === 9) {
    steps.push({
      title: 'Uang yang dihemat',
      prompt: 'Satu kantong plastik dibeli koperasi seharga Rp150. Berapa rupiah belanja kantong yang dihemat pada minggu kedua?',
      inputType: 'currency',
      inputLabel: 'Penghematan',
      inputPlaceholder: 'Contoh: 9.500',
      expectedAnswer: turun * 150,
      hints: {
        konsep: 'Penghematan = banyak kantong yang tidak terpakai × harga satu kantong.',
        langkah: `Kalikan ${turun} dengan Rp150.`,
        pembahasan: `${turun} × Rp150 = ${rp(turun * 150)}.`,
      },
      explanation: `Koperasi menghemat ${rp(turun * 150)}.`,
    });
  }
  return stepped(
    base({
      id: 'habit_kelas_bu_nila',
      category: 'Data',
      title: 'Kelas Bu Nila: Membaca Mading Koperasi',
      label: 'Gemar Belajar',
      habit: 'gemar_belajar',
      minutes: 45,
      prompt: 'Bu Nila memakai tulisan pengurus koperasi di mading sebagai bahan belajar hari ini.',
      passage: {
        title: 'Tas Sendiri, Plastik Berkurang',
        byline: 'Mading Kopsis · ditulis oleh pengurus',
        paragraphs: [
          `Sejak awal bulan, pemakaian kantong plastik di koperasi dicatat setiap hari. Pada minggu pertama, selama 5 hari sekolah, terpakai ${awal} kantong.`,
          `Pada minggu kedua, pembeli yang membawa tas sendiri mendapat potongan Rp500. Hasilnya, pemakaian turun menjadi ${akhir} kantong.`,
          'Kantong kain jauh lebih keren! Ayo bawa tasmu besok.',
        ],
      },
    }),
    steps
  );
}

export function generatePojokBaca(grade: GradeLevel): ChallengeData {
  const cepat = pick([4, 5, 6]);
  const kali = pick([3, 4, 5]);
  const bab = cepat * kali;
  const pct = pick([10, 20]);
  const buku = (bab * 100) / pct;
  const sisa = buku - bab;
  const malam = pick([4, 6, 8, 9, 12].filter((n) => sisa % n === 0));
  const steps: ChallengeStep[] = [
    pick([
      baca(
        'Mengapa Bung Hatta yakin koperasi bisa menolong rakyat kecil?',
        ['Koperasi dimiliki dan dikelola bersama anggotanya', 'Koperasi selalu mendapat uang dari negara', 'Koperasi hanya menjual barang murah'],
        'Teks menyebut alasannya: koperasi dimiliki dan dikelola bersama oleh anggotanya.'
      ),
      baca(
        'Peristiwa apa yang diperingati sebagai Hari Koperasi?',
        ['Kongres Koperasi pertama di Tasikmalaya', 'Hari lahir Mohammad Hatta', 'Pelantikan wakil presiden pertama'],
        'Tanggal 12 Juli, saat Kongres Koperasi pertama berlangsung di Tasikmalaya, kini menjadi Hari Koperasi.'
      ),
    ]),
    {
      title: 'Usia Bung Hatta',
      prompt: 'Berapa tahun usia Bung Hatta pada hari Kongres Koperasi pertama? Perhatikan tanggal lahirnya.',
      inputType: 'number',
      inputLabel: 'Usia',
      inputPlaceholder: 'Contoh: 40',
      unitSuffix: 'tahun',
      expectedAnswer: 44,
      hints: {
        konsep: 'Usia baru bertambah setelah tanggal ulang tahunnya lewat.',
        langkah: '1947 − 1902 memberi selisih tahunnya. Periksa: pada 12 Juli, apakah ulang tahun 12 Agustus sudah lewat?',
        pembahasan: '1947 − 1902 = 45, tetapi pada 12 Juli ia belum berulang tahun. Jadi usianya 44 tahun.',
      },
      explanation: 'Usia Bung Hatta saat itu 44 tahun.',
    },
    {
      title: 'Waktu membaca',
      prompt: `Dalam 15 menit kamu membaca ${cepat} halaman. Dengan kecepatan yang sama, berapa menit untuk menyelesaikan bab ini yang tebalnya ${bab} halaman?`,
      inputType: 'number',
      inputLabel: 'Waktu membaca',
      inputPlaceholder: 'Contoh: 50',
      unitSuffix: 'menit',
      expectedAnswer: 15 * kali,
      hints: {
        konsep: 'Perbandingan senilai: halaman bertambah sekian kali, waktunya juga bertambah sekian kali.',
        langkah: `${bab} halaman itu berapa kali ${cepat} halaman? Kalikan 15 menit dengan bilangan itu.`,
        pembahasan: `${bab} ÷ ${cepat} = ${kali}. Lalu ${kali} × 15 = ${15 * kali} menit.`,
      },
      explanation: `Bab ini selesai dalam ${15 * kali} menit.`,
    },
  ];
  if (grade >= 8) {
    steps.push({
      title: 'Bagian buku',
      prompt: `Seluruh buku tebalnya ${formatRibuan(buku)} halaman. Berapa persen buku yang selesai dengan bab ini?`,
      inputType: 'percent',
      inputLabel: 'Bagian yang dibaca',
      inputPlaceholder: 'Contoh: 15',
      unitSuffix: '%',
      expectedAnswer: pct,
      hints: {
        konsep: 'Persentase = bagian ÷ keseluruhan × 100%.',
        langkah: `Bagi ${bab} dengan ${formatRibuan(buku)}, lalu kalikan 100%.`,
        pembahasan: `${bab}/${formatRibuan(buku)} × 100% = ${pct}%.`,
      },
      explanation: `Bab ini ${pct}% dari buku.`,
    });
  }
  if (grade === 9) {
    steps.push({
      title: 'Target malam',
      prompt: `Sisa buku ingin kamu selesaikan dalam ${malam} malam, sama banyak setiap malam. Berapa halaman per malam?`,
      inputType: 'number',
      inputLabel: 'Halaman per malam',
      inputPlaceholder: 'Contoh: 14',
      unitSuffix: 'halaman',
      expectedAnswer: sisa / malam,
      hints: {
        konsep: 'Cari sisa halamannya dulu, baru bagi rata.',
        langkah: `Kurangkan ${bab} dari ${formatRibuan(buku)}, lalu bagi dengan ${malam}.`,
        pembahasan: `(${formatRibuan(buku)} − ${bab}) ÷ ${malam} = ${formatRibuan(sisa / malam)} halaman.`,
      },
      explanation: `Targetnya ${formatRibuan(sisa / malam)} halaman per malam.`,
    });
  }
  return stepped(
    base({
      id: 'habit_pojok_baca',
      category: 'Proporsi',
      title: 'Pojok Baca: Bapak Koperasi Indonesia',
      label: 'Gemar Belajar',
      habit: 'gemar_belajar',
      minutes: 30,
      prompt: 'Di rak perpustakaan kamu menemukan buku tentang asal-usul koperasi, tempatmu bertugas setiap hari.',
      passage: {
        title: 'Bung Hatta dan Koperasi',
        byline: 'Buku bacaan perpustakaan',
        paragraphs: [
          'Mohammad Hatta lahir di Bukittinggi pada 12 Agustus 1902. Wakil presiden pertama Indonesia ini yakin koperasi dapat menolong rakyat kecil, karena koperasi dimiliki dan dikelola bersama oleh anggotanya.',
          'Kongres Koperasi pertama berlangsung di Tasikmalaya pada 12 Juli 1947. Tanggal itu kini diperingati sebagai Hari Koperasi. Berkat jasanya, Bung Hatta dijuluki Bapak Koperasi Indonesia.',
        ],
      },
    }),
    steps
  );
}

export function generateBukuHarian(grade: GradeLevel): ChallengeData {
  const awal = pick([100000, 150000, 175000]);
  const satu = pick([80000, 120000, 160000]);
  const naik = pick([25, 50]);
  const dua = (satu * (100 + naik)) / 100;
  const beli = pick([12000, 15000, 18000]);
  const titip = pick([25000, 40000, 45000]);
  const kurang = pick([2000, 3000, 5000]);
  const jual = satu + dua;
  const saldo = awal + jual - beli;
  const steps: ChallengeStep[] = [
    pick([
      baca(
        'Mengapa uang dari Pak Budi tidak dicatat sebagai pemasukan?',
        ['Uang itu titipan, bukan milik koperasi', 'Uang itu palsu', 'Pak Budi salah memberi jumlah'],
        'Sari menulis uang itu titipan untuk besok, jadi disimpan di amplop terpisah.'
      ),
      baca(
        'Bagian mana dari catatan Sari yang termasuk pengeluaran koperasi?',
        ['Membeli lakban dan kertas nota', 'Titipan Pak Budi', 'Penjualan istirahat kedua'],
        'Pengeluaran adalah uang koperasi yang keluar. Hanya pembelian lakban dan kertas nota yang begitu.'
      ),
    ]),
    {
      title: 'Total penjualan',
      prompt: 'Berapa total penjualan hari ini?',
      inputType: 'currency',
      inputLabel: 'Total penjualan',
      inputPlaceholder: 'Contoh: 210.000',
      expectedAnswer: jual,
      hints: {
        konsep: 'Penjualan hanya uang dari pembeli, bukan kas awal dan bukan titipan.',
        langkah: `Jumlahkan ${rp(satu)} dan ${rp(dua)}.`,
        pembahasan: `${rp(satu)} + ${rp(dua)} = ${rp(jual)}.`,
      },
      explanation: `Total penjualan ${rp(jual)}.`,
    },
    {
      title: 'Saldo akhir',
      prompt: 'Berapa saldo kas yang seharusnya ada di laci malam ini?',
      inputType: 'currency',
      inputLabel: 'Saldo akhir',
      inputPlaceholder: 'Contoh: 310.000',
      expectedAnswer: saldo,
      hints: {
        konsep: 'Saldo akhir = kas awal + pemasukan − pengeluaran.',
        langkah: `Mulai dari ${rp(awal)}, tambah total penjualan, lalu kurangi ${rp(beli)}.`,
        pembahasan: `${rp(awal)} + ${rp(jual)} − ${rp(beli)} = ${rp(saldo)}.`,
      },
      explanation: `Saldo seharusnya ${rp(saldo)}.`,
    },
    {
      title: 'Cari selisih',
      prompt: `Setelah dihitung, uang di laci hanya ${rp(saldo - kurang)}. Berapa selisih yang harus kamu telusuri besok?`,
      inputType: 'currency',
      inputLabel: 'Selisih kas',
      inputPlaceholder: 'Contoh: 1.500',
      expectedAnswer: kurang,
      hints: {
        konsep: 'Selisih = saldo di buku − uang yang benar-benar ada.',
        langkah: `Kurangkan ${rp(saldo - kurang)} dari saldo seharusnya.`,
        pembahasan: `${rp(saldo)} − ${rp(saldo - kurang)} = ${rp(kurang)}.`,
      },
      explanation: `Selisih kas ${rp(kurang)}.`,
    },
  ];
  if (grade >= 8) {
    steps.push({
      title: 'Kenaikan penjualan',
      prompt: 'Berapa persen penjualan istirahat kedua lebih tinggi daripada istirahat pertama?',
      inputType: 'percent',
      inputLabel: 'Kenaikan',
      inputPlaceholder: 'Contoh: 15',
      unitSuffix: '%',
      expectedAnswer: naik,
      hints: {
        konsep: 'Persen kenaikan = selisih ÷ nilai awal × 100%.',
        langkah: `Selisihnya ${rp(dua - satu)}. Bagi dengan ${rp(satu)}, lalu kalikan 100%.`,
        pembahasan: `${rp(dua - satu)} ÷ ${rp(satu)} × 100% = ${naik}%.`,
      },
      explanation: `Penjualan istirahat kedua naik ${naik}%.`,
    });
  }
  if (grade === 9) {
    const laba = jual / 5 - beli;
    steps.push({
      title: 'Laba bersih',
      prompt: 'Laba kotor koperasi 20% dari penjualan. Setelah dikurangi belanja lakban dan kertas nota, berapa laba bersih hari ini?',
      inputType: 'currency',
      inputLabel: 'Laba bersih',
      inputPlaceholder: 'Contoh: 27.500',
      expectedAnswer: laba,
      hints: {
        konsep: 'Laba bersih = laba kotor − biaya.',
        langkah: `Hitung 20% dari total penjualan, lalu kurangi ${rp(beli)}.`,
        pembahasan: `20% × ${rp(jual)} = ${rp(jual / 5)}. Lalu ${rp(jual / 5)} − ${rp(beli)} = ${rp(laba)}.`,
      },
      explanation: `Laba bersih ${rp(laba)}.`,
    });
  }
  return stepped(
    base({
      id: 'habit_buku_harian',
      category: 'Bilangan',
      title: 'Tutup Buku Kas di Meja Belajar',
      label: 'Gemar Belajar',
      habit: 'gemar_belajar',
      minutes: 45,
      prompt: 'Sari menitipkan catatan kasir hari ini. Tulisannya bercerita, belum berupa pembukuan. Rapikan di meja belajarmu.',
      passage: {
        title: 'Catatan Kasir Hari Ini',
        byline: 'Ditulis Sari, bendahara koperasi',
        paragraphs: [
          `Pagi ini kas di laci ${rp(awal)}. Istirahat pertama penjualan ${rp(satu)}. Lalu aku membeli lakban dan kertas nota ${rp(beli)} memakai uang laci.`,
          `Istirahat kedua lebih ramai, penjualan ${rp(dua)}. Pak Budi juga menitip ${rp(titip)} untuk beli buku besok. Itu bukan uang koperasi, jadi kusimpan di amplop terpisah.`,
        ],
      },
    }),
    steps
  );
}

/* ---------- 6. Bermasyarakat ---------- */

export function generateKerjaBakti(grade: GradeLevel): ChallengeData {
  const orang = pick([24, 36, 48]);
  const hargaKue = pick([18000, 21000, 24000]);
  const kue = orang * 2;
  const bungkus = kue / 12;
  const biaya = bungkus * hargaKue + orang * 1500;
  const steps: ChallengeStep[] = [
    pick([
      baca(
        'Pukul berapa makanan harus sudah diantar?',
        ['06.00', '06.30', '07.00'],
        'Acara mulai pukul 06.30 dan makanan diantar 30 menit sebelumnya.'
      ),
      baca(
        'Apa permintaan khusus dari Pak RT?',
        ['Tidak memakai kantong plastik sekali pakai', 'Membawa cangkul sendiri', 'Mengirim uang iuran lebih dulu'],
        'Surat itu meminta pesanan tidak dibungkus kantong plastik sekali pakai.'
      ),
    ]),
    {
      title: 'Jumlah kue',
      prompt: 'Berapa kue yang dibutuhkan seluruhnya?',
      inputType: 'number',
      inputLabel: 'Banyak kue',
      inputPlaceholder: 'Contoh: 60',
      unitSuffix: 'kue',
      expectedAnswer: kue,
      hints: {
        konsep: 'Kebutuhan seluruhnya = jatah satu orang × banyak orang.',
        langkah: `Kalikan 2 kue dengan ${orang} orang.`,
        pembahasan: `2 × ${orang} = ${kue} kue.`,
      },
      explanation: `Dibutuhkan ${kue} kue.`,
    },
    {
      title: 'Jumlah bungkus',
      prompt: 'Kue dijual per bungkus isi satu lusin. Berapa bungkus yang dibeli?',
      inputType: 'number',
      inputLabel: 'Banyak bungkus',
      inputPlaceholder: 'Contoh: 10',
      unitSuffix: 'bungkus',
      expectedAnswer: bungkus,
      hints: {
        konsep: 'Satu lusin sama dengan 12 buah.',
        langkah: `Bagi ${kue} kue dengan 12.`,
        pembahasan: `${kue} ÷ 12 = ${bungkus} bungkus.`,
      },
      explanation: `Beli ${bungkus} bungkus kue.`,
    },
    {
      title: 'Biaya pesanan',
      prompt: `Harga kue ${rp(hargaKue)} per bungkus dan air mineral Rp1.500 per gelas. Berapa biaya seluruh pesanan?`,
      inputType: 'currency',
      inputLabel: 'Total biaya',
      inputPlaceholder: 'Contoh: 135.000',
      expectedAnswer: biaya,
      hints: {
        konsep: 'Hitung biaya kue dan biaya air masing-masing, lalu jumlahkan.',
        langkah: `Kue: ${bungkus} × ${rp(hargaKue)}. Air: ${orang} × Rp1.500.`,
        pembahasan: `${rp(bungkus * hargaKue)} + ${rp(orang * 1500)} = ${rp(biaya)}.`,
      },
      explanation: `Biaya pesanan ${rp(biaya)}.`,
    },
  ];
  if (grade >= 8) {
    steps.push({
      title: 'Potongan warga',
      prompt: 'Koperasi memberi potongan 10% untuk kegiatan warga. Berapa yang harus dibayar Pak RT?',
      inputType: 'currency',
      inputLabel: 'Setelah potongan',
      inputPlaceholder: 'Contoh: 121.500',
      expectedAnswer: (biaya * 9) / 10,
      hints: {
        konsep: 'Dipotong 10% berarti membayar 90%.',
        langkah: `Hitung 10% dari ${rp(biaya)}, lalu kurangkan.`,
        pembahasan: `90% × ${rp(biaya)} = ${rp((biaya * 9) / 10)}.`,
      },
      explanation: `Pak RT membayar ${rp((biaya * 9) / 10)}.`,
    });
  }
  if (grade === 9) {
    steps.push({
      title: 'Lebih banyak tangan',
      prompt: `Dengan ${orang} orang, selokan selesai dalam 120 menit. Ternyata yang datang ${orang * 1.5} orang dan semua bekerja sama cepat. Berapa menit selesainya?`,
      inputType: 'number',
      inputLabel: 'Lama kerja bakti',
      inputPlaceholder: 'Contoh: 95',
      unitSuffix: 'menit',
      expectedAnswer: 80,
      hints: {
        konsep: 'Perbandingan berbalik nilai: makin banyak orang, makin singkat waktunya. Hasil kali orang × waktu tetap.',
        langkah: `Kalikan ${orang} × 120, lalu bagi dengan ${orang * 1.5}.`,
        pembahasan: `${orang} × 120 ÷ ${orang * 1.5} = 80 menit.`,
      },
      explanation: 'Kerja bakti selesai dalam 80 menit.',
    });
  }
  return stepped(
    base({
      id: 'habit_kerja_bakti',
      category: 'Proporsi',
      title: 'Kerja Bakti dan Pesanan Balai Warga',
      label: 'Bermasyarakat',
      habit: 'bermasyarakat',
      minutes: 60,
      cash: Math.round(biaya * 0.15),
      prompt: 'Kamu ikut merapikan balai warga. Pak RT lalu menyerahkan surat pesanan untuk koperasi sekolah.',
      passage: {
        title: 'Surat Pesanan Makanan Kerja Bakti',
        byline: 'Ketua RT 03 kepada Pengurus Koperasi Sekolah',
        paragraphs: [
          'Dengan hormat, warga akan membersihkan selokan pada hari Minggu. Acara mulai pukul 06.30 di depan balai warga.',
          `Kami memesan makanan ringan untuk ${orang} orang. Setiap orang mendapat 2 kue dan 1 gelas air mineral. Mohon diantar 30 menit sebelum acara mulai.`,
          'Agar lingkungan tetap bersih, mohon pesanan tidak dibungkus kantong plastik sekali pakai. Terima kasih atas kerja samanya.',
        ],
      },
    }),
    steps
  );
}

export function generateBankSampah(grade: GradeLevel): ChallengeData {
  const basah = pick([10, 15, 20, 25]);
  const bersih = basah * 0.8;
  const botol = pick([3, 5, 6]);
  const hargaKardus = pick([1500, 2000]);
  const hargaBotol = pick([3000, 4000]);
  const nilai = bersih * hargaKardus + botol * hargaBotol;
  const rt = pick([10, 20]);
  const bagian = (nilai * (100 - rt)) / 100;
  const steps: ChallengeStep[] = [
    pick([
      baca(
        'Mengapa berat kardus basah dikurangi?',
        ['Air ikut tertimbang', 'Kardus basah tidak laku dijual', 'Timbangannya rusak'],
        'Aturan nomor dua menjelaskan bahwa pada kardus basah, air ikut tertimbang.'
      ),
      baca(
        'Apa yang terjadi pada sisa uang setelah bagian kas RT diambil?',
        ['Diberikan kepada penyetor', 'Disimpan untuk membeli timbangan', 'Dibagi ke semua warga'],
        'Aturan nomor tiga menyebut sisanya diberikan kepada penyetor.'
      ),
    ]),
    {
      title: 'Berat yang dihitung',
      prompt: `Kardus koperasi basah kehujanan dan beratnya ${basah} kg. Setelah dipotong 20%, berapa kilogram yang dihitung?`,
      inputType: 'number',
      inputLabel: 'Berat kardus',
      inputPlaceholder: 'Contoh: 9',
      unitSuffix: 'kg',
      expectedAnswer: bersih,
      hints: {
        konsep: 'Dipotong 20% berarti yang dihitung tinggal 80%.',
        langkah: `Cari 20% dari ${basah} kg, lalu kurangkan dari ${basah} kg.`,
        pembahasan: `80% × ${basah} = ${bersih} kg.`,
      },
      explanation: `Kardus dihitung ${bersih} kg.`,
    },
    {
      title: 'Nilai setoran',
      prompt: `Koperasi juga menyetor ${botol} kg botol plastik. Berapa nilai seluruh setoran?`,
      inputType: 'currency',
      inputLabel: 'Nilai setoran',
      inputPlaceholder: 'Contoh: 33.500',
      expectedAnswer: nilai,
      hints: {
        konsep: 'Nilai = berat × harga per kilogram, dihitung untuk setiap jenis.',
        langkah: `Kardus: ${bersih} × ${rp(hargaKardus)}. Botol: ${botol} × ${rp(hargaBotol)}. Jumlahkan.`,
        pembahasan: `${rp(bersih * hargaKardus)} + ${rp(botol * hargaBotol)} = ${rp(nilai)}.`,
      },
      explanation: `Nilai setoran ${rp(nilai)}.`,
    },
    {
      title: 'Bagian koperasi',
      prompt: 'Setelah bagian kas RT diambil, berapa rupiah yang masuk ke kas koperasi?',
      inputType: 'currency',
      inputLabel: 'Bagian koperasi',
      inputPlaceholder: 'Contoh: 28.500',
      expectedAnswer: bagian,
      hints: {
        konsep: `Bila ${rt}% masuk kas RT, penyetor menerima sisanya.`,
        langkah: `Hitung ${100 - rt}% dari nilai setoran.`,
        pembahasan: `${100 - rt}% × ${rp(nilai)} = ${rp(bagian)}.`,
      },
      explanation: `Koperasi menerima ${rp(bagian)}.`,
    },
  ];
  if (grade >= 8) {
    const target = grade === 8 ? 150000 : 250000;
    steps.push({
      title: 'Menuju target',
      prompt: `Pengurus ingin membeli tempat sampah pilah seharga ${rp(target)}. Bila setiap setoran sebesar ini, paling sedikit berapa kali setor?`,
      inputType: 'number',
      inputLabel: 'Banyak setoran',
      inputPlaceholder: 'Contoh: 11',
      unitSuffix: 'kali',
      expectedAnswer: Math.ceil(target / bagian),
      hints: {
        konsep: 'Bagi target dengan hasil sekali setor. Bila bersisa, bulatkan ke atas karena uangnya belum cukup.',
        langkah: `Bagi ${rp(target)} dengan bagian koperasi, lalu bulatkan ke atas.`,
        pembahasan: `${rp(target)} ÷ ${rp(bagian)} dibulatkan ke atas menjadi ${Math.ceil(target / bagian)} kali.`,
      },
      explanation: `Target tercapai dalam ${Math.ceil(target / bagian)} kali setor.`,
    });
  }
  return stepped(
    base({
      id: 'habit_bank_sampah',
      category: 'Persentase',
      title: 'Bank Sampah: Kardus Bekas Koperasi',
      label: 'Bermasyarakat',
      habit: 'bermasyarakat',
      minutes: 30,
      cash: bagian,
      prompt: 'Kamu membawa kardus dan botol bekas dari koperasi. Baca papan aturannya sebelum menimbang.',
      passage: {
        title: 'Aturan Bank Sampah RT 03',
        byline: 'Papan pengumuman',
        paragraphs: [
          '1. Pisahkan kardus dan botol plastik sebelum ditimbang.',
          '2. Kardus basah dipotong 20% beratnya, karena air ikut tertimbang.',
          `3. Dari hasil penjualan, ${rt}% masuk kas RT. Sisanya diberikan kepada penyetor.`,
        ],
      },
      table: {
        head: ['Jenis', 'Harga per kg'],
        rows: [
          ['Kardus', rp(hargaKardus)],
          ['Botol plastik', rp(hargaBotol)],
        ],
      },
    }),
    steps
  );
}
