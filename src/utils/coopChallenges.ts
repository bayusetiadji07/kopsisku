import { ChallengeData, ChallengeStep, GradeLevel } from '../types/game';
import { baca, base } from './habitChallenges';
import { pick, shuffled, stepped } from './shopChallenges';
import { formatRibuan, formatRupiah as rp } from './storage';

/**
 * Jobs that fall to a co-op officer in the course of the story. Each one opens
 * with something to read, because the figures only mean something to a person
 * who has understood the note they came from.
 */

const koma = (n: number) => `${Math.round(n * 1000) / 1000}`.replace('.', ',');

/** One figure to work out. `cara` is the sum; its result is added here, so the two cannot disagree. */
export function isi(o: {
  judul: string;
  tanya: string;
  jawab: number;
  /** Rp, % or a counting unit. */
  satuan: string;
  konsep: string;
  langkah: string;
  cara: string;
}): ChallengeStep {
  const uang = o.satuan === 'Rp';
  const persen = o.satuan === '%';
  const hasil = uang ? rp(o.jawab) : persen ? `${koma(o.jawab)}%` : `${formatRibuan(o.jawab)} ${o.satuan}`;
  return {
    title: o.judul,
    prompt: o.tanya,
    inputType: uang ? 'currency' : persen ? 'percent' : 'number',
    inputLabel: uang || persen ? `${o.judul} (${o.satuan})` : o.judul,
    inputPlaceholder: 'Ketik jawabanmu',
    unitSuffix: uang ? undefined : o.satuan,
    expectedAnswer: o.jawab,
    hints: { konsep: o.konsep, langkah: o.langkah, pembahasan: `${o.cara} = ${hasil}.` },
    explanation: `${o.judul}: ${hasil}.`,
  };
}

/** A choice reached by working something out; the first option given is right. */
export function pilih(judul: string, tanya: string, options: [string, string, ...string[]], konsep: string, langkah: string, sebab: string): ChallengeStep {
  return {
    title: judul,
    prompt: tanya,
    inputType: 'choice',
    inputLabel: 'Pilih jawaban',
    expectedAnswer: 0,
    expectedChoiceId: options[0],
    choices: shuffled(options).map((label) => ({ id: label, label })),
    hints: { konsep, langkah, pembahasan: `${sebab} Jadi, jawabannya: ${options[0]}.` },
    explanation: sebab,
  };
}

/* ---------- Bab 1: menyusun anggaran belanja ---------- */

export function generateAnggaran(grade: GradeLevel): ChallengeData {
  const kas = 150000;
  const c = pick(
    grade === 7
      ? [{ p: 20, h: 35000 }, { p: 10, h: 40000 }]
      : grade === 8
        ? [{ p: 15, h: 28000 }, { p: 25, h: 26000 }]
        : [{ p: 12, h: 26500 }, { p: 18, h: 23500 }]
  );
  const cadangan = (kas * c.p) / 100;
  const belanja = kas - cadangan;
  const paket = Math.floor(belanja / c.h);
  const sisa = belanja - paket * c.h;
  return stepped(
    base({
      id: 'coop_anggaran', category: 'Persentase', title: 'Anggaran Belanja Pertama', label: 'Bab 1 · Rak yang Kosong', minutes: 10,
      prompt: 'Uang koperasi terbatas. Baca pesan Bu Rahma, lalu tentukan berapa yang boleh dibelanjakan.',
      passage: {
        title: 'Catatan di Pintu Lemari Kas', byline: 'Bu Rahma, pembina koperasi',
        paragraphs: [
          `Kas kita tinggal ${rp(kas)}. Sisihkan ${c.p}% sebagai dana cadangan. Dana itu hanya dipakai saat darurat, bukan untuk kulakan.`,
          'Pekan depan ada ulangan tengah semester. Dahulukan alat tulis. Camilan boleh menyusul setelah ada pemasukan.',
          `Satu paket alat tulis di Pak Darto seharga ${rp(c.h)}. Paketnya tidak bisa dibeli setengah.`,
        ],
      },
    }),
    [
      pick([
        baca('Barang apa yang harus didahulukan, dan mengapa?', ['Alat tulis, karena pekan depan ada ulangan', 'Camilan, karena paling cepat laku', 'Alat tulis, karena harganya paling murah'], 'Bu Rahma meminta alat tulis didahulukan karena pekan depan ada ulangan tengah semester.'),
        baca('Kapan dana cadangan boleh dipakai?', ['Hanya saat darurat', 'Saat harga di grosir turun', 'Setelah semua camilan habis'], 'Catatan itu menyebut dana cadangan hanya dipakai saat darurat.'),
      ]),
      isi({ judul: 'Dana cadangan', tanya: `Berapa rupiah dana cadangan, yaitu ${c.p}% dari kas?`, jawab: cadangan, satuan: 'Rp', konsep: 'Persen berarti per seratus. Kalikan kas dengan persennya, lalu bagi 100.', langkah: `Hitung ${c.p}/100 × ${rp(kas)}.`, cara: `${c.p}/100 × ${rp(kas)}` }),
      isi({ judul: 'Uang untuk belanja', tanya: 'Setelah cadangan disisihkan, berapa uang yang boleh dibelanjakan?', jawab: belanja, satuan: 'Rp', konsep: 'Uang belanja = kas − dana cadangan.', langkah: `Kurangkan dana cadangan dari ${rp(kas)}.`, cara: `${rp(kas)} − ${rp(cadangan)}` }),
      isi({ judul: 'Paket yang terbeli', tanya: `Paling banyak berapa paket alat tulis seharga ${rp(c.h)} yang bisa dibeli?`, jawab: paket, satuan: 'paket', konsep: 'Bagi uang belanja dengan harga satu paket. Ambil bilangan bulatnya, karena paket tidak bisa dibeli setengah.', langkah: `${rp(belanja)} ÷ ${rp(c.h)}, lalu bulatkan ke bawah.`, cara: `${rp(belanja)} ÷ ${rp(c.h)}, dibulatkan ke bawah,` }),
      ...(grade >= 8 ? [isi({ judul: 'Sisa uang belanja', tanya: 'Berapa sisa uang belanja setelah paket itu dibeli?', jawab: sisa, satuan: 'Rp', konsep: 'Sisa = uang belanja − harga semua paket.', langkah: `Kalikan ${rp(c.h)} dengan jumlah paket, lalu kurangkan dari ${rp(belanja)}.`, cara: `${rp(belanja)} − ${paket} × ${rp(c.h)}` })] : []),
    ]
  );
}

