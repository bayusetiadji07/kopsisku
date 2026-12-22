import { ChallengeData, ChallengeStep, GradeLevel, NumeracyCategory } from '../types/game';
import { isi, pilih } from './coopChallenges';
import { baca, base } from './habitChallenges';
import { pick, shuffled, stepped } from './shopChallenges';
import { formatRupiah as rp } from './storage';

/**
 * Favours the neighbours ask for. Everyday sums from their own trade: a meter
 * reading, a crate of fruit, a league table. None of them repeats a story job.
 */

const tugas = (
  o: { id: string; category: NumeracyCategory; title: string; prompt: string; passage: NonNullable<ChallengeData['passage']>; minutes?: number } & Pick<ChallengeData, 'table' | 'chart'>,
  steps: ChallengeStep[]
) => stepped(base({ ...o, id: `bonus_${o.id}`, label: 'Misi Bonus', minutes: o.minutes ?? 10 }), steps);

const byGrade = <T,>(grade: GradeLevel, a: T[], b: T[], c: T[]) => pick(grade === 7 ? a : grade === 8 ? b : c);

/** Ibu: a shop receipt with one line added up wrong. */
export function generateStruk(grade: GradeLevel): ChallengeData {
  const barang: [string, number, number][] = byGrade(
    grade,
    [[['Beras', 3, 14000], ['Telur', 2, 28000], ['Gula', 2, 17000]], [['Beras', 4, 13000], ['Minyak', 2, 18000], ['Tepung', 3, 11000]]],
    [[['Beras', 5, 13500], ['Telur', 3, 27500], ['Minyak', 2, 18500], ['Gula', 3, 16500]]],
    [[['Beras', 6, 13750], ['Telur', 3, 28500], ['Minyak', 4, 17250], ['Tepung', 5, 11800]]]
  );
  const salah = Math.floor(Math.random() * barang.length);
  const lebih = pick([3000, 4000, 6000]);
  const benar = barang.reduce((n, [, q, h]) => n + q * h, 0);
  const [nama, q, h] = barang[salah];
  const dibayar = benar + lebih;
  return tugas(
    {
      id: 'struk', category: 'Bilangan', title: 'Struk Belanja Ibu',
      prompt: 'Ibu merasa belanjaannya kemahalan. Periksa struknya baris demi baris.',
      passage: {
        title: 'Pesan Ibu', byline: 'Ditempel di pintu kulkas',
        paragraphs: ['Nak, tadi Ibu belanja terburu-buru karena mau hujan. Uangnya sudah dibayar semua.', 'Tolong cek struknya. Kalau ada yang keliru, kita bicarakan baik-baik dengan penjualnya. Siapa tahu ia hanya salah hitung.'],
      },
      table: { head: ['Barang', 'Banyak', 'Harga', 'Jumlah'], rows: barang.map(([n, k, p], i) => [n, `${k}`, rp(p), rp(k * p + (i === salah ? lebih : 0))]) },
    },
    [
      baca('Apa sikap yang diminta Ibu kalau struknya keliru?', ['Membicarakannya baik-baik', 'Meminta uang ganti dua kali lipat', 'Tidak belanja di sana lagi'], 'Ibu meminta kekeliruan dibicarakan baik-baik karena penjual mungkin hanya salah hitung.'),
      pilih('Baris yang keliru', 'Baris barang mana yang jumlahnya salah?', [nama, ...barang.filter((_, i) => i !== salah).map(([n]) => n)] as [string, string, ...string[]], 'Jumlah tiap baris = banyak × harga.', 'Kalikan banyak dan harga di setiap baris, lalu bandingkan dengan kolom Jumlah.', `${nama}: ${q} × ${rp(h)} = ${rp(q * h)}, padahal di struk tertulis ${rp(q * h + lebih)}.`),
      isi({ judul: 'Total yang benar', tanya: 'Berapa total belanja yang benar?', jawab: benar, satuan: 'Rp', konsep: 'Jumlahkan hasil kali setiap baris yang sudah kamu betulkan.', langkah: `Hitung ${barang.map(([, k, p]) => `${k} × ${rp(p)}`).join(' + ')}.`, cara: barang.map(([, k, p]) => rp(k * p)).join(' + ') }),
      isi({ judul: 'Uang yang kembali', tanya: `Ibu telanjur membayar ${rp(dibayar)}. Berapa uang yang seharusnya kembali?`, jawab: lebih, satuan: 'Rp', konsep: 'Kelebihan bayar = uang yang dibayar − total yang benar.', langkah: `Kurangkan total yang benar dari ${rp(dibayar)}.`, cara: `${rp(dibayar)} − ${rp(benar)}` }),
    ]
  );
}

