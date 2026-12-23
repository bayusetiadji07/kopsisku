import { CharacterId, ChallengeData, ChallengeStep, GradeLevel, NumeracyCategory } from '../types/game';
import { isi, pilih } from './coopChallenges';
import { pick, stepped } from './shopChallenges';
import { formatRupiah as rp } from './storage';

/**
 * Things that happen at a school co-op and have no single right sum. First the
 * pupil works out what is at stake, then chooses what to do about it. What the
 * choice was worth shows at once in part, and in part some days later.
 *
 * The line under each option says what you would do, never how it turns out.
 */
export type Nilai = 'baik' | 'cukup' | 'kurang';

export interface Effects {
  cash?: number;
  /** Customer satisfaction, in stars. */
  mood?: number;
  /** The player's own pocket money. */
  saku?: number;
}

export interface Later extends Effects {
  days: number;
  text: string;
}

export interface Option {
  label: string;
  about: string;
  nilai: Nilai;
  now: Effects;
  /** The answer of whoever is involved. */
  says: string;
  /** What Bu Rahma has to add. */
  rahma: string;
  later: Later;
}

export interface Incident {
  id: string;
  who: { speaker: CharacterId; name: string; role: string };
  challenge: ChallengeData;
  ask: string;
  recap: string;
  options: Option[];
}

interface Scene {
  id: string;
  title: string;
  category: NumeracyCategory;
  who: Incident['who'];
  prompt: string;
  text: { title: string; byline: string; paragraphs: string[] };
  table?: ChallengeData['table'];
  steps: ChallengeStep[];
  ask: string;
  recap: string;
  options: [Option, Option, Option];
}

const scene = (o: Scene): Incident => ({
  id: o.id,
  who: o.who,
  ask: o.ask,
  recap: o.recap,
  options: o.options,
  challenge: stepped(
    {
      id: `sikap_${o.id}`,
      category: o.category,
      stationKind: 'event',
      stationTitle: o.title,
      chapterLabel: 'Kejadian di Koperasi',
      prompt: o.prompt,
      passage: o.text,
      contextData: [],
      table: o.table,
      cashDeltaCorrect: 0,
      cashDeltaWrong: 0,
      satisfactionDeltaCorrect: 0,
      satisfactionDeltaWrong: 0,
    },
    o.steps
  ),
});

const byGrade = <T,>(grade: GradeLevel, seven: T, eight: T, nine: T): T => (grade === 7 ? seven : grade === 8 ? eight : nine);

/* ---------- 1. Kembalian berlebih ---------- */

function kembalianLebih(grade: GradeLevel): Incident {
  const [belanja, bayar] = pick(byGrade(grade, [[32000, 50000], [41000, 50000]], [[63500, 100000], [78500, 100000]], [[127500, 150000], [168500, 200000]]));
  const lebih = pick([2000, 5000]);
  const benar = bayar - belanja;
  return scene({
    id: 'kembalian_lebih',
    title: 'Kembalian yang Terlalu Banyak',
    category: 'Bilangan',
    who: { speaker: 'pak_darto', name: 'Pak Darto', role: 'Pemilik Grosir' },
    prompt: 'Kamu baru membongkar belanjaan dari Pak Darto dan menghitung uang kembaliannya.',
    text: {
      title: 'Nota Grosir Pak Darto',
      byline: 'Terselip di kardus belanja',
      paragraphs: [`Belanja koperasi ${rp(belanja)}. Dibayar ${rp(bayar)}.`, `Uang kembalian di dalam plastik ternyata berjumlah ${rp(benar + lebih)}. Pak Darto sedang ramai pembeli saat menghitungnya.`],
    },
    steps: [
      isi({ judul: 'Kembalian seharusnya', tanya: 'Berapa kembalian yang seharusnya diterima?', jawab: benar, satuan: 'Rp', konsep: 'Kembalian = uang yang dibayar − harga belanja.', langkah: `Kurangkan ${rp(belanja)} dari ${rp(bayar)}.`, cara: `${rp(bayar)} − ${rp(belanja)}` }),
      isi({ judul: 'Kelebihan', tanya: 'Berapa kelebihan uang di plastik itu?', jawab: lebih, satuan: 'Rp', konsep: 'Kelebihan = uang yang diterima − uang yang seharusnya diterima.', langkah: `Kurangi ${rp(benar + lebih)} dengan kembalian yang seharusnya.`, cara: `${rp(benar + lebih)} − ${rp(benar)}` }),
    ],
    ask: 'Apa yang kamu lakukan dengan kelebihannya?',
    recap: `Pak Darto memberi ${rp(lebih)} terlalu banyak dan belum menyadarinya.`,
    options: [
      {
        label: 'Kembalikan hari ini juga', about: `Antar ${rp(lebih)} ke grosir dan tunjukkan notanya.`, nilai: 'baik', now: { mood: 0.05 },
        says: 'Astaga, saya salah hitung! Terima kasih. Jarang ada yang mau kembali untuk urusan begini.',
        rahma: 'Uang itu memang bukan milik koperasi. Kepercayaan pemasok lebih berharga daripada selisih kecil.',
        later: { days: 1, cash: 5000, mood: 0.05, text: 'Pak Darto memberi potongan Rp5.000 karena kejujuranmu.' },
      },
      {
        label: 'Simpan dulu, kembalikan saat belanja lagi', about: 'Masukkan ke laci tanpa memberi kabar.', nilai: 'cukup', now: { cash: lebih },
        says: 'Lho, uang di laci saya kok kurang, ya? Saya hitung ulang dulu.',
        rahma: 'Niatmu baik. Akan lebih baik kalau Pak Darto diberi kabar, supaya ia tidak bingung mencari.',
        later: { days: 2, cash: -lebih, text: `Pak Darto menelepon. Kelebihan ${rp(lebih)} akhirnya kamu kembalikan.` },
      },
      {
        label: 'Masukkan ke kas koperasi', about: 'Anggap keuntungan hari ini.', nilai: 'kurang', now: { cash: lebih },
        says: 'Hari ini uang saya selisih. Mudah-mudahan bukan pegawai saya yang harus mengganti.',
        rahma: 'Kas bertambah, tetapi ada orang yang menanggung ruginya. Coba bayangkan kalau kamu di posisi Pak Darto.',
        later: { days: 2, cash: -lebih, mood: -0.3, text: `Pak Darto mencocokkan nota dan meminta ${rp(lebih)} kembali. Ia kecewa.` },
      },
    ],
  });
}