/* ---------- Bab 2: poster promosi yang jujur ---------- */

export function generatePoster(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [{ n: 3, normal: 4000, promo: 9000 }, { n: 2, normal: 5000, promo: 8000 }]
      : grade === 8
        ? [{ n: 4, normal: 3500, promo: 11900 }, { n: 5, normal: 4000, promo: 17000 }]
        : [{ n: 4, normal: 12500, promo: 44000 }, { n: 6, normal: 2500, promo: 13200 }]
  );
  const biasa = c.n * c.normal;
  const hemat = biasa - c.promo;
  const persen = (hemat / biasa) * 100;
  return stepped(
    base({
      id: 'coop_poster', category: 'Persentase', title: 'Poster Promo yang Jujur', label: 'Bab 2 · Harga yang Adil', minutes: 10,
      prompt: 'Sari menulis rancangan poster. Bu Nila meminta kamu memeriksanya sebelum ditempel di mading.',
      passage: {
        title: 'Buku Tulis Pilihan Juara', byline: 'Rancangan poster koperasi',
        paragraphs: [
          `Harga biasa ${rp(c.normal)} per buah. Khusus minggu ini, beli ${c.n} buah hanya ${rp(c.promo)}!`,
          'Kertasnya tebal dan tidak tembus tinta. Persediaan terbatas sampai Jumat.',
          'Siapa pun yang memakai buku ini pasti menjadi juara kelas!',
        ],
      },
    }),
    [
      pick([
        baca('Kalimat mana yang harus dihapus karena menyesatkan?', ['Janji pasti menjadi juara kelas', 'Persediaan terbatas sampai Jumat', 'Kertasnya tebal dan tidak tembus tinta'], 'Buku tulis tidak bisa menjamin siapa pun menjadi juara kelas. Bagian lain poster bisa diperiksa kebenarannya.', 'Periksa isi poster'),
        baca('Apa tujuan utama teks itu?', ['Mengajak pembaca membeli', 'Menceritakan sejarah buku tulis', 'Melaporkan hasil ulangan'], 'Poster itu memakai harga khusus dan ajakan agar pembaca membeli, jadi termasuk teks persuasif.', 'Kenali jenis teks'),
      ]),
      isi({ judul: 'Harga biasa', tanya: `Tanpa promo, berapa harga ${c.n} buku?`, jawab: biasa, satuan: 'Rp', konsep: 'Harga semua = harga satu × banyaknya.', langkah: `Kalikan ${rp(c.normal)} dengan ${c.n}.`, cara: `${c.n} × ${rp(c.normal)}` }),
      isi({ judul: 'Uang yang dihemat', tanya: 'Berapa rupiah yang dihemat pembeli dengan promo itu?', jawab: hemat, satuan: 'Rp', konsep: 'Hemat = harga biasa − harga promo.', langkah: `Kurangkan ${rp(c.promo)} dari harga biasa ${c.n} buku.`, cara: `${rp(biasa)} − ${rp(c.promo)}` }),
      isi({ judul: 'Persen hemat', tanya: 'Berapa persen hematnya dibanding harga biasa? Angka ini akan ditulis di poster.', jawab: persen, satuan: '%', konsep: 'Persen hemat = uang yang dihemat ÷ harga biasa × 100.', langkah: `Bagi ${rp(hemat)} dengan ${rp(biasa)}, lalu kalikan 100.`, cara: `${rp(hemat)} ÷ ${rp(biasa)} × 100` }),
      ...(grade === 9 ? [isi({ judul: 'Harga promo per buah', tanya: 'Dengan promo itu, berapa harga satu buku?', jawab: c.promo / c.n, satuan: 'Rp', konsep: 'Harga satuan = harga paket ÷ isi paket.', langkah: `Bagi ${rp(c.promo)} dengan ${c.n}.`, cara: `${rp(c.promo)} ÷ ${c.n}` })] : []),
    ]
  );
}