/** Pak Budi: late fines, with days that do not count. */
export function generateDendaBuku(grade: GradeLevel): ChallengeData {
  const c = byGrade(grade, [{ a: 3, k: 15, m: 1, d: 500, b: 2, pot: 0 }, { a: 4, k: 17, m: 1, d: 500, b: 3, pot: 0 }], [{ a: 5, k: 24, m: 2, d: 500, b: 3, pot: 50 }, { a: 2, k: 19, m: 2, d: 750, b: 4, pot: 50 }], [{ a: 1, k: 27, m: 3, d: 500, b: 5, pot: 40 }, { a: 3, k: 26, m: 2, d: 750, b: 4, pot: 30 }]);
  const batas = c.a + 7;
  const telat = c.k - batas - c.m;
  const denda = telat * c.d * c.b;
  return tugas(
    {
      id: 'denda', category: 'Bilangan', title: 'Buku yang Terlambat Kembali',
      prompt: 'Seorang adik kelas takut mengembalikan buku karena terlambat. Hitung dendanya dengan benar.',
      passage: {
        title: 'Aturan Peminjaman Perpustakaan', byline: 'Pak Budi',
        paragraphs: [
          'Buku dipinjam paling lama 7 hari. Setelah itu dikenai denda untuk setiap buku dan setiap hari terlambat. Hari Minggu tidak dihitung.',
          `Denda ${rp(c.d)} per buku per hari. ${c.pot ? `Peminjam yang mau membantu merapikan rak mendapat potongan ${c.pot}%.` : 'Uang denda dipakai membeli sampul buku.'}`,
          `Catatan: Rafi meminjam ${c.b} buku pada tanggal ${c.a} dan mengembalikannya tanggal ${c.k} bulan yang sama. Selama terlambat ada ${c.m} hari Minggu.`,
        ],
      },
    },
    [
      baca('Hari apa yang tidak ikut dihitung sebagai hari terlambat?', ['Hari Minggu', 'Hari Sabtu', 'Hari pertama terlambat'], 'Aturan itu menyebut hari Minggu tidak dihitung.'),
      isi({ judul: 'Hari terlambat', tanya: 'Berapa hari keterlambatan yang dikenai denda?', jawab: telat, satuan: 'hari', konsep: 'Cari batas pengembalian dulu: tanggal pinjam ditambah 7. Sisanya hari terlambat, dikurangi hari Minggu.', langkah: `Batasnya tanggal ${c.a} + 7. Hitung hari dari batas itu sampai tanggal ${c.k}, lalu kurangi ${c.m}.`, cara: `${c.k} − ${batas} − ${c.m}` }),
      isi({ judul: 'Denda semua buku', tanya: `Berapa denda untuk ${c.b} buku?`, jawab: denda, satuan: 'Rp', konsep: 'Denda = hari terlambat × denda per hari × banyak buku.', langkah: `Kalikan ${telat} × ${rp(c.d)} × ${c.b}.`, cara: `${telat} × ${rp(c.d)} × ${c.b}` }),
      ...(c.pot
        ? [isi({ judul: 'Denda setelah potongan', tanya: `Rafi mau membantu merapikan rak dan mendapat potongan ${c.pot}%. Berapa yang harus dibayar?`, jawab: (denda * (100 - c.pot)) / 100, satuan: 'Rp', konsep: `Potongan ${c.pot}% berarti yang dibayar ${100 - c.pot}%.`, langkah: `Hitung ${100 - c.pot}/100 dari denda semula.`, cara: `${100 - c.pot}/100 × ${rp(denda)}` })]
        : [isi({ judul: 'Uang kembalian', tanya: 'Rafi membayar dengan selembar Rp20.000. Berapa kembaliannya?', jawab: 20000 - denda, satuan: 'Rp', konsep: 'Kembalian = uang yang diberikan − denda.', langkah: `Kurangkan denda dari ${rp(20000)}.`, cara: `${rp(20000)} − ${rp(denda)}` })]),
    ]
  );
}

/** Pak Joko: a volleyball league table. */
export function generateKlasemen(grade: GradeLevel): ChallengeData {
  const tim = byGrade(
    grade,
    [[['8A', 4, 1, 1], ['7C', 3, 2, 1], ['9B', 2, 1, 3]], [['9A', 5, 0, 1], ['8B', 3, 3, 0], ['7A', 1, 2, 3]]],
    [[['8A', 5, 2, 1], ['7C', 4, 3, 1], ['9B', 4, 1, 3]], [['9A', 6, 0, 2], ['8B', 4, 4, 0], ['7A', 2, 3, 3]]],
    [[['8A', 6, 3, 1], ['7C', 5, 4, 1], ['9B', 5, 2, 3]], [['9A', 7, 1, 2], ['8B', 6, 3, 1], ['7A', 4, 2, 4]]]
  ) as [string, number, number, number][];
  const poin = tim.map(([, m, s]) => m * 3 + s);
  const main = tim[0][1] + tim[0][2] + tim[0][3];
  const jarak = poin[0] - poin[1];
  return tugas(
    {
      id: 'klasemen', category: 'Data', title: 'Klasemen Voli Antarkelas',
      prompt: 'Pak Joko kehilangan kolom poinnya. Isi lagi dari catatan pertandingan.',
      passage: {
        title: 'Peraturan Liga Voli Sekolah', byline: 'Pak Joko, guru PJOK',
        paragraphs: ['Menang mendapat 3 poin, seri 1 poin, dan kalah 0 poin.', 'Kalau dua kelas punya poin sama, urutannya ditentukan oleh nilai kerja sama dan sportivitas, bukan oleh banyak skor.', 'Juara liga menjadi wakil sekolah pada pertandingan tingkat kecamatan.'],
      },
      table: { head: ['Kelas', 'Menang', 'Seri', 'Kalah'], rows: tim.map((t) => t.map(String)) },
    },
    [
      baca('Kalau poin dua kelas sama, apa yang menentukan urutannya?', ['Nilai kerja sama dan sportivitas', 'Banyak skor yang dicetak', 'Undian oleh panitia'], 'Peraturan itu menyebut kerja sama dan sportivitas sebagai penentu.'),
      isi({ judul: `Poin kelas ${tim[0][0]}`, tanya: `Berapa poin kelas ${tim[0][0]}?`, jawab: poin[0], satuan: 'poin', konsep: 'Poin = menang × 3 + seri × 1.', langkah: `Hitung ${tim[0][1]} × 3 + ${tim[0][2]} × 1.`, cara: `${tim[0][1]} × 3 + ${tim[0][2]}` }),
      isi({ judul: `Poin kelas ${tim[1][0]}`, tanya: `Berapa poin kelas ${tim[1][0]}?`, jawab: poin[1], satuan: 'poin', konsep: 'Caranya sama: menang × 3 + seri × 1.', langkah: `Hitung ${tim[1][1]} × 3 + ${tim[1][2]} × 1.`, cara: `${tim[1][1]} × 3 + ${tim[1][2]}` }),
      ...(grade >= 8
        ? [isi({ judul: 'Persen kemenangan', tanya: `Dari ${main} pertandingan, berapa persen yang dimenangkan kelas ${tim[0][0]}?`, jawab: (tim[0][1] / main) * 100, satuan: '%', konsep: 'Persen menang = banyak menang ÷ banyak pertandingan × 100.', langkah: `Bagi ${tim[0][1]} dengan ${main}, lalu kalikan 100.`, cara: `${tim[0][1]} ÷ ${main} × 100` })]
        : []),
      pilih('Siapa di puncak?', 'Pernyataan mana yang sesuai dengan klasemen itu?', [`Kelas ${tim[0][0]} unggul ${jarak} poin dari kelas ${tim[1][0]}`, `Kelas ${tim[1][0]} unggul ${jarak} poin dari kelas ${tim[0][0]}`, `Kelas ${tim[0][0]} dan ${tim[1][0]} punya poin sama`], 'Bandingkan poin kedua kelas teratas.', 'Kurangkan poin yang lebih kecil dari yang lebih besar.', `${poin[0]} − ${poin[1]} = ${jarak} poin.`),
    ]
  );
}