/* ---------- 2. Uang temuan ---------- */

function uangTemuan(grade: GradeLevel): Incident {
  const a = byGrade(grade, 1, 2, 3);
  const b = pick([2, 3]);
  const c = pick([2, 3, 4]);
  const total = a * 10000 + b * 5000 + c * 2000;
  return scene({
    id: 'uang_temuan',
    title: 'Dompet di Depan Koperasi',
    category: 'Bilangan',
    who: { speaker: 'siswa', name: 'Nadia (7B)', role: 'Siswa' },
    prompt: 'Saat menyapu, kamu menemukan dompet kain kecil di dekat pintu.',
    text: {
      title: 'Isi dompet',
      byline: 'Tidak ada nama pemiliknya',
      paragraphs: [`Ada ${a} lembar uang Rp10.000, ${b} lembar Rp5.000, dan ${c} lembar Rp2.000. Tidak ada kartu pelajar di dalamnya.`],
    },
    steps: [
      isi({ judul: 'Uang di dompet', tanya: 'Berapa seluruh uang di dalam dompet itu?', jawab: total, satuan: 'Rp', konsep: 'Kalikan banyak lembar dengan nilainya, lalu jumlahkan.', langkah: `Hitung ${a} × Rp10.000, ${b} × Rp5.000, dan ${c} × Rp2.000, lalu jumlahkan.`, cara: `${rp(a * 10000)} + ${rp(b * 5000)} + ${rp(c * 2000)}` }),
      pilih('Tulis pengumuman', 'Pengumuman mana yang membantu menemukan pemilik yang sebenarnya?',
        [
          'Ditemukan dompet. Pemiliknya silakan menemui Bu Rahma dan menyebutkan isinya.',
          `Ditemukan dompet berisi ${rp(total)}. Silakan diambil di koperasi.`,
          'Ada barang hilang. Yang merasa, harap datang.',
        ],
        'Pengumuman harus jelas, tetapi menyisakan satu hal yang hanya diketahui pemiliknya.',
        'Tanyakan pada tiap pilihan: apakah orang yang bukan pemilik bisa ikut mengaku?',
        'Kalau isinya tidak ditulis, hanya pemilik asli yang bisa menyebutkannya.'),
    ],
    ask: 'Apa yang kamu lakukan dengan dompet itu?',
    recap: `Isinya ${rp(total)}, dan belum ada yang mencari.`,
    options: [
      {
        label: 'Titipkan ke Bu Rahma dan pasang pengumuman', about: 'Isi dompet dirahasiakan sampai ada yang bisa menyebutkannya.', nilai: 'baik', now: { mood: 0.1 },
        says: 'Kak, tadi ada yang menemukan dompet? Oh, ada pengumumannya. Aku ke Bu Rahma dulu!',
        rahma: 'Kamu menjaga titipan orang dengan cara yang rapi. Itu artinya amanah.',
        later: { days: 1, mood: 0.2, text: 'Nadia menyebut isi dompetnya dengan tepat. Ia berterima kasih kepada koperasi.' },
      },
      {
        label: 'Simpan di laci sambil menunggu', about: 'Kalau ada yang bertanya, baru diberikan.', nilai: 'cukup', now: {},
        says: 'Aku sudah keliling mencari dompetku. Tidak ada yang tahu.',
        rahma: 'Dompetnya aman, tetapi pemiliknya tidak tahu harus mencari ke mana. Kabar juga bagian dari menolong.',
        later: { days: 2, text: 'Nadia baru tahu dompetnya ada di laci koperasi setelah dua hari mencari.' },
      },
      {
        label: 'Pakai untuk jajan bersama teman', about: 'Toh tidak ada namanya.', nilai: 'kurang', now: { saku: total },
        says: 'Dompetku hilang. Itu uang iuran kelas yang kutitipkan sendiri di tas.',
        rahma: 'Tidak ada nama bukan berarti tidak ada pemiliknya. Menurutmu, bagaimana perasaan Nadia sekarang?',
        later: { days: 1, saku: -total, mood: -0.3, text: `Nadia menemukan dompet kosongnya. Kamu mengganti ${rp(total)} dari uang sakumu.` },
      },
    ],
  });
}