/* ---------- Bab 3: jadwal piket kasir ---------- */

export function generateJadwalPiket(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [{ g: 20, p: 2, n: 6 }, { g: 30, p: 3, n: 6 }]
      : grade === 8
        ? [{ g: 15, p: 3, n: 8 }, { g: 20, p: 4, n: 8 }]
        : [{ g: 12, p: 3, n: 6 }, { g: 15, p: 5, n: 10 }]
  );
  const giliran = 120 / c.g;
  const tugas = giliran * c.p;
  const tiap = tugas / c.n;
  const minggu = tiap * c.g * 5;
  return stepped(
    base({
      id: 'coop_piket', category: 'Bilangan', title: 'Jadwal Piket Kasir', label: 'Bab 3 · Jam Istirahat yang Sibuk', minutes: 10,
      prompt: 'Dua kali istirahat, satu meja kasir. Susun pembagian piket yang adil.',
      passage: {
        title: 'Kesepakatan Piket Pengurus', byline: 'Notulen rapat singkat',
        paragraphs: [
          'Koperasi melayani pembeli pada dua istirahat, masing-masing 60 menit.',
          `Satu giliran piket berlangsung ${c.g} menit dan dijaga ${c.p} orang. Pengurus yang bisa piket ada ${c.n} orang, dan semua mendapat jumlah giliran yang sama.`,
          'Dimas hanya bisa piket pada istirahat kedua karena istirahat pertama ia memimpin rapat OSIS.',
        ],
      },
    }),
    [
      pick([
        baca('Kapan Dimas bisa dijadwalkan piket?', ['Istirahat kedua', 'Istirahat pertama', 'Kedua istirahat'], 'Pada istirahat pertama Dimas memimpin rapat OSIS.'),
        baca('Apa syarat pembagian piket yang disepakati?', ['Semua mendapat jumlah giliran sama', 'Kelas 9 mendapat giliran lebih sedikit', 'Yang datang duluan memilih giliran'], 'Notulen menyebut semua pengurus mendapat jumlah giliran yang sama.'),
      ]),
      isi({ judul: 'Banyak giliran', tanya: `Dalam sehari ada berapa giliran piket yang lamanya ${c.g} menit?`, jawab: giliran, satuan: 'giliran', konsep: 'Jumlahkan waktu kedua istirahat, lalu bagi dengan lama satu giliran.', langkah: `Waktu melayani 2 × 60 menit. Bagi dengan ${c.g}.`, cara: `2 × 60 ÷ ${c.g} = 120 ÷ ${c.g}` }),
      isi({ judul: 'Tempat yang harus diisi', tanya: `Setiap giliran perlu ${c.p} orang. Berapa tempat piket yang harus diisi dalam sehari?`, jawab: tugas, satuan: 'tempat', konsep: 'Banyak tempat = banyak giliran × orang per giliran.', langkah: `Kalikan ${giliran} giliran dengan ${c.p} orang.`, cara: `${giliran} × ${c.p}` }),
      isi({ judul: 'Giliran tiap orang', tanya: `Dibagi rata kepada ${c.n} pengurus, berapa kali tiap orang piket dalam sehari?`, jawab: tiap, satuan: 'kali', konsep: 'Bagi rata berarti membagi banyak tempat dengan banyak orang.', langkah: `Bagi ${tugas} dengan ${c.n}.`, cara: `${tugas} ÷ ${c.n}` }),
      ...(grade >= 8 ? [isi({ judul: 'Waktu piket seminggu', tanya: 'Dalam 5 hari sekolah, berapa menit seorang pengurus piket?', jawab: minggu, satuan: 'menit', konsep: 'Waktu = kali piket per hari × lama satu giliran × banyak hari.', langkah: `Kalikan ${tiap} × ${c.g} × 5.`, cara: `${tiap} × ${c.g} × 5` })] : []),
    ]
  );
}

/* ---------- Bab 4: menghitung uang laci ---------- */