const kpk = (...n: number[]) => {
  let v = Math.max(...n);
  while (n.some((x) => v % x)) v += 1;
  return v;
};

/** Pak RT: two night-watch groups and the neighbourhood dues. */
export function generateRonda(grade: GradeLevel): ChallengeData {
  const c = byGrade(grade, [{ g: [4, 6], r: 40, i: 5000, b: 120000 }, { g: [3, 5], r: 50, i: 4000, b: 135000 }], [{ g: [6, 8], r: 60, i: 7500, b: 275000 }, { g: [4, 10], r: 45, i: 8000, b: 210000 }], [{ g: [4, 6, 9], r: 72, i: 7500, b: 325000 }, { g: [6, 8, 9], r: 64, i: 8500, b: 367000 }]);
  const bersama = kpk(...c.g);
  const masuk = c.r * c.i;
  return tugas(
    {
      id: 'ronda', category: 'Bilangan', title: 'Jadwal Ronda dan Iuran Warga', minutes: 15,
      prompt: 'Pak RT menyusun jadwal ronda sekaligus menghitung kas warga.',
      passage: {
        title: 'Pengumuman Pos Kamling', byline: 'Pak RT',
        paragraphs: [
          `Mulai malam ini ada ${c.g.length} kelompok ronda. ${c.g.map((g, i) => `Kelompok ${'ABC'[i]} berjaga setiap ${g} hari`).join('. ')}. Malam ini semuanya mulai bersama.`,
          `Iuran keamanan ${rp(c.i)} per rumah. Warga lanjut usia yang tinggal sendiri tidak perlu membayar; ada ${c.r} rumah yang membayar.`,
          'Saat semua kelompok berjaga bersama, pos menyediakan wedang jahe.',
        ],
      },
    },
    [
      baca('Siapa yang tidak perlu membayar iuran?', ['Warga lanjut usia yang tinggal sendiri', 'Warga yang ikut ronda', 'Warga yang baru pindah'], 'Pengumuman itu membebaskan warga lanjut usia yang tinggal sendiri.'),
      isi({ judul: 'Ronda bersama lagi', tanya: 'Berapa hari lagi semua kelompok berjaga pada malam yang sama?', jawab: bersama, satuan: 'hari', konsep: 'Cari bilangan terkecil yang habis dibagi semua selang harinya, yaitu KPK.', langkah: `Tulis kelipatan ${c.g.join(', ')}. Cari kelipatan terkecil yang muncul di semuanya.`, cara: `KPK dari ${c.g.join(', ')}` }),
      isi({ judul: 'Iuran terkumpul', tanya: `Berapa iuran dari ${c.r} rumah?`, jawab: masuk, satuan: 'Rp', konsep: 'Iuran terkumpul = banyak rumah × iuran per rumah.', langkah: `Kalikan ${c.r} dengan ${rp(c.i)}.`, cara: `${c.r} × ${rp(c.i)}` }),
      isi({ judul: 'Sisa kas', tanya: `Senter, jas hujan, dan wedang jahe menghabiskan ${rp(c.b)}. Berapa sisa kasnya?`, jawab: masuk - c.b, satuan: 'Rp', konsep: 'Sisa = uang masuk − uang keluar.', langkah: `Kurangkan ${rp(c.b)} dari iuran yang terkumpul.`, cara: `${rp(masuk)} − ${rp(c.b)}` }),
    ]
  );
}