/* ---------- 3. Harga teman ---------- */

function hargaTeman(grade: GradeLevel): Incident {
  const [modal, jual, pct] = byGrade(grade, [8000, 10000, 50], [14000, 18000, 40], [16000, 20000, 35]);
  const khusus = (jual * (100 - pct)) / 100;
  const rugi = modal - khusus;
  return scene({
    id: 'harga_teman',
    title: 'Harga Khusus untuk Teman',
    category: 'Persentase',
    who: { speaker: 'siswa', name: 'Fajar', role: 'Teman sebangkumu' },
    prompt: 'Fajar menunggu sampai koperasi sepi, lalu berbisik kepadamu.',
    text: {
      title: 'Permintaan Fajar',
      byline: 'Dibisikkan di meja kasir',
      paragraphs: [`"Kita kan sahabat. Topi itu buat aku diskon ${pct}%, ya? Jangan bilang siapa-siapa."`, `Topi dijual ${rp(jual)}. Koperasi membelinya dari grosir seharga ${rp(modal)}.`],
    },
    steps: [
      isi({ judul: 'Harga khusus', tanya: `Berapa harga topi setelah diskon ${pct}%?`, jawab: khusus, satuan: 'Rp', konsep: 'Harga setelah diskon = harga jual − potongannya.', langkah: `Cari ${pct}% dari ${rp(jual)}, lalu kurangkan.`, cara: `${rp(jual)} − ${rp(jual - khusus)}` }),
      isi({ judul: 'Kerugian koperasi', tanya: 'Kalau dijual semurah itu, berapa koperasi rugi?', jawab: rugi, satuan: 'Rp', konsep: 'Rugi = harga beli − harga jual, bila harga jualnya lebih rendah.', langkah: `Bandingkan harga khusus tadi dengan ${rp(modal)}.`, cara: `${rp(modal)} − ${rp(khusus)}` }),
    ],
    ask: 'Apa jawabanmu kepada Fajar?',
    recap: `Harga khusus itu membuat koperasi rugi ${rp(rugi)}.`,
    options: [
      {
        label: 'Tolak dengan ramah', about: 'Ajak Fajar menunggu promo yang berlaku untuk semua siswa.', nilai: 'baik', now: {},
        says: 'Hmm, benar juga. Kalau aku dapat, yang lain pasti ikut minta. Ya sudah, aku tunggu promonya.',
        rahma: 'Menolak teman memang tidak enak. Kamu tetap adil, dan caramu tidak menyakiti hatinya.',
        later: { days: 1, cash: jual - modal, mood: 0.15, text: `Fajar membeli topi dengan harga biasa dan mengajak temannya. Untung ${rp(jual - modal)} masuk kas.` },
      },
      {
        label: 'Beri harga modal dengan izin Bu Rahma', about: `Fajar membayar ${rp(modal)}, dan alasannya dicatat di buku.`, nilai: 'cukup', now: {},
        says: 'Wah, terima kasih! Lumayan, lebih murah sedikit.',
        rahma: 'Kamu terbuka dan koperasi tidak rugi. Tetapi pembeli lain juga berhak bertanya mengapa mereka tidak dapat.',
        later: { days: 1, mood: -0.05, text: 'Tiga siswa menanyakan harga modal. Kamu harus menjelaskan alasannya satu per satu.' },
      },
      {
        label: 'Beri diam-diam', about: `Terima ${rp(khusus)} dan tidak usah dicatat.`, nilai: 'kurang', now: { cash: -rugi },
        says: 'Asyik! Kamu memang sahabat terbaik. Tenang, rahasia kita aman.',
        rahma: 'Koperasi ini milik semua anggota. Kerugian yang disembunyikan tetap mereka yang menanggung.',
        later: { days: 1, mood: -0.35, text: 'Kabar harga khusus Fajar menyebar. Pembeli lain merasa diperlakukan tidak adil.' },
      },
    ],
  });
}