export function generateHitungLaci(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [{ laci: [[20000, 3], [10000, 4], [5000, 4], [2000, 5]], buku: 85000 }, { laci: [[20000, 4], [10000, 3], [5000, 2], [2000, 10]], buku: 95000 }]
      : grade === 8
        ? [{ laci: [[50000, 2], [20000, 3], [10000, 2], [5000, 3], [2000, 4]], buku: 156000 }, { laci: [[50000, 1], [20000, 5], [10000, 3], [5000, 1], [2000, 6]], buku: 151000 }]
        : [{ laci: [[50000, 3], [20000, 3], [10000, 2], [5000, 2], [2000, 3]], buku: 200000 }, { laci: [[50000, 2], [20000, 4], [10000, 2], [2000, 3]], buku: 160000 }]
  );
  const modal = 50000;
  const total = c.laci.reduce((n, [v, k]) => n + v * k, 0);
  const hasil = total - modal;
  const selisih = c.buku - hasil;
  const jumlahan = c.laci.map(([v, k]) => `${k} × ${rp(v)}`).join(' + ');
  return stepped(
    base({
      id: 'coop_laci', category: 'Bilangan', title: 'Hitung Uang Laci', label: 'Bab 4 · Buku Kas yang Hilang', minutes: 10,
      prompt: 'Sebelum menuduh catatan yang salah, hitung dulu uang yang benar-benar ada.',
      passage: {
        title: 'Kertas Kecil di Dalam Laci', byline: 'Sari, bendahara',
        paragraphs: [
          `Tadi pagi aku menaruh ${rp(modal)} untuk uang kembalian. Itu modal, jadi jangan dihitung sebagai hasil penjualan.`,
          `Di buku kas tertulis penjualan hari ini ${rp(c.buku)}. Tolong cocokkan dengan uang di laci. Kalau berbeda, tulis selisihnya apa adanya. Jangan ditutup dengan uang sendiri.`,
        ],
      },
      table: { head: ['Pecahan', 'Banyak lembar'], rows: c.laci.map(([v, k]) => [rp(v), `${k}`]) },
    }),
    [
      pick([
        baca('Apa yang harus dilakukan kalau jumlahnya berbeda?', ['Menulis selisihnya apa adanya', 'Menutupnya dengan uang sendiri', 'Mengubah angka di buku kas'], 'Sari meminta selisih ditulis apa adanya dan tidak ditutup dengan uang sendiri.'),
        baca('Mengapa uang kembalian tidak dihitung sebagai penjualan?', ['Karena uang itu modal dari pagi', 'Karena uangnya sudah robek', 'Karena milik Bu Rahma pribadi'], 'Uang kembalian sudah ada sejak pagi sebagai modal, bukan dari pembeli.'),
      ]),
      isi({ judul: 'Uang di laci', tanya: 'Berapa jumlah semua uang di laci?', jawab: total, satuan: 'Rp', konsep: 'Kalikan nilai tiap pecahan dengan banyak lembarnya, lalu jumlahkan.', langkah: `Hitung ${jumlahan}.`, cara: jumlahan }),
      isi({ judul: 'Hasil penjualan', tanya: 'Berapa hasil penjualan yang sebenarnya hari ini?', jawab: hasil, satuan: 'Rp', konsep: 'Hasil penjualan = uang di laci − modal kembalian.', langkah: `Kurangkan modal ${rp(modal)} dari jumlah uang di laci.`, cara: `${rp(total)} − ${rp(modal)}` }),
      isi({ judul: 'Selisih kas', tanya: `Buku kas mencatat ${rp(c.buku)}. Berapa uang yang kurang?`, jawab: selisih, satuan: 'Rp', konsep: 'Selisih = angka di buku − uang yang ada.', langkah: `Kurangkan hasil penjualan sebenarnya dari ${rp(c.buku)}.`, cara: `${rp(c.buku)} − ${rp(hasil)}` }),
      ...(grade === 9 ? [isi({ judul: 'Persen selisih', tanya: 'Berapa persen selisih itu dari angka di buku kas?', jawab: (selisih / c.buku) * 100, satuan: '%', konsep: 'Persen selisih = selisih ÷ angka di buku × 100.', langkah: `Bagi selisih dengan ${rp(c.buku)}, lalu kalikan 100.`, cara: `${rp(selisih)} ÷ ${rp(c.buku)} × 100` })] : []),
    ]
  );
}

/* ---------- Bab 4: kotak saran ---------- */