/** Bu Nila: an announcement with something missing, and a word limit. */
export function generatePengumuman(grade: GradeLevel): ChallengeData {
  const c = byGrade(grade, [{ maks: 60, k: 5, w: 8, lb: 24, h: 500 }, { maks: 70, k: 6, w: 9, lb: 30, h: 400 }], [{ maks: 80, k: 7, w: 9, lb: 36, h: 750 }, { maks: 100, k: 8, w: 10, lb: 40, h: 650 }], [{ maks: 120, k: 9, w: 11, lb: 48, h: 850 }, { maks: 150, k: 12, w: 10, lb: 64, h: 750 }]);
  const kata = c.k * c.w;
  const kurang = pick(['tempat', 'waktu'] as const);
  return tugas(
    {
      id: 'pengumuman', category: 'Bilangan', title: 'Pengumuman yang Kurang Lengkap',
      prompt: 'Bu Nila meminta kamu menyunting pengumuman sebelum dicetak.',
      passage: {
        title: 'Lomba Bercerita', byline: 'Rancangan pengumuman, belum lengkap',
        paragraphs: [
          'Ayo ikuti Lomba Bercerita dalam rangka Bulan Bahasa! Peserta boleh membawakan cerita rakyat Situbondo atau cerita buatan sendiri.',
          kurang === 'tempat' ? 'Lomba dilaksanakan hari Jumat pukul 08.00. Daftarkan dirimu kepada ketua kelas paling lambat Rabu.' : 'Lomba dilaksanakan di aula sekolah. Daftarkan dirimu kepada ketua kelas paling lambat Rabu.',
          'Tiga peserta terbaik mendapat bingkisan dari koperasi.',
        ],
      },
    },
    [
      baca(
        'Keterangan penting apa yang belum ada?',
        kurang === 'tempat' ? ['Tempat lomba', 'Waktu lomba', 'Cara mendaftar'] : ['Hari dan jam lomba', 'Tempat lomba', 'Cara mendaftar'],
        kurang === 'tempat' ? 'Hari, jam, dan cara mendaftar sudah tertulis, tetapi pembaca belum tahu lombanya di mana.' : 'Tempat dan cara mendaftar sudah tertulis, tetapi pembaca belum tahu lombanya kapan.',
        'Temukan yang kurang'
      ),
      isi({ judul: 'Kata yang terpakai', tanya: `Pengumuman versi baru berisi ${c.k} kalimat, rata-rata ${c.w} kata. Berapa kata seluruhnya?`, jawab: kata, satuan: 'kata', konsep: 'Jumlah = rata-rata × banyaknya.', langkah: `Kalikan ${c.k} dengan ${c.w}.`, cara: `${c.k} × ${c.w}` }),
      isi({ judul: 'Kata yang masih boleh', tanya: `Papan pengumuman memuat paling banyak ${c.maks} kata. Berapa kata lagi yang boleh ditambahkan?`, jawab: c.maks - kata, satuan: 'kata', konsep: 'Sisa = batas − yang sudah terpakai.', langkah: `Kurangkan jumlah kata dari ${c.maks}.`, cara: `${c.maks} − ${kata}` }),
      isi({ judul: 'Biaya cetak', tanya: `Pengumuman dicetak ${c.lb} lembar, ${rp(c.h)} per lembar. Berapa biayanya?`, jawab: c.lb * c.h, satuan: 'Rp', konsep: 'Biaya = banyak lembar × harga selembar.', langkah: `Kalikan ${c.lb} dengan ${rp(c.h)}.`, cara: `${c.lb} × ${rp(c.h)}` }),
    ]
  );
}

/** Dimas: committee shirts in four sizes, dearer in the largest. */
export function generateKaos(grade: GradeLevel): ChallengeData {
  const c = byGrade(grade, [{ s: 6, m: 10, l: 8, x: 0, h: 45000, t: 0, d: 10 }, { s: 8, m: 14, l: 8, x: 0, h: 40000, t: 0, d: 10 }], [{ s: 7, m: 12, l: 8, x: 5, h: 45000, t: 5000, d: 12 }, { s: 6, m: 15, l: 10, x: 5, h: 50000, t: 6000, d: 15 }], [{ s: 9, m: 16, l: 11, x: 4, h: 47500, t: 7500, d: 15 }, { s: 10, m: 18, l: 14, x: 6, h: 52500, t: 5000, d: 12 }]);
  const n = c.s + c.m + c.l + c.x;
  const kotor = n * c.h + c.x * c.t;
  return tugas(
    {
      id: 'kaos', category: 'Persentase', title: 'Kaos Panitia Pentas',
      prompt: 'Dimas mendata ukuran kaos panitia. Hitung tagihannya sebelum ia memesan.',
      passage: {
        title: 'Penawaran dari Konveksi', byline: 'Dibacakan Dimas',
        paragraphs: [`Harga satu kaos ${rp(c.h)} untuk semua ukuran${c.x ? `, kecuali XL yang ditambah ${rp(c.t)} karena kainnya lebih banyak` : ''}.`, `Pesanan 24 kaos atau lebih mendapat diskon ${c.d}% dari seluruh tagihan.`, 'Uang muka dibayar setelah contoh kaos disetujui. Jangan membayar sebelum melihat contohnya.'],
      },
      table: { head: ['Ukuran', 'Banyak'], rows: [['S', `${c.s}`], ['M', `${c.m}`], ['L', `${c.l}`], ...(c.x ? [['XL', `${c.x}`]] : [])] },
    },
    [
      baca('Kapan uang muka boleh dibayar?', ['Setelah contoh kaos disetujui', 'Saat memesan', 'Setelah semua kaos dikirim'], 'Penawaran itu menyebut uang muka dibayar setelah contoh kaos disetujui.'),
      isi({ judul: 'Banyak kaos', tanya: 'Berapa kaos yang dipesan seluruhnya?', jawab: n, satuan: 'kaos', konsep: 'Jumlahkan semua ukuran.', langkah: `Jumlahkan ${[c.s, c.m, c.l, c.x].filter(Boolean).join(' + ')}.`, cara: [c.s, c.m, c.l, c.x].filter(Boolean).join(' + ') }),
      isi({ judul: 'Tagihan sebelum diskon', tanya: 'Berapa tagihannya sebelum diskon?', jawab: kotor, satuan: 'Rp', konsep: c.x ? 'Hitung semua kaos dengan harga dasar, lalu tambahkan biaya khusus XL.' : 'Tagihan = banyak kaos × harga satu kaos.', langkah: c.x ? `${n} × ${rp(c.h)}, lalu tambah ${c.x} × ${rp(c.t)}.` : `Kalikan ${n} dengan ${rp(c.h)}.`, cara: c.x ? `${n} × ${rp(c.h)} + ${c.x} × ${rp(c.t)}` : `${n} × ${rp(c.h)}` }),
      isi({ judul: 'Tagihan setelah diskon', tanya: `Setelah diskon ${c.d}%, berapa yang harus dibayar?`, jawab: (kotor * (100 - c.d)) / 100, satuan: 'Rp', konsep: `Diskon ${c.d}% berarti yang dibayar ${100 - c.d}%.`, langkah: `Hitung ${100 - c.d}/100 dari tagihan semula.`, cara: `${100 - c.d}/100 × ${rp(kotor)}` }),
    ]
  );
}