/* ---------- 4. Barang dikembalikan ---------- */

function barangRusak(grade: GradeLevel): Incident {
  const batas = byGrade(grade, 3, 5, 7);
  const boleh = Math.random() < 0.5;
  const beli = 3 + Math.floor(Math.random() * 12);
  const lama = boleh ? batas - pick([0, 1]) : batas + pick([1, 2, 4]);
  const harga = 6000;
  const who = { speaker: 'siswa' as const, name: 'Citra (8C)', role: 'Pembeli' };
  const text = {
    title: 'Aturan tukar barang',
    byline: 'Ditempel di dinding koperasi',
    paragraphs: [
      `Barang yang rusak sejak dibeli boleh ditukar paling lambat ${batas} hari setelah tanggal nota. Nota harus dibawa.`,
      `Citra membawa pulpen gel yang tidak bisa menulis. Tanggal di notanya ${beli} Oktober. Hari ini tanggal ${beli + lama} Oktober.`,
    ],
  };
  const steps = [
    isi({ judul: 'Lama sejak dibeli', tanya: 'Sudah berapa hari sejak pulpen itu dibeli?', jawab: lama, satuan: 'hari', konsep: 'Selisih hari = tanggal hari ini − tanggal nota.', langkah: `Kurangkan ${beli} dari ${beli + lama}.`, cara: `${beli + lama} − ${beli}` }),
    pilih('Cocokkan aturan', 'Menurut aturan di dinding, bolehkah pulpen itu ditukar?',
      boleh
        ? ['Boleh, karena belum lewat batas dan notanya ada', 'Tidak boleh, karena sudah lewat batas', 'Tidak boleh, karena pulpen bukan barang rusak']
        : ['Tidak boleh, karena sudah lewat batas', 'Boleh, karena belum lewat batas dan notanya ada', 'Boleh, asalkan Citra membeli barang lain'],
      'Aturan itu punya syarat waktu. Bandingkan lama harinya dengan batasnya.',
      `Batasnya ${batas} hari. Lihat lagi hasil hitunganmu.`,
      `Sudah ${lama} hari, sedangkan batasnya ${batas} hari.`),
  ];
  const common = { id: 'barang_rusak', title: 'Pulpen yang Tidak Bisa Menulis', category: 'Bilangan' as const, who, text, steps, prompt: 'Citra datang dengan wajah kesal dan meletakkan pulpen di meja.', ask: 'Bagaimana kamu melayani Citra?' };
  if (boleh)
    return scene({
      ...common,
      recap: 'Masih dalam batas waktu, dan notanya lengkap.',
      options: [
        {
          label: 'Tukar dengan yang baru', about: 'Minta maaf, lalu catat barang rusaknya untuk pemasok.', nilai: 'baik', now: { cash: -harga, mood: 0.15 },
          says: 'Terima kasih, Kak. Aku kira bakal dimarahi.',
          rahma: 'Aturan dibuat supaya pembeli tenang. Kamu menepatinya tanpa mempersulit.',
          later: { days: 1, cash: harga, mood: 0.05, text: `Pemasok mengganti pulpen rusak itu. ${rp(harga)} kembali ke kas.` },
        },
        {
          label: 'Kembalikan separuh uangnya', about: 'Supaya koperasi tidak menanggung semuanya.', nilai: 'cukup', now: { cash: -harga / 2 },
          says: 'Kok separuh? Di aturannya kan boleh ditukar.',
          rahma: 'Citra memenuhi semua syarat, jadi haknya penuh. Baca lagi aturannya bersama pembeli kalau ragu.',
          later: { days: 1, mood: -0.1, text: 'Citra bertanya kepada Bu Rahma mengapa aturan tukar barang tidak diikuti.' },
        },
        {
          label: 'Tolak, barang sudah dibeli', about: 'Katakan pulpennya mungkin rusak karena dipakai.', nilai: 'kurang', now: { mood: -0.15 },
          says: 'Padahal aturannya kalian sendiri yang menempel.',
          rahma: 'Aturan yang tidak ditepati membuat orang enggan percaya. Apa gunanya ditempel di dinding?',
          later: { days: 1, mood: -0.25, text: 'Citra menulis keluhannya di mading. Beberapa siswa ragu berbelanja.' },
        },
      ],
    });
  return scene({
    ...common,
    recap: `Batasnya ${batas} hari, dan pulpen itu sudah dibeli ${lama} hari yang lalu.`,
    options: [
      {
        label: 'Jelaskan aturannya, lalu bantu periksa', about: 'Tunjukkan tanggal nota dan coba pulpennya bersama.', nilai: 'baik', now: { mood: 0.1 },
        says: 'Oh, sudah lewat, ya. Terima kasih sudah dibantu mencoba.',
        rahma: 'Kamu tegas pada aturan dan tetap ramah pada orangnya. Dua-duanya bisa berjalan bersama.',
        later: { days: 1, mood: 0.1, text: 'Pulpen Citra ternyata hanya macet, dan sekarang bisa dipakai lagi.' },
      },
      {
        label: 'Tukar saja kali ini', about: 'Kasihan, lagi pula hanya satu pulpen.', nilai: 'cukup', now: { cash: -harga, mood: 0.05 },
        says: 'Wah, boleh? Terima kasih, Kak!',
        rahma: 'Kamu murah hati. Tetapi kalau aturan dilonggarkan untuk satu orang, yang lain berhak meminta juga.',
        later: { days: 1, cash: -harga, text: `Pembeli lain ikut menukar barang lama. Kas berkurang ${rp(harga)} lagi.` },
      },
      {
        label: 'Tolak sambil menyindir', about: '"Makanya, baca aturan dulu."', nilai: 'kurang', now: { mood: -0.2 },
        says: 'Aku kan cuma bertanya, Kak.',
        rahma: 'Keputusanmu sesuai aturan, tetapi kata-katamu melukai. Cara menyampaikan juga bagian dari pelayanan.',
        later: { days: 1, mood: -0.2, text: 'Citra dan teman-temannya memilih jajan di luar sekolah hari ini.' },
      },
    ],
  });
}