export function generateSurvei(grade: GradeLevel): ChallengeData {
  const [a, b, d, e] = pick(
    grade === 7 ? [[18, 12, 6, 4], [14, 10, 4, 2]] : grade === 8 ? [[21, 15, 9, 5], [26, 22, 8, 4]] : [[40, 28, 20, 12], [58, 44, 30, 18]]
  );
  const semua = a + b + d + e;
  const puas = a + b;
  const target = (semua * 80) / 100;
  return stepped(
    base({
      id: 'coop_survei', category: 'Data', title: 'Isi Kotak Saran', label: 'Bab 4 · Buku Kas yang Hilang', minutes: 10,
      prompt: 'OSIS membagikan angket kepuasan pembeli. Baca sarannya, lalu olah datanya.',
      passage: {
        title: 'Tiga Saran yang Paling Sering Muncul', byline: 'Dirangkum Dimas dari angket',
        paragraphs: [
          '“Pelayanannya ramah, tetapi antrenya lama saat istirahat pertama.”',
          '“Tolong harga ditempel di rak supaya tidak bertanya terus.”',
          '“Aku menunggu sampai bel berbunyi dan tidak sempat membeli.”',
        ],
      },
      chart: { title: 'Jawaban angket kepuasan', unit: 'siswa', bars: [{ label: 'Sangat puas', value: a }, { label: 'Puas', value: b }, { label: 'Cukup', value: d }, { label: 'Kurang', value: e }] },
    }),
    [
      baca('Masalah apa yang disebut oleh lebih dari satu saran?', ['Antrean terlalu lama', 'Harga terlalu mahal', 'Petugas kurang ramah'], 'Saran pertama dan ketiga sama-sama mengeluhkan waktu mengantre.', 'Simpulkan saran'),
      isi({ judul: 'Banyak pengisi angket', tanya: 'Berapa siswa yang mengisi angket?', jawab: semua, satuan: 'siswa', konsep: 'Setiap siswa mengisi satu jawaban, jadi jumlahkan semua batang.', langkah: `Jumlahkan ${a} + ${b} + ${d} + ${e}.`, cara: `${a} + ${b} + ${d} + ${e}` }),
      isi({ judul: 'Persen yang puas', tanya: 'Berapa persen siswa yang menjawab Sangat puas atau Puas?', jawab: (puas / semua) * 100, satuan: '%', konsep: 'Gabungkan dua kelompok itu dulu, lalu bandingkan dengan semua pengisi angket.', langkah: `(${a} + ${b}) ÷ ${semua} × 100.`, cara: `${puas} ÷ ${semua} × 100` }),
      ...(grade === 9 ? [isi({ judul: 'Menuju target', tanya: 'Target bulan depan 80% puas dengan jumlah pengisi yang sama. Berapa siswa lagi yang perlu menjadi puas?', jawab: target - puas, satuan: 'siswa', konsep: 'Hitung dulu berapa siswa yang harus puas agar mencapai 80%.', langkah: `Cari 80% dari ${semua}, lalu kurangi dengan ${puas}.`, cara: `80/100 × ${semua} − ${puas} = ${target} − ${puas}` })] : []),
    ]
  );
}

/* ---------- Bab 5: titik impas pentas ---------- */

export function generateImpas(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [{ tetap: 300000, h: 5000, v: 2000, n: 160, s: 0 }, { tetap: 240000, h: 6000, v: 2000, n: 130, s: 0 }]
      : grade === 8
        ? [{ tetap: 480000, h: 7500, v: 3500, n: 200, s: 0 }, { tetap: 540000, h: 8000, v: 3500, n: 180, s: 0 }]
        : [{ tetap: 750000, h: 8000, v: 3000, n: 260, s: 20 }, { tetap: 900000, h: 10000, v: 4500, n: 200, s: 45 }]
  );
  const beban = (c.tetap * (100 - c.s)) / 100;
  const untung = c.h - c.v;
  const impas = beban / untung;
  return stepped(
    base({
      id: 'coop_impas', category: 'Bilangan', title: 'Tiket Pentas Seni', label: 'Bab 5 · Pesanan OSIS', minutes: 10,
      prompt: 'Koperasi membantu OSIS menghitung berapa tiket yang harus terjual supaya acara tidak rugi.',
      passage: {
        title: 'Rencana Biaya Pentas Seni', byline: 'Dimas, ketua OSIS',
        paragraphs: [
          `Sewa panggung dan pengeras suara ${rp(c.tetap)}. Biaya ini sama saja, banyak atau sedikit yang menonton.`,
          `Setiap penonton mendapat camilan seharga ${rp(c.v)}. Tiketnya kami jual ${rp(c.h)}.`,
          c.s ? `Alumni bersedia menanggung ${c.s}% biaya sewa. Kalau ada keuntungan, uangnya untuk membeli buku perpustakaan.` : 'Kalau ada keuntungan, uangnya untuk membeli buku perpustakaan.',
        ],
      },
    }),
    [
      pick([
        baca('Biaya mana yang tidak berubah berapa pun penontonnya?', ['Sewa panggung dan pengeras suara', 'Camilan penonton', 'Camilan dan sewa panggung'], 'Dimas menulis bahwa biaya sewa sama saja, banyak atau sedikit yang menonton.'),
        baca('Untuk apa keuntungan acara itu?', ['Membeli buku perpustakaan', 'Dibagikan kepada panitia', 'Membayar sewa tahun depan'], 'Kalimat terakhir menyebut keuntungan dipakai membeli buku perpustakaan.'),
      ]),
      ...(c.s ? [isi({ judul: 'Sewa yang ditanggung OSIS', tanya: `Setelah alumni menanggung ${c.s}%, berapa biaya sewa yang tersisa untuk OSIS?`, jawab: beban, satuan: 'Rp', konsep: `Kalau ${c.s}% sudah ditanggung, sisanya ${100 - c.s}%.`, langkah: `Hitung ${100 - c.s}/100 × ${rp(c.tetap)}.`, cara: `${100 - c.s}/100 × ${rp(c.tetap)}` })] : []),
      isi({ judul: 'Sisa dari satu tiket', tanya: 'Setelah membayar camilan, berapa rupiah yang tersisa dari satu tiket?', jawab: untung, satuan: 'Rp', konsep: 'Sisa per tiket = harga tiket − biaya untuk satu penonton.', langkah: `Kurangkan ${rp(c.v)} dari ${rp(c.h)}.`, cara: `${rp(c.h)} − ${rp(c.v)}` }),
      isi({ judul: 'Titik impas', tanya: 'Berapa tiket yang harus terjual agar uangnya pas menutup biaya sewa?', jawab: impas, satuan: 'tiket', konsep: 'Titik impas tercapai saat sisa dari semua tiket sama dengan biaya sewa.', langkah: `Bagi ${rp(beban)} dengan sisa dari satu tiket.`, cara: `${rp(beban)} ÷ ${rp(untung)}` }),
      isi({ judul: 'Keuntungan acara', tanya: `Kalau ${c.n} tiket terjual, berapa keuntungannya?`, jawab: (c.n - impas) * untung, satuan: 'Rp', konsep: 'Tiket setelah titik impas sepenuhnya menjadi keuntungan.', langkah: `Cari kelebihan tiketnya: ${c.n} − ${impas}. Kalikan dengan sisa dari satu tiket.`, cara: `(${c.n} − ${impas}) × ${rp(untung)}` }),
    ]
  );
}