/** Bang Jali: gross, tare and net weight. */
export function generateTimbang(grade: GradeLevel): ChallengeData {
  const c = byGrade(grade, [{ b: 40, t: 5, j: 8000, m: 6500 }, { b: 50, t: 10, j: 9000, m: 7000 }], [{ b: 75, t: 4, j: 7500, m: 6000 }, { b: 60, t: 5, j: 8500, m: 6500 }], [{ b: 80, t: 2.5, j: 6500, m: 5250 }, { b: 120, t: 2.5, j: 7500, m: 5750 }]);
  const tara = (c.b * c.t) / 100;
  const neto = c.b - tara;
  return tugas(
    {
      id: 'timbang', category: 'Persentase', title: 'Bruto, Tara, Neto',
      prompt: 'Sekeranjang pisang baru turun dari pikap. Bang Jali perlu tahu berat pisangnya saja.',
      passage: {
        title: 'Pelajaran dari Bang Jali', byline: 'Di samping timbangan pasar',
        paragraphs: ['Berat pisang bersama keranjangnya namanya bruto. Berat keranjangnya saja namanya tara. Pisangnya saja, itu neto.', `Yang dibayar pembeli hanya netonya. Keranjang ini ${`${c.t}`.replace('.', ',')}% dari bruto, dan timbangan menunjukkan ${c.b} kg.`, 'Kalau pembeli ikut membayar keranjang, besok ia tidak kembali.'],
      },
    },
    [
      baca('Berat apa yang seharusnya dibayar pembeli?', ['Neto', 'Bruto', 'Tara'], 'Bang Jali menyebut pembeli hanya membayar netonya.'),
      isi({ judul: 'Tara', tanya: 'Berapa kilogram berat keranjangnya?', jawab: tara, satuan: 'kg', konsep: 'Tara = persen tara × bruto.', langkah: `Hitung ${`${c.t}`.replace('.', ',')}/100 × ${c.b}.`, cara: `${`${c.t}`.replace('.', ',')}/100 × ${c.b}` }),
      isi({ judul: 'Neto', tanya: 'Berapa kilogram berat pisangnya saja?', jawab: neto, satuan: 'kg', konsep: 'Neto = bruto − tara.', langkah: `Kurangkan berat keranjang dari ${c.b} kg.`, cara: `${c.b} − ${tara}` }),
      isi({ judul: 'Hasil penjualan', tanya: `Pisang dijual ${rp(c.j)} per kg. Berapa uangnya kalau habis terjual?`, jawab: neto * c.j, satuan: 'Rp', konsep: 'Hasil penjualan = neto × harga per kilogram.', langkah: `Kalikan ${neto} dengan ${rp(c.j)}.`, cara: `${neto} × ${rp(c.j)}` }),
      ...(grade >= 8 ? [isi({ judul: 'Laba', tanya: `Bang Jali membelinya ${rp(c.m)} per kg neto. Berapa labanya?`, jawab: neto * (c.j - c.m), satuan: 'Rp', konsep: 'Laba per kg = harga jual − harga beli. Kalikan dengan netonya.', langkah: `Cari laba per kg dulu, lalu kalikan ${neto}.`, cara: `${neto} × (${rp(c.j)} − ${rp(c.m)})` })] : []),
    ]
  );
}