/* ---------- 5. Label harga salah ---------- */

function labelSalah(grade: GradeLevel): Incident {
  const [rak, kasir, n] = byGrade(grade, [3000, 3500, 6], [4000, 4500, 12], [4500, 5500, 14]);
  const beda = kasir - rak;
  const semua = beda * n;
  return scene({
    id: 'label_salah',
    title: 'Label dan Kasir Tidak Sama',
    category: 'Bilangan',
    who: { speaker: 'sari', name: 'Sari', role: 'Teman Piket' },
    prompt: 'Sari memanggilmu ke rak camilan dengan wajah cemas.',
    text: {
      title: 'Temuan Sari',
      byline: 'Dicatat di buku piket',
      paragraphs: [`Label roti di rak tertulis ${rp(rak)}, tetapi di kasir kita menagih ${rp(kasir)}. Sejak pagi sudah ${n} roti terjual, satu untuk tiap pembeli. Nama pembelinya ada di buku.`],
    },
    steps: [
      isi({ judul: 'Selisih satu roti', tanya: 'Berapa kelebihan yang dibayar tiap pembeli?', jawab: beda, satuan: 'Rp', konsep: 'Selisih = harga di kasir − harga di label.', langkah: `Kurangkan ${rp(rak)} dari ${rp(kasir)}.`, cara: `${rp(kasir)} − ${rp(rak)}` }),
      isi({ judul: 'Selisih seluruhnya', tanya: 'Berapa kelebihan bayar dari semua pembeli?', jawab: semua, satuan: 'Rp', konsep: 'Kalikan selisih satu roti dengan banyaknya roti yang terjual.', langkah: `Kalikan selisih tadi dengan ${n}.`, cara: `${n} × ${rp(beda)}` }),
    ],
    ask: 'Apa yang kalian lakukan?',
    recap: `${n} pembeli membayar lebih, seluruhnya ${rp(semua)}.`,
    options: [
      {
        label: 'Umumkan dan kembalikan selisihnya', about: `Panggil pembeli di buku satu per satu dan bagikan ${rp(semua)}.`, nilai: 'baik', now: { cash: -semua, mood: 0.2 },
        says: 'Aku yang memanggil namanya, kamu yang membagikan uangnya, ya. Lega rasanya.',
        rahma: 'Mengakui salah itu berat, tetapi pembeli jadi tahu kalian bisa dipercaya.',
        later: { days: 1, cash: semua + 2000, mood: 0.1, text: `Pembeli kemarin datang lagi membawa teman. Untung ${rp(semua + 2000)} masuk kas.` },
      },
      {
        label: 'Betulkan labelnya mulai sekarang', about: 'Yang sudah terjual dibiarkan.', nilai: 'cukup', now: {},
        says: 'Labelnya sudah kuganti. Tapi yang tadi pagi bagaimana, ya?',
        rahma: 'Kesalahan berikutnya sudah dicegah. Kesalahan yang sudah terjadi masih menunggu diselesaikan.',
        later: { days: 1, cash: -beda, mood: -0.1, text: `Seorang pembeli membawa notanya. Kamu mengembalikan ${rp(beda)} sambil meminta maaf.` },
      },
      {
        label: 'Diamkan saja', about: 'Selisihnya kecil dan menambah laba.', nilai: 'kurang', now: {},
        says: 'Aku jadi tidak enak hati kalau mereka bertanya.',
        rahma: 'Kecil bagi kas, tetapi bagi pembeli ini soal kejujuran. Apa yang akan kamu jawab kalau ditanya?',
        later: { days: 2, cash: -semua, mood: -0.4, text: `Foto label dan nota beredar di grup kelas. ${rp(semua)} dikembalikan, dan kepercayaan turun.` },
      },
    ],
  });
}