/* ---------- Bab 5: denah stan bazar ---------- */

export function generateStanBazar(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [{ p: 20, l: 12, j: 3, s: 12, sewa: 10000, k: 0 }, { p: 24, l: 10, j: 4, s: 9, sewa: 8000, k: 0 }]
      : grade === 8
        ? [{ p: 24, l: 16, j: 4, s: 16, sewa: 12000, k: 200 }, { p: 30, l: 20, j: 4, s: 20, sewa: 12500, k: 250 }]
        : [{ p: 35, l: 20, j: 4, s: 20, sewa: 12500, k: 250 }, { p: 36, l: 21, j: 4, s: 18, sewa: 17500, k: 300 }]
  );
  const sisa = c.p * (c.l - c.j);
  const stan = sisa / c.s;
  const denahP = c.k ? (c.p * 100) / c.k : 0;
  const denahL = c.k ? (c.l * 100) / c.k : 0;
  const ukuran = c.k ? `Pada denah berskala 1 : ${c.k}, lapangan itu berukuran ${koma(denahP)} cm × ${koma(denahL)} cm.` : `Lapangan itu berukuran ${c.p} m × ${c.l} m.`;
  return stepped(
    base({
      id: 'coop_stan', category: 'Konversi Satuan', title: 'Denah Stan Bazar', label: 'Bab 5 · Pesanan OSIS', minutes: 15,
      prompt: 'Pak RT meminjamkan lapangan untuk bazar Pentas Seni. Hitung berapa stan yang muat.',
      passage: {
        title: 'Izin Pemakaian Lapangan', byline: 'Pak RT',
        paragraphs: [
          `${ukuran} Silakan dipakai mulai pukul 07.00 sampai 15.00.`,
          `Kosongkan jalan selebar ${c.j} m di sepanjang sisi panjang lapangan, supaya ambulans dan mobil pemadam tetap bisa lewat.`,
          `Satu stan memakai tempat ${c.s} m² termasuk jarak antarstan. Sewa per stan ${rp(c.sewa)} untuk kas kebersihan warga.`,
        ],
      },
    }),
    [
      pick([
        baca('Mengapa ada jalan yang harus dikosongkan?', ['Agar kendaraan darurat bisa lewat', 'Agar pembeli bisa berolahraga', 'Agar warga bisa memarkir motor'], 'Pak RT menyebut jalan itu untuk ambulans dan mobil pemadam.'),
        baca('Uang sewa stan dipakai untuk apa?', ['Kas kebersihan warga', 'Hadiah panitia bazar', 'Biaya ambulans'], 'Surat itu menyebut sewa stan untuk kas kebersihan warga.'),
      ]),
      ...(c.k ? [isi({ judul: 'Panjang sebenarnya', tanya: 'Berapa meter panjang lapangan yang sebenarnya?', jawab: c.p, satuan: 'm', konsep: 'Ukuran sebenarnya = ukuran pada denah × skala. Ingat, 100 cm = 1 m.', langkah: `Kalikan ${koma(denahP)} cm dengan ${c.k}, lalu ubah ke meter.`, cara: `${koma(denahP)} × ${c.k} ÷ 100` })] : []),
      isi({ judul: 'Luas untuk stan', tanya: c.k ? `Lebar sebenarnya ${c.l} m. Setelah jalan dikosongkan, berapa luas yang bisa dipakai stan?` : 'Setelah jalan dikosongkan, berapa luas yang bisa dipakai stan?', jawab: sisa, satuan: 'm²', konsep: 'Jalan mengurangi lebar lapangan. Luas persegi panjang = panjang × lebar.', langkah: `Lebar yang tersisa ${c.l} − ${c.j} m. Kalikan dengan panjang ${c.p} m.`, cara: `${c.p} × (${c.l} − ${c.j}) = ${c.p} × ${c.l - c.j}` }),
      isi({ judul: 'Banyak stan', tanya: `Setiap stan memakai ${c.s} m². Berapa stan yang bisa dibuka?`, jawab: stan, satuan: 'stan', konsep: 'Banyak stan = luas yang tersedia ÷ luas satu stan.', langkah: `Bagi ${sisa} dengan ${c.s}.`, cara: `${sisa} ÷ ${c.s}` }),
      isi({ judul: 'Uang sewa', tanya: 'Kalau semua stan terisi, berapa uang sewa untuk kas warga?', jawab: stan * c.sewa, satuan: 'Rp', konsep: 'Uang sewa = banyak stan × sewa satu stan.', langkah: `Kalikan ${stan} dengan ${rp(c.sewa)}.`, cara: `${stan} × ${rp(c.sewa)}` }),
    ]
  );
}