/** Pak Darto: boxes in the back of a pickup. */
export function generateMuatan(grade: GradeLevel): ChallengeData {
  const c = byGrade(grade, [{ bak: [200, 150, 90], k: [40, 30, 30], n: 140, kg: 0 }, { bak: [180, 120, 80], k: [30, 30, 20], n: 180, kg: 0 }], [{ bak: [240, 160, 120], k: [40, 40, 30], n: 250, kg: 0 }, { bak: [240, 150, 100], k: [40, 30, 25], n: 310, kg: 0 }], [{ bak: [240, 160, 120], k: [40, 40, 30], n: 290, kg: 12 }, { bak: [240, 150, 100], k: [40, 30, 25], n: 380, kg: 10 }]);
  const [p, l, t] = c.bak.map((v, i) => v / c.k[i]);
  const muat = p * l * t;
  const beban = 900;
  const bolehBerat = c.kg ? beban / c.kg : Infinity;
  const sekali = Math.min(muat, bolehBerat);
  const kali = Math.ceil(c.n / sekali);
  return tugas(
    {
      id: 'muatan', category: 'Bilangan', title: 'Muatan Pikap Pak Darto', minutes: 15,
      prompt: 'Pak Darto mau mengantar kardus ke tiga sekolah. Hitung berapa kali pikapnya harus berangkat.',
      passage: {
        title: 'Cara Menyusun Muatan', byline: 'Tertulis di dinding gudang',
        paragraphs: [
          `Bak pikap berukuran ${c.bak.join(' cm × ')} cm. Kardusnya ${c.k.join(' cm × ')} cm.`,
          'Kardus harus berdiri sesuai tanda panah: panjang searah panjang bak, lebar searah lebar bak. Jangan ditidurkan, isinya botol.',
          c.kg ? `Satu kardus beratnya ${c.kg} kg, sedangkan pikap hanya boleh membawa ${beban} kg. Muatan berlebih membahayakan pengguna jalan lain.` : 'Jangan menumpuk lebih tinggi dari bak. Muatan yang jatuh membahayakan pengguna jalan lain.',
        ],
      },
    },
    [
      baca('Mengapa kardus tidak boleh ditidurkan?', ['Karena isinya botol', 'Karena kardusnya tipis', 'Karena baknya sempit'], 'Petunjuk itu melarang kardus ditidurkan karena isinya botol.'),
      isi({ judul: 'Satu lapis', tanya: 'Berapa kardus yang muat dalam satu lapis di dasar bak?', jawab: p * l, satuan: 'kardus', konsep: 'Hitung berapa kardus sepanjang bak dan berapa selebar bak, lalu kalikan.', langkah: `${c.bak[0]} ÷ ${c.k[0]} dan ${c.bak[1]} ÷ ${c.k[1]}, lalu kalikan keduanya.`, cara: `(${c.bak[0]} ÷ ${c.k[0]}) × (${c.bak[1]} ÷ ${c.k[1]}) = ${p} × ${l}` }),
      isi({ judul: 'Seluruh bak', tanya: 'Menurut ukurannya, berapa kardus yang muat di seluruh bak?', jawab: muat, satuan: 'kardus', konsep: 'Banyak lapis = tinggi bak ÷ tinggi kardus.', langkah: `Ada ${c.bak[2]} ÷ ${c.k[2]} lapis. Kalikan dengan isi satu lapis.`, cara: `${p * l} × ${t}` }),
      ...(c.kg ? [isi({ judul: 'Batas berat', tanya: `Menurut beratnya, paling banyak berapa kardus boleh dibawa?`, jawab: bolehBerat, satuan: 'kardus', konsep: 'Banyak kardus = berat yang diizinkan ÷ berat satu kardus.', langkah: `Bagi ${beban} dengan ${c.kg}.`, cara: `${beban} ÷ ${c.kg}` })] : []),
      isi({ judul: 'Banyak perjalanan', tanya: `Ada ${c.n} kardus. Paling sedikit berapa kali pikap harus berangkat${c.kg ? ' tanpa melanggar kedua batas itu' : ''}?`, jawab: kali, satuan: 'kali', konsep: `Bagi semua kardus dengan muatan sekali jalan${c.kg ? ', yaitu batas yang lebih kecil' : ''}. Kalau bersisa, perlu satu perjalanan lagi.`, langkah: `${c.n} ÷ ${sekali}, lalu bulatkan ke atas.`, cara: `${c.n} ÷ ${sekali}, dibulatkan ke atas,` }),
    ]
  );
}

/** Bu Ijah: the electricity bill of a small shop. */
export function generateListrik(grade: GradeLevel): ChallengeData {
  const c = byGrade(grade, [{ w: 100, j: 20, lampu: 0, lw: 0, lj: 0, tarif: 1400 }, { w: 150, j: 20, lampu: 0, lw: 0, lj: 0, tarif: 1500 }], [{ w: 100, j: 24, lampu: 4, lw: 15, lj: 10, tarif: 1500 }, { w: 125, j: 24, lampu: 5, lw: 10, lj: 10, tarif: 1400 }], [{ w: 125, j: 24, lampu: 6, lw: 10, lj: 10, tarif: 1445 }, { w: 150, j: 24, lampu: 8, lw: 15, lj: 5, tarif: 1445 }]);
  const wh = c.w * c.j + c.lampu * c.lw * c.lj;
  const kwh = (wh * 30) / 1000;
  return tugas(
    {
      id: 'listrik', category: 'Konversi Satuan', title: 'Token Listrik Warung',
      prompt: 'Token warung Bu Ijah cepat habis. Cari tahu pemakaiannya.',
      passage: {
        title: 'Catatan Alat Listrik di Warung', byline: 'Bu Ijah',
        paragraphs: [
          `Kulkas ${c.w} watt menyala ${c.j} jam sehari${c.j < 24 ? ', karena kumatikan sebentar waktu mencairkan bunga es' : ''}.${c.lampu ? ` Lampu ada ${c.lampu} buah, masing-masing ${c.lw} watt, menyala ${c.lj} jam sehari.` : ''}`,
          'Pintu kulkas sering dibiarkan terbuka oleh anak-anak yang memilih es. Padahal itu membuat mesinnya bekerja lebih keras.',
          `Tarif listriknya ${rp(c.tarif)} untuk setiap kilowatt-jam. Satu kilowatt-jam sama dengan 1.000 watt-jam.`,
        ],
      },
    },
    [
      baca('Kebiasaan apa yang membuat listrik lebih boros?', ['Membiarkan pintu kulkas terbuka', 'Mematikan kulkas sebentar', 'Memakai lampu kecil'], 'Bu Ijah menulis bahwa pintu kulkas yang dibiarkan terbuka membuat mesin bekerja lebih keras.'),
      isi({ judul: 'Pemakaian sehari', tanya: 'Berapa watt-jam listrik yang dipakai dalam sehari?', jawab: wh, satuan: 'watt-jam', konsep: 'Pemakaian = daya (watt) × lama menyala (jam). Jumlahkan semua alat.', langkah: c.lampu ? `Kulkas ${c.w} × ${c.j}. Lampu ${c.lampu} × ${c.lw} × ${c.lj}. Jumlahkan.` : `Kalikan ${c.w} dengan ${c.j}.`, cara: c.lampu ? `${c.w} × ${c.j} + ${c.lampu} × ${c.lw} × ${c.lj}` : `${c.w} × ${c.j}` }),
      isi({ judul: 'Pemakaian sebulan', tanya: 'Dalam 30 hari, berapa kilowatt-jam pemakaiannya?', jawab: kwh, satuan: 'kWh', konsep: 'Kalikan pemakaian sehari dengan 30, lalu ubah ke kilowatt-jam dengan membagi 1.000.', langkah: `${wh} × 30 ÷ 1.000.`, cara: `${wh} × 30 ÷ 1.000` }),
      isi({ judul: 'Biaya sebulan', tanya: 'Berapa biaya listrik warung dalam sebulan?', jawab: kwh * c.tarif, satuan: 'Rp', konsep: 'Biaya = banyak kWh × tarif per kWh.', langkah: `Kalikan ${kwh} dengan ${rp(c.tarif)}.`, cara: `${kwh} × ${rp(c.tarif)}` }),
    ]
  );
}