/* ---------- 6. Menyerobot antrean ---------- */

function serobotAntrean(grade: GradeLevel): Incident {
  const [orang, menit, sisa] = byGrade(grade, [5, 2, 15], [6, 2, 15], [8, 1.5, 15]);
  const tunggu = orang * menit;
  return scene({
    id: 'serobot_antrean',
    title: 'Kakak Kelas di Depan Antrean',
    category: 'Bilangan',
    who: { speaker: 'siswa', name: 'Raka (9A)', role: 'Kakak Kelas' },
    prompt: 'Antrean sedang panjang ketika Raka langsung maju ke meja kasir.',
    text: {
      title: 'Di meja kasir',
      byline: 'Jam istirahat',
      paragraphs: [`"Aku duluan, ya. Cuma beli satu," kata Raka. Di belakangnya ada ${orang} siswa yang sudah menunggu.`, `Melayani satu orang rata-rata perlu ${`${menit}`.replace('.', ',')} menit. Istirahat tersisa ${sisa} menit.`],
    },
    steps: [
      isi({ judul: 'Waktu melayani', tanya: `Berapa menit untuk melayani ${orang} siswa yang antre?`, jawab: tunggu, satuan: 'menit', konsep: 'Waktu seluruhnya = banyak orang × waktu tiap orang.', langkah: `Kalikan ${orang} dengan ${`${menit}`.replace('.', ',')}.`, cara: `${orang} × ${`${menit}`.replace('.', ',')}` }),
      isi({ judul: 'Sisa istirahat', tanya: 'Kalau Raka ikut antre di belakang, berapa menit istirahat yang tersisa saat gilirannya tiba?', jawab: sisa - tunggu, satuan: 'menit', konsep: 'Kurangkan waktu melayani dari sisa istirahat.', langkah: `Sisa istirahat ${sisa} menit. Kurangi dengan waktu melayani tadi.`, cara: `${sisa} − ${tunggu}` }),
    ],
    ask: 'Apa yang kamu katakan kepada Raka?',
    recap: `Kalau antre, giliran Raka tiba ${tunggu} menit lagi, sebelum istirahat habis.`,
    options: [
      {
        label: 'Minta antre dengan sopan', about: `"Kak, antre dulu, ya. Kira-kira ${tunggu} menit lagi, masih sempat."`, nilai: 'baik', now: { mood: 0.2 },
        says: 'Oh, masih sempat, ya? Oke, aku ke belakang.',
        rahma: 'Kamu tidak hanya melarang, tetapi memberi alasan dengan angka. Orang lebih mudah menerima.',
        later: { days: 1, mood: 0.1, text: 'Raka ikut mengatur antrean adik kelas. Istirahat berjalan tertib.' },
      },
      {
        label: 'Tanyakan kepada yang antre', about: '"Teman-teman, boleh tidak Kak Raka duluan?"', nilai: 'cukup', now: {},
        says: 'Yang di depan bilang boleh, tapi yang di belakang diam saja. Ya sudah, aku beli, ya.',
        rahma: 'Kamu melibatkan mereka, itu bagus. Tetapi adik kelas sering tidak berani bilang tidak.',
        later: { days: 1, mood: -0.05, text: 'Seorang adik kelas mengaku kemarin sebenarnya keberatan antreannya didahului.' },
      },
      {
        label: 'Layani Raka dulu', about: 'Supaya cepat selesai dan tidak ribut.', nilai: 'kurang', now: { mood: -0.2 },
        says: 'Nah, begitu dong. Besok aku ke sini lagi.',
        rahma: 'Satu orang senang, tetapi yang lain melihat bahwa antre dengan tertib tidak ada gunanya.',
        later: { days: 1, mood: -0.2, text: 'Hari ini tiga orang ikut menyerobot. Antrean jadi berebut.' },
      },
    ],
  });
}