/* ---------- Bab 6: laporan laba rugi ---------- */

export function generateLabaRugi(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [{ jual: 1200000, jasa: 100000, hpp: 900000, listrik: 60000, kemas: 40000 }, { jual: 1450000, jasa: 50000, hpp: 1100000, listrik: 50000, kemas: 30000 }]
      : grade === 8
        ? [{ jual: 1850000, jasa: 150000, hpp: 1380000, listrik: 120000, kemas: 80000 }, { jual: 1500000, jasa: 100000, hpp: 1130000, listrik: 90000, kemas: 60000 }]
        : [{ jual: 2350000, jasa: 150000, hpp: 1745000, listrik: 130000, kemas: 75000 }, { jual: 2225000, jasa: 175000, hpp: 1690000, listrik: 115000, kemas: 85000 }]
  );
  const masuk = c.jual + c.jasa;
  const keluar = c.hpp + c.listrik + c.kemas;
  const shu = masuk - keluar;
  return stepped(
    base({
      id: 'coop_laba_rugi', category: 'Data', title: 'Laporan Satu Semester', label: 'Bab 6 · Hari Pembagian SHU', minutes: 10,
      prompt: 'Sebelum SHU dibagi, besarnya harus dihitung dari catatan satu semester.',
      passage: {
        title: 'Cara Membaca Laporan Koperasi', byline: 'Sari, bendahara',
        paragraphs: [
          'Pendapatan adalah semua uang yang menjadi hak koperasi, dari penjualan maupun jasa titip.',
          'Harga pokok adalah uang yang kita bayarkan untuk membeli barang yang terjual. Bersama biaya listrik dan pengemas, itulah beban koperasi.',
          'Sisa Hasil Usaha atau SHU adalah pendapatan dikurangi semua beban. Simpanan anggota tidak masuk hitungan, karena uang itu titipan milik anggota.',
        ],
      },
      table: { head: ['Pos', 'Jumlah'], rows: [['Penjualan barang', rp(c.jual)], ['Jasa titip', rp(c.jasa)], ['Harga pokok barang', rp(c.hpp)], ['Listrik', rp(c.listrik)], ['Kantong dan pengemas', rp(c.kemas)]] },
    }),
    [
      pick([
        baca('Mengapa simpanan anggota tidak dihitung sebagai pendapatan?', ['Uang itu titipan milik anggota', 'Jumlahnya terlalu kecil', 'Belum dicatat bendahara'], 'Simpanan adalah uang titipan milik anggota, bukan hasil usaha koperasi.'),
        baca('Pos mana yang termasuk beban?', ['Harga pokok barang', 'Jasa titip', 'Penjualan barang'], 'Harga pokok, listrik, dan pengemas adalah beban. Penjualan dan jasa titip adalah pendapatan.'),
      ]),
      isi({ judul: 'Jumlah pendapatan', tanya: 'Berapa seluruh pendapatan koperasi?', jawab: masuk, satuan: 'Rp', konsep: 'Pilih pos yang termasuk pendapatan saja, lalu jumlahkan.', langkah: `Jumlahkan ${rp(c.jual)} dan ${rp(c.jasa)}.`, cara: `${rp(c.jual)} + ${rp(c.jasa)}` }),
      isi({ judul: 'Jumlah beban', tanya: 'Berapa seluruh beban koperasi?', jawab: keluar, satuan: 'Rp', konsep: 'Beban terdiri dari harga pokok, listrik, dan pengemas.', langkah: `Jumlahkan ${rp(c.hpp)}, ${rp(c.listrik)}, dan ${rp(c.kemas)}.`, cara: `${rp(c.hpp)} + ${rp(c.listrik)} + ${rp(c.kemas)}` }),
      isi({ judul: 'SHU semester ini', tanya: 'Berapa SHU koperasi semester ini?', jawab: shu, satuan: 'Rp', konsep: 'SHU = pendapatan − beban.', langkah: `Kurangkan ${rp(keluar)} dari ${rp(masuk)}.`, cara: `${rp(masuk)} − ${rp(keluar)}` }),
      ...(grade >= 8 ? [isi({ judul: 'Persen SHU', tanya: 'Berapa persen SHU itu dari seluruh pendapatan?', jawab: (shu / masuk) * 100, satuan: '%', konsep: 'Persen = bagian ÷ keseluruhan × 100. Keseluruhannya adalah pendapatan.', langkah: `Bagi SHU dengan ${rp(masuk)}, lalu kalikan 100.`, cara: `${rp(shu)} ÷ ${rp(masuk)} × 100` })] : []),
    ]
  );
}