/** Sari: changing notes for the coins a till runs on. */
export function generateRecehan(grade: GradeLevel): ChallengeData {
  const [a, b, d] = byGrade(grade, [[20, 15, 20], [30, 10, 24]], [[30, 22, 28], [40, 18, 36]], [[45, 37, 46], [55, 41, 39]]);
  const nilai = a * 500 + b * 1000 + d * 2000;
  const lembar = Math.ceil(nilai / 50000);
  const kembali = lembar * 50000 - nilai;
  return tugas(
    {
      id: 'recehan', category: 'Bilangan', title: 'Menukar Uang Receh',
      prompt: 'Kembalian di laci habis. Sari menukar uang besar dengan uang kecil di kantin.',
      passage: {
        title: 'Kebutuhan Uang Kecil Besok', byline: 'Sari, bendahara',
        paragraphs: ['Jangan memberi kembalian dengan permen. Pembeli berhak menerima uangnya, dan sebagian teman sungkan menolak.', `Untuk besok kita perlu ${a} keping Rp500, ${b} lembar Rp1.000, dan ${d} lembar Rp2.000.`, 'Uang yang ditukar semuanya pecahan Rp50.000. Minta kembaliannya kalau berlebih.'],
      },
    },
    [
      baca('Mengapa kembalian tidak boleh diganti permen?', ['Pembeli berhak menerima uangnya', 'Permen cepat meleleh', 'Harga permen lebih mahal'], 'Sari menulis bahwa pembeli berhak menerima uangnya.'),
      isi({ judul: 'Nilai uang kecil', tanya: 'Berapa nilai seluruh uang kecil yang dibutuhkan?', jawab: nilai, satuan: 'Rp', konsep: 'Kalikan banyaknya dengan nilai pecahannya, lalu jumlahkan.', langkah: `${a} × ${rp(500)} + ${b} × ${rp(1000)} + ${d} × ${rp(2000)}.`, cara: `${rp(a * 500)} + ${rp(b * 1000)} + ${rp(d * 2000)}` }),
      isi({ judul: 'Lembar Rp50.000', tanya: 'Paling sedikit berapa lembar Rp50.000 yang harus dibawa?', jawab: lembar, satuan: 'lembar', konsep: 'Bagi nilainya dengan 50.000. Kalau bersisa, tambah satu lembar.', langkah: 'Bagi nilai uang kecil dengan Rp50.000, lalu bulatkan ke atas.', cara: `${rp(nilai)} ÷ Rp50.000, dibulatkan ke atas,` }),
      {
        title: 'Terima kembaliannya', prompt: 'Uang yang kamu bawa lebih banyak daripada nilai tukarnya. Ambil kembaliannya dari laci Bu Tini sampai pas.',
        inputType: 'cash', inputLabel: 'Kembalian', expectedAnswer: kembali,
        drawer: [20000, 10000, 5000, 2000, 1000, 500].map((value) => ({ value, count: value === 500 ? 2 : 4 })),
        hints: {
          konsep: 'Kembalian = uang yang diserahkan − nilai uang kecil yang diterima.',
          langkah: `Hitung ${lembar} × Rp50.000, lalu kurangi dengan nilai uang kecil.`,
          pembahasan: `${rp(lembar * 50000)} − ${rp(nilai)} = ${rp(kembali)}.`,
        },
        explanation: `Kembalian ${rp(kembali)}.`,
      },
    ]
  );
}

/** Bu Rahma: a week of buyers, summed up for the wall magazine. */
export function generateMading(grade: GradeLevel): ChallengeData {
  const data = byGrade(grade, [[10, 14, 15, 19, 27], [16, 20, 21, 28, 35]], [[12, 15, 18, 20, 26, 35], [20, 24, 27, 31, 38, 40]], [[15, 18, 20, 24, 27, 30, 41], [22, 25, 29, 34, 36, 40, 52]]);
  const n = data.length;
  const jumlah = data.reduce((x, y) => x + y, 0);
  const rata = jumlah / n;
  const tengah = n % 2 ? data[(n - 1) / 2] : (data[n / 2 - 1] + data[n / 2]) / 2;
  const acak = shuffled(data);
  const hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Senin depan', 'Selasa depan'];
  return tugas(
    {
      id: 'mading', category: 'Data', title: 'Kabar Koperasi di Mading',
      prompt: 'Bu Rahma ingin berita kecil tentang koperasi, lengkap dengan angka yang benar.',
      passage: {
        title: 'Menulis Berita dari Data', byline: 'Bu Rahma',
        paragraphs: ['Rata-rata didapat dari jumlah semua data dibagi banyak data. Median adalah nilai tengah setelah data diurutkan.', 'Satu hari yang sangat ramai bisa menarik rata-rata ke atas, sedangkan median hampir tidak terpengaruh.', 'Tulis judul yang sesuai data. Judul yang dilebih-lebihkan membuat pembaca tidak percaya lagi.'],
      },
      chart: { title: 'Pembeli koperasi per hari', unit: 'orang', bars: acak.map((value, i) => ({ label: hari[i], value })) },
    },
    [
      baca('Ukuran mana yang hampir tidak terpengaruh satu hari yang sangat ramai?', ['Median', 'Rata-rata', 'Jumlah'], 'Bacaan itu menyebut median hampir tidak terpengaruh.'),
      isi({ judul: 'Rata-rata pembeli', tanya: 'Berapa rata-rata pembeli per hari?', jawab: rata, satuan: 'orang', konsep: 'Rata-rata = jumlah semua data ÷ banyak data.', langkah: `Jumlahkan ${n} batang, lalu bagi dengan ${n}.`, cara: `(${acak.join(' + ')}) ÷ ${n} = ${jumlah} ÷ ${n}` }),
      isi({ judul: 'Median', tanya: 'Berapa mediannya?', jawab: tengah, satuan: 'orang', konsep: 'Urutkan data dari yang terkecil, lalu ambil nilai yang di tengah.', langkah: n % 2 ? 'Setelah diurutkan, cari satu nilai yang diapit sama banyak di kiri dan kanan.' : 'Setelah diurutkan ada dua nilai di tengah. Jumlahkan, lalu bagi dua.', cara: `Urutannya ${data.join(', ')}. Nilai tengah` }),
      pilih('Judul berita', 'Judul mana yang sesuai dengan data?', [`Rata-rata ${rata} Siswa Belanja di Koperasi Setiap Hari`, `Koperasi Selalu Dikunjungi Lebih dari ${data[n - 1]} Siswa`, 'Pembeli Koperasi Terus Bertambah Setiap Hari'], 'Periksa setiap judul dengan grafik. Satu hari yang tidak cocok sudah cukup untuk menggugurkannya.', 'Lihat hari tertinggi, lalu lihat apakah batangnya selalu naik.', `Hari teramai ${data[n - 1]} orang dan batangnya naik turun, sedangkan rata-ratanya memang ${rata}.`),
    ]
  );
}