/* ---------- 7. Catatan kas selisih ---------- */

function kasSelisih(grade: GradeLevel): Incident {
  const [awal, masuk, keluar, kurang] = byGrade(grade, [50000, 84000, 30000, 6000], [75000, 128500, 46000, 7500], [120000, 237500, 88500, 9500]);
  const harus = awal + masuk - keluar;
  return scene({
    id: 'kas_selisih',
    title: 'Laci Tono Kurang',
    category: 'Data',
    who: { speaker: 'siswa', name: 'Tono (7B)', role: 'Petugas Piket' },
    prompt: 'Piket hampir selesai. Tono menghitung laci berkali-kali dengan panik.',
    text: {
      title: 'Kata Tono',
      byline: 'Di samping laci kasir',
      paragraphs: [`"Uang di laci cuma ${rp(harus - kurang)}. Tolong ubah saja angkanya di buku, nanti aku dimarahi."`],
    },
    table: { head: ['Buku kas hari ini', 'Jumlah'], rows: [['Uang awal', rp(awal)], ['Uang masuk', rp(masuk)], ['Uang keluar', rp(keluar)]] },
    steps: [
      isi({ judul: 'Uang seharusnya', tanya: 'Menurut buku kas, berapa uang yang seharusnya ada di laci?', jawab: harus, satuan: 'Rp', konsep: 'Uang seharusnya = uang awal + uang masuk − uang keluar.', langkah: `Jumlahkan ${rp(awal)} dan ${rp(masuk)}, lalu kurangi ${rp(keluar)}.`, cara: `${rp(awal)} + ${rp(masuk)} − ${rp(keluar)}` }),
      isi({ judul: 'Selisih kas', tanya: 'Berapa kurangnya uang di laci?', jawab: kurang, satuan: 'Rp', konsep: 'Selisih = uang seharusnya − uang yang benar-benar ada.', langkah: `Kurangi uang seharusnya dengan ${rp(harus - kurang)}.`, cara: `${rp(harus)} − ${rp(harus - kurang)}` }),
    ],
    ask: 'Apa jawabanmu kepada Tono?',
    recap: `Laci kurang ${rp(kurang)}, dan Tono takut melapor.`,
    options: [
      {
        label: 'Periksa ulang bersama, lalu lapor apa adanya', about: 'Cocokkan nota satu per satu dan tulis selisihnya di buku.', nilai: 'baik', now: { cash: -kurang, mood: 0.05 },
        says: 'Kamu mau menemani? Kalau begitu aku berani bilang ke Bu Rahma.',
        rahma: 'Terima kasih sudah jujur. Kesalahan yang dilaporkan bisa dicari, yang disembunyikan tidak.',
        later: { days: 1, cash: kurang, mood: 0.1, text: `Selisihnya ketemu: uang ${rp(kurang)} terselip di bawah laci. Kas cocok lagi, dan Tono lega.` },
      },
      {
        label: 'Tutup dengan uang sakumu', about: 'Supaya Tono tidak takut lagi.', nilai: 'cukup', now: { saku: -kurang },
        says: 'Kamu baik sekali. Aku janji lebih hati-hati.',
        rahma: 'Kamu setia kawan. Tetapi penyebab selisihnya belum ditemukan, jadi bisa terulang.',
        later: { days: 2, text: 'Laci selisih lagi. Kali ini Tono mengajakmu memeriksa notanya dari awal.' },
      },
      {
        label: 'Ubah angka di buku', about: 'Hapus sedikit supaya cocok dengan isi laci.', nilai: 'kurang', now: {},
        says: 'Fyuh, aman. Jangan bilang siapa-siapa, ya.',
        rahma: 'Buku kas itu janji kita kepada semua anggota. Kalau angkanya bisa diubah, apa yang masih bisa dipercaya?',
        later: { days: 2, cash: -kurang, mood: -0.3, text: `Bu Rahma menemukan bekas hapusan di buku kas. ${rp(kurang)} harus diganti dari laba koperasi.` },
      },
    ],
  });
}

/* ---------- 8. Kabar yang belum tentu benar ---------- */