/* ---------- Bab 6: kuorum rapat anggota ---------- */

export function generateKuorum(grade: GradeLevel): ChallengeData {
  const c = pick(
    grade === 7
      ? [{ n: 64, f: [1, 2], h: 48, s: [3, 4] }, { n: 80, f: [1, 2], h: 60, s: [2, 3] }]
      : grade === 8
        ? [{ n: 90, f: [2, 3], h: 72, s: [3, 4] }, { n: 120, f: [2, 3], h: 96, s: [5, 8] }]
        : [{ n: 150, f: [3, 5], h: 120, s: [5, 8] }, { n: 160, f: [5, 8], h: 136, s: [3, 4] }]
  );
  const kuorum = (c.n * c.f[0]) / c.f[1];
  const suara = (c.h * c.s[0]) / c.s[1];
  return stepped(
    base({
      id: 'coop_kuorum', category: 'Proporsi', title: 'Undangan Rapat Anggota', label: 'Bab 6 · Hari Pembagian SHU', minutes: 10,
      prompt: 'Rapat Anggota hanya sah kalau syaratnya terpenuhi. Baca undangannya bersama Bu Nila.',
      passage: {
        title: 'Undangan Rapat Anggota Koperasi', byline: 'Untuk seluruh anggota',
        paragraphs: [
          `Koperasi mengundang ${c.n} anggota pada hari Sabtu pukul 08.00 di aula. Acaranya: laporan pengurus, pembagian SHU, dan rencana semester depan.`,
          `Menurut anggaran dasar koperasi kita, rapat sah bila dihadiri paling sedikit ${c.f[0]}/${c.f[1]} dari seluruh anggota. Kalau kurang, rapat diundur paling lama tujuh hari.`,
          `Keputusan diterima bila disetujui paling sedikit ${c.s[0]}/${c.s[1]} dari anggota yang hadir. Setiap anggota punya satu suara, berapa pun simpanannya.`,
        ],
      },
    }),
    [
      pick([
        baca('Anggota yang simpanannya besar punya berapa suara?', ['Satu suara, sama seperti yang lain', 'Suara sesuai besar simpanan', 'Dua suara'], 'Undangan itu menyebut setiap anggota punya satu suara, berapa pun simpanannya.'),
        baca('Apa yang terjadi kalau yang hadir kurang dari syarat?', ['Rapat diundur paling lama tujuh hari', 'Keputusan diambil pengurus saja', 'SHU tidak jadi dibagikan'], 'Undangan itu menyebut rapat diundur paling lama tujuh hari.'),
      ]),
      isi({ judul: 'Syarat hadir', tanya: 'Paling sedikit berapa anggota yang harus hadir agar rapat sah?', jawab: kuorum, satuan: 'orang', konsep: 'Pecahan dari jumlah: bagi dengan penyebut, lalu kalikan pembilang.', langkah: `Hitung ${c.f[0]}/${c.f[1]} × ${c.n}.`, cara: `${c.n} ÷ ${c.f[1]} × ${c.f[0]}` }),
      isi({ judul: 'Persen kehadiran', tanya: `Ternyata ${c.h} anggota hadir. Berapa persen dari seluruh anggota?`, jawab: (c.h / c.n) * 100, satuan: '%', konsep: 'Persen hadir = yang hadir ÷ seluruh anggota × 100.', langkah: `Bagi ${c.h} dengan ${c.n}, lalu kalikan 100.`, cara: `${c.h} ÷ ${c.n} × 100` }),
      isi({ judul: 'Suara setuju', tanya: 'Paling sedikit berapa suara setuju agar pembagian SHU diterima?', jawab: suara, satuan: 'suara', konsep: 'Syarat suara dihitung dari anggota yang hadir, bukan dari seluruh anggota.', langkah: `Hitung ${c.s[0]}/${c.s[1]} × ${c.h}.`, cara: `${c.h} ÷ ${c.s[1]} × ${c.s[0]}` }),
    ]
  );
}