/** Bu Tini: how many lunches a short menu can make. */
export function generateMenuHemat(grade: GradeLevel): ChallengeData {
  const c = byGrade(grade, [{ n: 3, m: 4, b: 0, hn: 6000, hm: 3000, hb: 0, pk: 8000, s: 45 }, { n: 4, m: 5, b: 0, hn: 7000, hm: 2500, hb: 0, pk: 8500, s: 40 }], [{ n: 4, m: 3, b: 2, hn: 7000, hm: 3000, hb: 2500, pk: 11000, s: 48 }, { n: 5, m: 3, b: 3, hn: 6500, hm: 2500, hb: 3000, pk: 10800, s: 55 }], [{ n: 5, m: 4, b: 3, hn: 7500, hm: 3000, hb: 2000, pk: 11000, s: 64 }, { n: 6, m: 4, b: 2, hn: 8000, hm: 3500, hb: 3500, pk: 13200, s: 72 }]);
  const cara = [c.n, c.m, c.b].filter(Boolean);
  const satuan = c.hn + c.hm + c.hb;
  const hemat = satuan - c.pk;
  return tugas(
    {
      id: 'menu', category: 'Bilangan', title: 'Paket Hemat Bu Tini',
      prompt: 'Bu Tini mau membuat paket makan siang. Bantu ia menghitung pilihan dan harganya.',
      passage: {
        title: 'Rencana Paket Hemat', byline: 'Bu Tini, kantin',
        paragraphs: [
          `Pembeli memilih satu lauk dari ${c.n} pilihan dan satu minuman dari ${c.m} pilihan${c.b ? `, ditambah satu buah dari ${c.b} pilihan` : ''}.`,
          `Kalau dibeli terpisah: nasi dan lauk ${rp(c.hn)}, minuman ${rp(c.hm)}${c.b ? `, buah ${rp(c.hb)}` : ''}. Dalam paket, harganya cukup ${rp(c.pk)}.`,
          'Minumannya sengaja tanpa soda. Ibu ingin anak-anak kuat belajar sampai siang.',
        ],
      },
    },
    [
      baca('Mengapa minuman di paket itu tanpa soda?', ['Agar siswa kuat belajar sampai siang', 'Agar harganya lebih murah', 'Karena kulkasnya rusak'], 'Bu Tini ingin anak-anak kuat belajar sampai siang.'),
      isi({ judul: 'Banyak susunan paket', tanya: 'Ada berapa susunan paket berbeda yang bisa dipilih pembeli?', jawab: cara.reduce((x, y) => x * y, 1), satuan: 'susunan', konsep: 'Setiap pilihan lauk bisa dipasangkan dengan setiap pilihan lainnya, jadi kalikan.', langkah: `Kalikan ${cara.join(' × ')}.`, cara: cara.join(' × ') }),
      isi({ judul: 'Hemat per paket', tanya: 'Berapa rupiah lebih murah dibanding membeli terpisah?', jawab: hemat, satuan: 'Rp', konsep: 'Hemat = jumlah harga terpisah − harga paket.', langkah: `Jumlahkan harga terpisahnya, lalu kurangi dengan ${rp(c.pk)}.`, cara: `${rp(satuan)} − ${rp(c.pk)}` }),
      isi({ judul: 'Pemasukan kantin', tanya: `Kalau ${c.s} siswa membeli paket, berapa pemasukannya?`, jawab: c.s * c.pk, satuan: 'Rp', konsep: 'Pemasukan = banyak pembeli × harga paket.', langkah: `Kalikan ${c.s} dengan ${rp(c.pk)}.`, cara: `${c.s} × ${rp(c.pk)}` }),
      ...(grade === 9 ? [isi({ judul: 'Persen hemat', tanya: 'Berapa persen hematnya dibanding membeli terpisah?', jawab: (hemat / satuan) * 100, satuan: '%', konsep: 'Persen hemat = hemat ÷ harga terpisah × 100.', langkah: `Bagi ${rp(hemat)} dengan ${rp(satuan)}, lalu kalikan 100.`, cara: `${rp(hemat)} ÷ ${rp(satuan)} × 100` })] : []),
    ]
  );
}