function kabarBohong(grade: GradeLevel): Incident {
  const [siswa, sakit] = byGrade(grade, [200, 10], [240, 12], [240, 6]);
  const pct = (sakit / siswa) * 100;
  return scene({
    id: 'kabar_bohong',
    title: 'Pesan Berantai tentang Roti',
    category: 'Persentase',
    who: { speaker: 'dimas', name: 'Dimas', role: 'Ketua OSIS' },
    prompt: 'Dimas menunjukkan pesan yang sedang ramai di grup kelas.',
    text: {
      title: 'AWAS!!! Sebarkan ke semua!!!',
      byline: 'Diteruskan berkali-kali, tanpa nama penulis',
      paragraphs: [
        '"SEPARUH siswa SAKIT PERUT gara-gara roti koperasi! Jangan beli lagi! Info dari teman yang bisa dipercaya!"',
        `Catatan UKS hari ini: dari ${siswa} siswa, ada ${sakit} yang sakit perut. Penyebabnya belum diketahui.`,
      ],
    },
    steps: [
      isi({ judul: 'Siswa yang sakit perut', tanya: 'Menurut catatan UKS, berapa persen siswa yang sakit perut?', jawab: pct, satuan: '%', konsep: 'Persen = bagian ÷ keseluruhan × 100.', langkah: `Hitung ${sakit} ÷ ${siswa}, lalu kalikan 100.`, cara: `${sakit} ÷ ${siswa} × 100` }),
      pilih('Nilai pesannya', 'Mengapa pesan berantai itu belum bisa dipercaya?',
        ['Angkanya berbeda dari catatan UKS dan sumbernya tidak jelas', 'Karena ditulis dengan huruf besar', 'Karena roti koperasi selalu enak'],
        'Periksa dua hal: dari mana kabarnya, dan apakah angkanya cocok dengan data.',
        'Bandingkan kata "separuh" dengan persen yang baru kamu hitung. Lihat juga siapa penulisnya.',
        `"Separuh" berarti 50%, padahal catatan UKS jauh lebih kecil, dan penulis pesannya tidak disebut.`),
    ],
    ask: 'Bagaimana koperasi menanggapinya?',
    recap: 'Pesannya tidak cocok dengan data, tetapi penyebab sakitnya juga belum diketahui.',
    options: [
      {
        label: 'Periksa rotinya, lalu jawab dengan data', about: 'Cek tanggal kedaluwarsa dan pasang catatan UKS di papan.', nilai: 'baik', now: { mood: 0.1 },
        says: 'Bagus. Aku bantu menyebarkan hasil pemeriksaannya di grup.',
        rahma: 'Kamu memeriksa dulu sebelum menjawab. Itu melindungi pembeli sekaligus koperasi.',
        later: { days: 1, cash: 5000, mood: 0.15, text: 'Rotinya terbukti aman, dan pesan itu dihapus pengirimnya. Penjualan roti naik Rp5.000.' },
      },
      {
        label: 'Diamkan, nanti juga reda', about: 'Tetap berjualan seperti biasa.', nilai: 'cukup', now: {},
        says: 'Hmm, di grup malah makin ramai. Banyak yang menunggu jawaban kita.',
        rahma: 'Tidak ikut menyebarkan itu sudah baik. Tetapi pembeli yang khawatir juga perlu penjelasan.',
        later: { days: 1, cash: -4000, mood: -0.1, text: 'Roti tidak laku karena pembeli masih ragu. Koperasi rugi Rp4.000.' },
      },
      {
        label: 'Balas dengan marah', about: 'Tuduh kelas lain sengaja menjatuhkan koperasi.', nilai: 'kurang', now: { mood: -0.2 },
        says: 'Waduh, sekarang malah jadi ribut antarkelas.',
        rahma: 'Kamu menuduh tanpa bukti, sama seperti pesan itu. Apa yang membuat jawabanmu lebih bisa dipercaya?',
        later: { days: 1, cash: -4000, mood: -0.2, text: 'Grup kelas masih bertengkar, dan roti tidak laku. Koperasi rugi Rp4.000.' },
      },
    ],
  });
}

export const INCIDENTS: Record<string, (grade: GradeLevel) => Incident> = {
  kembalian_lebih: kembalianLebih,
  uang_temuan: uangTemuan,
  harga_teman: hargaTeman,
  barang_rusak: barangRusak,
  label_salah: labelSalah,
  serobot_antrean: serobotAntrean,
  kas_selisih: kasSelisih,
  kabar_bohong: kabarBohong,
};
export const INCIDENT_IDS = Object.keys(INCIDENTS);
export const NILAI_SCORE: Record<Nilai, number> = { baik: 30, cukup: 10, kurang: 0 };
