import { ChallengeData, ChallengeStep, ChapterNumber, GradeLevel, NumeracyCategory } from '../types/game';
import { PEOPLE, Person } from './bonus';
import { isi, pilih } from './coopChallenges';
import { baca, base } from './habitChallenges';
import { stepped } from './shopChallenges';
import { formatRupiah as rp } from './storage';

/**
 * Four neighbours, each with a story in three parts. The figures carry over:
 * what the pupil works out in one part is what the next begins from. At the
 * end of the second the pupil says what they would do, and the third shows
 * how that went. Neither answer is the wrong one.
 */
export type StoryId = 'tini' | 'jali' | 'budi' | 'ijah';
export type Saran = 'a' | 'b';
/** What stands in the world once a decision has been carried out. */
export type StorySign = `${StoryId}_${Saran}`;

export interface Decision {
  label: string;
  about: string;
  says: string;
}
export interface Part {
  title: string;
  ask: string;
  make: () => ChallengeData;
  thanks: string;
  decide?: { ask: string; options: Record<Saran, Decision> };
}
export interface Story {
  id: StoryId;
  title: string;
  about: string;
  from: Person;
  chapter: ChapterNumber;
  parts: (grade: GradeLevel, choice: Saran) => [Part, Part, Part];
}

export const PARTS = 3;
export const PART_PAY = [{ score: 100, saku: 4000 }, { score: 110, saku: 5000 }, { score: 150, saku: 8000 }] as const;

const byGrade = <T,>(g: GradeLevel, seven: T, eight: T, nine: T): T => (g === 7 ? seven : g === 8 ? eight : nine);

const bagian = (
  story: StoryId,
  part: 1 | 2 | 3,
  o: { category: NumeracyCategory; title: string; prompt: string; byline: string; paragraphs: string[] } & Pick<ChallengeData, 'table'>,
  steps: ChallengeStep[]
) =>
  stepped(
    base({
      id: `cerita_${story}_${part}`,
      category: o.category,
      title: o.title,
      label: `Cerita Warga · Bagian ${part}`,
      prompt: o.prompt,
      passage: { title: o.title, byline: o.byline, paragraphs: o.paragraphs },
      table: o.table,
      minutes: 10,
    }),
    steps
  );

/* ---------- Bu Tini: kantin yang sepi ---------- */

function tini(g: GradeLevel, choice: Saran): [Part, Part, Part] {
  const c = byGrade(
    g,
    { n: 40, h: 1500, modal: 42000, bagi: 2, kata: 'setengah', blender: 216000, meja: 270000, es: [15, 1200], duduk: [12, 1500] },
    { n: 48, h: 1500, modal: 48000, bagi: 4, kata: '25%', blender: 216000, meja: 288000, es: [10, 1200], duduk: [8, 1500] },
    { n: 60, h: 1750, modal: 84000, bagi: 3, kata: 'sepertiga', blender: 252000, meja: 378000, es: [12, 700], duduk: [14, 600] }
  );
  const masuk = c.n * c.h;
  const laba = masuk - c.modal;
  const minggu = laba * 6;
  const sisih = minggu / c.bagi;
  const [banyak, untung] = choice === 'a' ? c.es : c.duduk;
  const tambah = banyak * untung;
  const baru = laba + tambah;
  return [
    {
      title: 'Untung Pisang Goreng',
      ask: 'Kantin Ibu makin sepi, Nak. Ibu bahkan tidak tahu sebenarnya untung atau rugi. Mau bantu Ibu mencari tahu?',
      make: () =>
        bagian('tini', 1, {
          category: 'Bilangan', title: 'Untung Pisang Goreng', byline: 'Buku catatan Bu Tini',
          prompt: 'Bu Tini mencatat penjualan pisang gorengnya. Cari tahu untungnya.',
          paragraphs: ['Dulu anak-anak antre di kantin. Sekarang banyak yang membawa jajan dari luar, jadi Ibu ragu meneruskan usaha.', `Setiap hari Ibu menjual ${c.n} pisang goreng seharga ${rp(c.h)}. Pisang, minyak, dan gas menghabiskan ${rp(c.modal)}. Kantin buka 6 hari dalam seminggu.`],
        }, [
          baca('Mengapa Bu Tini ragu meneruskan usahanya?', ['Pembelinya berkurang', 'Harga pisang naik', 'Kantinnya akan digusur'], 'Catatan itu bercerita bahwa anak-anak kini membawa jajan dari luar.'),
          isi({ judul: 'Uang masuk sehari', tanya: 'Berapa uang yang masuk dalam sehari?', jawab: masuk, satuan: 'Rp', konsep: 'Uang masuk = banyak barang × harga.', langkah: `Kalikan ${c.n} dengan ${rp(c.h)}.`, cara: `${c.n} × ${rp(c.h)}` }),
          isi({ judul: 'Laba sehari', tanya: 'Berapa laba Bu Tini dalam sehari?', jawab: laba, satuan: 'Rp', konsep: 'Laba = uang masuk − modal.', langkah: `Kurangkan ${rp(c.modal)} dari uang masuk.`, cara: `${rp(masuk)} − ${rp(c.modal)}` }),
          isi({ judul: 'Laba seminggu', tanya: 'Berapa labanya dalam seminggu?', jawab: minggu, satuan: 'Rp', konsep: 'Kantin tidak buka setiap hari. Cari dulu berapa hari buka.', langkah: `Kalikan laba sehari dengan 6.`, cara: `${rp(laba)} × 6` }),
        ]),
      thanks: 'Jadi Ibu masih untung! Kalau begitu Ibu tidak jadi menyerah. Besok mampir lagi, ya. Ibu mau memikirkan cara supaya kantin ramai.',
    },
    {
      title: 'Blender atau Meja?',
      ask: `Labanya sehari ${rp(laba)}, seperti hitunganmu. Ibu mau menyisihkan sebagian untuk memajukan kantin. Bantu Ibu memilih, ya?`,
      make: () =>
        bagian('tini', 2, {
          category: 'Proporsi', title: 'Blender atau Meja?', byline: 'Rencana Bu Tini',
          prompt: 'Hitung berapa lama Bu Tini harus menabung untuk tiap pilihan.',
          paragraphs: [`Laba kantin ${rp(laba)} sehari, 6 hari seminggu. Setiap minggu Ibu menyisihkan ${c.kata} dari laba itu, sisanya untuk belanja rumah.`, `Ibu bertanya kepada anak-anak. Ada yang ingin es buah, jadi Ibu perlu blender seharga ${rp(c.blender)}. Ada juga yang mengeluh tidak kebagian tempat duduk, jadi Ibu perlu meja baru seharga ${rp(c.meja)}.`],
        }, [
          baca('Dari mana Bu Tini mendapat kedua ide itu?', ['Bertanya kepada anak-anak', 'Melihat kantin sekolah lain', 'Membaca iklan'], 'Bu Tini menulis bahwa ia bertanya kepada anak-anak.'),
          isi({ judul: 'Tabungan seminggu', tanya: 'Berapa yang disisihkan Bu Tini tiap minggu?', jawab: sisih, satuan: 'Rp', konsep: 'Cari laba seminggu dulu, baru ambil bagiannya.', langkah: `Laba seminggu ${rp(minggu)}. Ambil ${c.kata} dari itu, artinya dibagi ${c.bagi}.`, cara: `${rp(minggu)} ÷ ${c.bagi}` }),
          isi({ judul: 'Lama menabung untuk blender', tanya: 'Berapa minggu menabung untuk membeli blender?', jawab: c.blender / sisih, satuan: 'minggu', konsep: 'Banyak minggu = harga barang ÷ tabungan seminggu.', langkah: `Bagi ${rp(c.blender)} dengan tabungan seminggu.`, cara: `${rp(c.blender)} ÷ ${rp(sisih)}` }),
          isi({ judul: 'Lama menabung untuk meja', tanya: 'Berapa minggu menabung untuk membeli meja?', jawab: c.meja / sisih, satuan: 'minggu', konsep: 'Caranya sama: harga barang ÷ tabungan seminggu.', langkah: `Bagi ${rp(c.meja)} dengan tabungan seminggu.`, cara: `${rp(c.meja)} ÷ ${rp(sisih)}` }),
        ]),
      thanks: '',
      decide: {
        ask: 'Mana yang kamu sarankan kepada Bu Tini?',
        options: {
          a: { label: 'Beli blender dulu', about: `Siap dalam ${c.blender / sisih} minggu, kantin punya menu baru.`, says: 'Es buah, ya? Ibu setuju, cuacanya juga sedang panas. Kebetulan arisan Ibu keluar, jadi besok sudah bisa Ibu beli!' },
          b: { label: 'Tambah meja dulu', about: `Siap dalam ${c.meja / sisih} minggu, lebih banyak yang bisa duduk.`, says: 'Betul juga, percuma enak kalau makannya sambil berdiri. Kebetulan arisan Ibu keluar, jadi besok mejanya datang!' },
        },
      },
    },
    {
      title: 'Kantin yang Ramai Lagi',
      ask: choice === 'a' ? 'Lihat, es buahnya laris! Coba hitungkan, Ibu sekarang untung berapa?' : 'Lihat, meja barunya selalu penuh! Coba hitungkan, Ibu sekarang untung berapa?',
      make: () =>
        bagian('tini', 3, {
          category: 'Persentase', title: 'Kantin yang Ramai Lagi', byline: 'Buku catatan Bu Tini',
          prompt: `Bandingkan laba Bu Tini sebelum dan sesudah ada ${choice === 'a' ? 'blender' : 'meja baru'}.`,
          paragraphs: [
            choice === 'a'
              ? `Sejak ada blender, Ibu menjual ${banyak} gelas es buah sehari. Tiap gelas memberi untung ${rp(untung)}.`
              : `Sejak ada meja baru, ${banyak} anak lagi makan di kantin setiap hari. Tiap anak memberi untung ${rp(untung)}.`,
            `Pisang goreng tetap laku seperti biasa dengan laba ${rp(laba)} sehari. Ibu ingin catatan ini ditempel di dapur, supaya ingat bahwa usaha perlu dihitung, bukan dikira-kira.`,
          ],
        }, [
          isi({ judul: 'Tambahan laba', tanya: 'Berapa tambahan labanya dalam sehari?', jawab: tambah, satuan: 'Rp', konsep: 'Tambahan laba = banyak × untung tiap satuan.', langkah: `Kalikan ${banyak} dengan ${rp(untung)}.`, cara: `${banyak} × ${rp(untung)}` }),
          isi({ judul: 'Laba sekarang', tanya: 'Berapa laba kantin sehari sekarang?', jawab: baru, satuan: 'Rp', konsep: 'Laba sekarang = laba pisang goreng + tambahan laba.', langkah: `Tambahkan ${rp(laba)} dan hasil tadi.`, cara: `${rp(laba)} + ${rp(tambah)}` }),
          g === 7
            ? isi({ judul: 'Berapa kali lipat', tanya: 'Laba sekarang berapa kali laba yang dulu?', jawab: baru / laba, satuan: 'kali', konsep: 'Bagi laba sekarang dengan laba yang dulu.', langkah: `Hitung ${rp(baru)} ÷ ${rp(laba)}.`, cara: `${rp(baru)} ÷ ${rp(laba)}` })
            : isi({ judul: 'Kenaikan laba', tanya: 'Berapa persen laba itu naik dari laba yang dulu?', jawab: (tambah / laba) * 100, satuan: '%', konsep: 'Persen kenaikan = tambahan ÷ laba yang dulu × 100.', langkah: `Bagi ${rp(tambah)} dengan ${rp(laba)}, lalu kalikan 100.`, cara: `${rp(tambah)} ÷ ${rp(laba)} × 100` }),
          baca('Apa yang ingin selalu diingat Bu Tini?', ['Usaha perlu dihitung, bukan dikira-kira', 'Menu harus diganti tiap minggu', 'Harga harus selalu paling murah'], 'Bu Tini ingin catatan itu ditempel supaya ia ingat bahwa usaha perlu dihitung.'),
        ]),
      thanks: 'Waktu kantin sepi, Ibu hampir menutupnya. Kamu datang membawa hitungan, dan sekarang Ibu punya semangat lagi. Terima kasih, Nak.',
    },
  ];
}

/* ---------- Bang Jali: gerobak sendiri ---------- */

function jali(g: GradeLevel, choice: Saran): [Part, Part, Part] {
  const c = byGrade(
    g,
    { kg: 40, busuk: 5, kata: '5 kg', beli: 6000, jual: 9000, harga: 1200000, kali: 10, cicil: 150000, jasa: 120000, jasaKata: `${rp(12000)} per bulan`, hari: 25, keliling: 12000, rawat: 100000 },
    { kg: 60, busuk: 6, kata: '10%', beli: 6000, jual: 9000, harga: 1500000, kali: 10, cicil: 190000, jasa: 150000, jasaKata: '1% dari pinjaman per bulan', hari: 26, keliling: 15000, rawat: 120000 },
    { kg: 80, busuk: 10, kata: '12,5%', beli: 6500, jual: 9500, harga: 1800000, kali: 12, cicil: 195000, jasa: 324000, jasaKata: '1,5% dari pinjaman per bulan', hari: 26, keliling: 17500, rawat: 130000 }
  );
  const baik = c.kg - c.busuk;
  const masuk = baik * c.jual;
  const modal = c.kg * c.beli;
  const juragan = c.kali * c.cicil;
  const koperasi = c.harga + c.jasa;
  const cicilan = koperasi / c.kali;
  const tambah = c.hari * c.keliling;
  const keluar = choice === 'a' ? cicilan : c.rawat;
  return [
    {
      title: 'Pisang yang Busuk',
      ask: 'Setiap sore pisang Abang ada saja yang busuk, terpaksa dibuang. Abang jadi bingung, sebenarnya masih untung atau tidak?',
      make: () =>
        bagian('jali', 1, {
          category: 'Bilangan', title: 'Pisang yang Busuk', byline: 'Cerita Bang Jali',
          prompt: 'Hitung laba Bang Jali setelah pisang yang busuk disisihkan.',
          paragraphs: [`Pagi ini Abang membeli ${c.kg} kg pisang seharga ${rp(c.beli)} per kg. Lapaknya panas, jadi ${c.kata} busuk sebelum terjual.`, `Sisanya habis dengan harga ${rp(c.jual)} per kg. Kalau punya gerobak beratap, Abang bisa berkeliling dan pisangnya tidak kepanasan.`],
        }, [
          baca('Mengapa pisangnya cepat busuk?', ['Lapaknya panas', 'Pisangnya dibeli terlalu murah', 'Pembelinya memencet pisang'], 'Bang Jali bercerita bahwa lapaknya panas.'),
          isi({ judul: 'Pisang yang terjual', tanya: 'Berapa kilogram pisang yang bisa dijual?', jawab: baik, satuan: 'kg', konsep: 'Pisang yang dijual = semua pisang − yang busuk.', langkah: g === 7 ? `Kurangkan ${c.busuk} dari ${c.kg}.` : `Hitung dulu ${c.kata} dari ${c.kg} kg, lalu kurangkan.`, cara: `${c.kg} − ${c.busuk}` }),
          isi({ judul: 'Uang masuk', tanya: 'Berapa uang yang masuk dari pisang itu?', jawab: masuk, satuan: 'Rp', konsep: 'Uang masuk = kilogram yang terjual × harga jual.', langkah: `Kalikan ${baik} dengan ${rp(c.jual)}.`, cara: `${baik} × ${rp(c.jual)}` }),
          isi({ judul: 'Laba', tanya: 'Berapa laba Bang Jali hari ini?', jawab: masuk - modal, satuan: 'Rp', konsep: 'Pisang yang busuk juga dibeli, jadi modal dihitung dari semua pisang.', langkah: `Modalnya ${c.kg} × ${rp(c.beli)}. Kurangkan dari uang masuk.`, cara: `${rp(masuk)} − ${rp(modal)}` }),
        ]),
      thanks: 'Oh, masih untung, tetapi yang busuk ikut memakan modal. Abang makin mantap ingin punya gerobak beratap. Besok bantu Abang memikirkan uangnya, ya!',
    },
    {
      title: 'Uang untuk Gerobak',
      ask: `Gerobaknya ${rp(c.harga)}. Ada juragan yang mau meminjami Abang hari ini juga, katanya gampang. Tolong hitungkan dulu, Abang takut salah langkah.`,
      make: () =>
        bagian('jali', 2, {
          category: 'Persentase', title: 'Uang untuk Gerobak', byline: 'Dua kertas di tangan Bang Jali',
          prompt: `Bandingkan dua tawaran pinjaman ${rp(c.harga)}.`,
          paragraphs: [`Juragan: uang cair hari ini tanpa surat. Dibayar ${c.kali} kali, setiap bulan ${rp(c.cicil)}. Terlambat sehari kena denda.`, `Koperasi simpan pinjam desa: perlu fotokopi KTP dan menunggu tiga hari. Jasanya ${c.jasaKata} selama ${c.kali} bulan.`],
        }, [
          baca('Apa risiko meminjam dari juragan yang tertulis di kertas itu?', ['Terlambat sehari kena denda', 'Harus menunggu tiga hari', 'Harus menyerahkan KTP'], 'Kertas juragan menyebut denda untuk keterlambatan sehari.'),
          isi({ judul: 'Total ke juragan', tanya: 'Berapa seluruh uang yang dibayar kalau meminjam dari juragan?', jawab: juragan, satuan: 'Rp', konsep: 'Total = banyak cicilan × besar cicilan.', langkah: `Kalikan ${c.kali} dengan ${rp(c.cicil)}.`, cara: `${c.kali} × ${rp(c.cicil)}` }),
          isi({ judul: 'Total ke koperasi', tanya: 'Berapa seluruh uang yang dibayar kalau meminjam dari koperasi?', jawab: koperasi, satuan: 'Rp', konsep: 'Total = pinjaman + jasa selama semua bulan.', langkah: `Jasa ${c.kali} bulan adalah ${rp(c.jasa)}. Tambahkan ke ${rp(c.harga)}.`, cara: `${rp(c.harga)} + ${rp(c.jasa)}` }),
          isi({ judul: 'Selisihnya', tanya: 'Berapa lebih murah koperasi daripada juragan?', jawab: juragan - koperasi, satuan: 'Rp', konsep: 'Selisih = total yang besar − total yang kecil.', langkah: `Kurangkan ${rp(koperasi)} dari ${rp(juragan)}.`, cara: `${rp(juragan)} − ${rp(koperasi)}` }),
        ]),
      thanks: '',
      decide: {
        ask: 'Juragan jelas lebih mahal. Lalu, apa saranmu untuk Bang Jali?',
        options: {
          a: { label: 'Pinjam di koperasi simpan pinjam', about: `Gerobak cepat ada, lalu mencicil ${rp(cicilan)} tiap bulan.`, says: 'Mantap. Tawaran juragan Abang tolak baik-baik. Suratnya Abang urus sekarang, dan tukang gerobaknya mau mengirim besok!' },
          b: { label: 'Pakai tabungan, tanpa meminjam', about: 'Tabungan Abang terpakai, tetapi tidak ada cicilan.', says: 'Betul juga, tidur Abang jadi nyenyak kalau tidak punya utang. Celengan ayam Abang pecahkan malam ini, besok gerobaknya datang!' },
        },
      },
    },
    {
      title: 'Gerobak Keliling',
      ask: 'Gerobaknya sudah datang, kamu lihat? Pisang tidak ada yang busuk lagi! Sekarang hitungkan hasil kelilingnya, dong.',
      make: () =>
        bagian('jali', 3, {
          category: 'Bilangan', title: 'Gerobak Keliling', byline: 'Buku kecil di laci gerobak',
          prompt: 'Hitung sisa laba tambahan Bang Jali setiap bulan.',
          paragraphs: [
            `Dengan gerobak, Abang mendapat tambahan laba ${rp(c.keliling)} sehari. Dalam sebulan Abang berkeliling ${c.hari} hari.`,
            choice === 'a'
              ? `Setiap tanggal 5 Abang membayar cicilan koperasi ${rp(cicilan)}. Belum pernah terlambat, karena uangnya Abang pisahkan sejak awal bulan.`
              : `Tidak ada cicilan, tetapi setiap bulan Abang memisahkan ${rp(c.rawat)} untuk ban dan atap. Kalau rusak, Abang tidak perlu meminjam.`,
          ],
        }, [
          isi({ judul: 'Tambahan sebulan', tanya: 'Berapa tambahan laba Bang Jali dalam sebulan?', jawab: tambah, satuan: 'Rp', konsep: 'Tambahan sebulan = tambahan sehari × banyak hari berkeliling.', langkah: `Kalikan ${c.hari} dengan ${rp(c.keliling)}.`, cara: `${c.hari} × ${rp(c.keliling)}` }),
          isi({ judul: 'Sisa tiap bulan', tanya: `Berapa sisanya setelah dipotong ${choice === 'a' ? 'cicilan' : 'uang perawatan'}?`, jawab: tambah - keluar, satuan: 'Rp', konsep: 'Sisa = tambahan sebulan − uang yang dipisahkan.', langkah: `Kurangkan ${rp(keluar)} dari hasil tadi.`, cara: `${rp(tambah)} − ${rp(keluar)}` }),
          pilih('Aman atau tidak?', 'Pernyataan mana yang benar tentang keuangan Bang Jali?', ['Tambahan labanya cukup untuk membayar kewajiban itu dan masih bersisa', 'Tambahan labanya habis untuk membayar kewajiban itu', 'Bang Jali harus menambah uang dari laba lapaknya'], 'Bandingkan uang yang masuk dengan uang yang harus dipisahkan.', `Lihat apakah ${rp(tambah)} lebih besar daripada ${rp(keluar)}.`, `${rp(tambah)} lebih besar daripada ${rp(keluar)}, jadi masih bersisa ${rp(tambah - keluar)}.`),
          baca('Kebiasaan apa yang membuat Bang Jali tenang?', ['Memisahkan uang lebih dulu', 'Berjualan tanpa libur', 'Menaikkan harga pisang'], 'Bang Jali memisahkan uangnya lebih dulu, sebelum dipakai untuk hal lain.'),
        ]),
      thanks: 'Dulu Abang hampir tergiur uang cepat. Untung bertanya kepadamu dulu! Kalau gerobak Abang lewat depan sekolah, pisangnya gratis satu untukmu.',
    },
  ];
}

/* ---------- Pak Budi: perpustakaan yang sunyi ---------- */

function budi(g: GradeLevel, choice: Saran): [Part, Part, Part] {
  const c = byGrade(
    g,
    { data: [12, 18, 9, 15, 21], siswa: 80, a: 40, b: 35, baru: 120 },
    { data: [14, 22, 11, 17, 26], siswa: 120, a: 45, b: 40, baru: 135 },
    { data: [14, 26, 12, 20, 32, 16], siswa: 160, a: 42.5, b: 37.5, baru: 162 }
  );
  const hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].slice(0, c.data.length);
  const total = c.data.reduce((n, x) => n + x, 0);
  const rata = total / c.data.length;
  const urut = [...c.data].sort((x, y) => x - y);
  const tengah = urut.length / 2;
  const median = urut.length % 2 ? urut[Math.floor(tengah)] : (urut[tengah - 1] + urut[tengah]) / 2;
  const [banyak, sedikit] = [urut[urut.length - 1], urut[0]];
  const persen = (n: number) => `${String(n).replace('.', ',')}%`;
  const [suaraA, suaraB] = [(c.siswa * c.a) / 100, (c.siswa * c.b) / 100];
  const rataBaru = c.baru / c.data.length;
  return [
    {
      title: 'Siapa yang Datang?',
      ask: 'Dengar? Sunyi sekali. Bapak khawatir perpustakaan ini ditutup. Kepala sekolah meminta data, dan mata Bapak sudah tidak awas membaca angka.',
      make: () =>
        bagian('budi', 1, {
          category: 'Data', title: 'Siapa yang Datang?', byline: 'Buku tamu perpustakaan',
          prompt: 'Olah data pengunjung perpustakaan selama seminggu.',
          paragraphs: ['Kepala sekolah berpesan: "Ruangan yang tidak dipakai akan dijadikan gudang." Pesan itu membuat Pak Budi gelisah.', 'Ia lalu membuka buku tamu dan menyalin banyak pengunjung setiap hari ke dalam tabel.'],
          table: { head: ['Hari', 'Pengunjung'], rows: hari.map((h, i) => [h, `${c.data[i]}`]) },
        }, [
          baca('Apa yang terjadi kalau perpustakaan tidak dipakai?', ['Dijadikan gudang', 'Dipindahkan ke kantin', 'Bukunya dijual'], 'Kepala sekolah berpesan bahwa ruangan yang tidak dipakai akan dijadikan gudang.'),
          isi({ judul: 'Pengunjung seminggu', tanya: 'Berapa jumlah pengunjung selama seminggu?', jawab: total, satuan: 'siswa', konsep: 'Jumlahkan semua angka di kolom Pengunjung.', langkah: `Hitung ${c.data.join(' + ')}.`, cara: c.data.join(' + ') }),
          isi({ judul: 'Rata-rata', tanya: 'Berapa rata-rata pengunjung tiap hari?', jawab: rata, satuan: 'siswa', konsep: 'Rata-rata = jumlah semua data ÷ banyak data.', langkah: `Bagi ${total} dengan ${c.data.length} hari.`, cara: `${total} ÷ ${c.data.length}` }),
          g === 7
            ? isi({ judul: 'Selisih ramai dan sepi', tanya: 'Berapa selisih pengunjung pada hari paling ramai dan paling sepi?', jawab: banyak - sedikit, satuan: 'siswa', konsep: 'Cari angka terbesar dan terkecil dalam tabel.', langkah: `Kurangkan ${sedikit} dari ${banyak}.`, cara: `${banyak} − ${sedikit}` })
            : isi({ judul: 'Median', tanya: 'Berapa median pengunjungnya?', jawab: median, satuan: 'siswa', konsep: 'Median adalah nilai tengah setelah data diurutkan.', langkah: `Urutkan: ${urut.join(', ')}. ${urut.length % 2 ? 'Ambil yang di tengah.' : 'Ada dua nilai di tengah, cari rata-ratanya.'}`, cara: urut.length % 2 ? `Nilai tengah dari ${urut.join(', ')}` : `(${urut[tengah - 1]} + ${urut[tengah]}) ÷ 2` }),
        ]),
      thanks: `Rata-rata ${rata} anak sehari. Tidak banyak, tetapi mereka tetap datang. Bapak akan bertanya kepada siswa apa yang mereka inginkan. Besok kemari lagi, ya.`,
    },
    {
      title: 'Suara Para Siswa',
      ask: `Bapak sudah menyebar angket kepada ${c.siswa} siswa. Hasilnya masih berupa persen, dan Bapak ingin tahu berapa anak sebenarnya. Bisa bantu?`,
      make: () =>
        bagian('budi', 2, {
          category: 'Persentase', title: 'Suara Para Siswa', byline: 'Hasil angket perpustakaan',
          prompt: `Ubah hasil angket ${c.siswa} siswa menjadi banyak siswa.`,
          paragraphs: ['Angket itu bertanya: "Apa yang membuatmu mau lebih sering ke perpustakaan?" Setiap siswa memilih satu jawaban.', `Sebanyak ${persen(c.a)} ingin tempat membaca di luar ruangan, dan ${persen(c.b)} ingin lomba resensi buku. Sisanya menjawab belum tahu.`],
        }, [
          baca('Berapa jawaban yang boleh dipilih setiap siswa?', ['Satu jawaban', 'Dua jawaban', 'Sebanyak yang mereka mau'], 'Teks itu menyebut setiap siswa memilih satu jawaban.'),
          isi({ judul: 'Ingin membaca di luar', tanya: 'Berapa siswa yang ingin tempat membaca di luar ruangan?', jawab: suaraA, satuan: 'siswa', konsep: 'Banyak siswa = persen ÷ 100 × jumlah siswa.', langkah: `Hitung ${persen(c.a)} dari ${c.siswa}.`, cara: `${persen(c.a)} × ${c.siswa}` }),
          isi({ judul: 'Ingin lomba resensi', tanya: 'Berapa siswa yang ingin lomba resensi buku?', jawab: suaraB, satuan: 'siswa', konsep: 'Caranya sama: persen ÷ 100 × jumlah siswa.', langkah: `Hitung ${persen(c.b)} dari ${c.siswa}.`, cara: `${persen(c.b)} × ${c.siswa}` }),
          isi({ judul: 'Belum tahu', tanya: 'Berapa siswa yang menjawab belum tahu?', jawab: c.siswa - suaraA - suaraB, satuan: 'siswa', konsep: 'Sisa = semua siswa − yang sudah memilih.', langkah: `Kurangkan ${suaraA} dan ${suaraB} dari ${c.siswa}.`, cara: `${c.siswa} − ${suaraA} − ${suaraB}` }),
        ]),
      thanks: '',
      decide: {
        ask: 'Dananya cukup untuk satu saja. Apa saranmu untuk Pak Budi?',
        options: {
          a: { label: 'Tempat membaca di luar', about: `Dipilih ${suaraA} siswa. Bisa dipakai siapa saja, setiap hari.`, says: 'Membaca di bawah pohon, ya? Bapak masih punya meja kayu di gudang. Besok pagi sudah ada di samping perpustakaan!' },
          b: { label: 'Lomba resensi buku', about: `Dipilih ${suaraB} siswa. Yang ikut pasti membaca sampai selesai.`, says: 'Lomba! Bapak jadi ingat masa muda. Pialanya Bapak pajang mulai besok, supaya semua penasaran.' },
        },
      },
    },
    {
      title: 'Kabar untuk Kepala Sekolah',
      ask: 'Hari ini Bapak sampai kehabisan kursi! Tolong bantu menyusun laporannya. Bapak ingin kepala sekolah melihat angkanya sendiri.',
      make: () =>
        bagian('budi', 3, {
          category: 'Data', title: 'Kabar untuk Kepala Sekolah', byline: 'Rancangan laporan Pak Budi',
          prompt: 'Bandingkan rata-rata pengunjung sebelum dan sesudah perubahan.',
          paragraphs: [
            choice === 'a'
              ? `Sejak ada meja di bawah pohon, buku tamu mencatat ${c.baru} pengunjung dalam ${c.data.length} hari.`
              : `Sejak lomba resensi diumumkan, buku tamu mencatat ${c.baru} pengunjung dalam ${c.data.length} hari.`,
            `Sebelumnya rata-rata pengunjung ${rata} siswa sehari. Angka ini bukan untuk pamer, melainkan bukti bahwa siswa mau membaca kalau suara mereka didengar.`,
          ],
        }, [
          isi({ judul: 'Rata-rata baru', tanya: 'Berapa rata-rata pengunjung sehari sekarang?', jawab: rataBaru, satuan: 'siswa', konsep: 'Rata-rata = jumlah pengunjung ÷ banyak hari.', langkah: `Bagi ${c.baru} dengan ${c.data.length}.`, cara: `${c.baru} ÷ ${c.data.length}` }),
          isi({ judul: 'Kenaikan', tanya: 'Naik berapa siswa sehari dari yang dulu?', jawab: rataBaru - rata, satuan: 'siswa', konsep: 'Kenaikan = rata-rata baru − rata-rata yang dulu.', langkah: `Kurangkan ${rata} dari ${rataBaru}.`, cara: `${rataBaru} − ${rata}` }),
          isi({ judul: 'Persen kenaikan', tanya: 'Berapa persen kenaikannya?', jawab: ((rataBaru - rata) / rata) * 100, satuan: '%', konsep: 'Persen kenaikan = kenaikan ÷ rata-rata yang dulu × 100.', langkah: `Bagi ${rataBaru - rata} dengan ${rata}, lalu kalikan 100.`, cara: `${rataBaru - rata} ÷ ${rata} × 100` }),
          baca('Menurut Pak Budi, angka itu membuktikan apa?', ['Siswa mau membaca kalau suara mereka didengar', 'Perpustakaan lebih baik dari kantin', 'Siswa datang karena disuruh'], 'Pak Budi menulis bahwa siswa mau membaca kalau suara mereka didengar.'),
        ]),
      thanks: 'Kepala sekolah sudah membaca laporannya. Perpustakaan ini tidak jadi gudang! Kursi di dekat jendela itu mulai sekarang Bapak sediakan untukmu.',
    },
  ];
}

/* ---------- Bu Ijah: warung tanpa plastik ---------- */

function ijah(g: GradeLevel, choice: Saran): [Part, Part, Part] {
  const c = byGrade(
    g,
    { sehari: 50, isi: 50, pak: 10000, bawa: 20, potong: 200, tas: 15, harga: 9000, diskon: 0, turun: 60 },
    { sehari: 60, isi: 50, pak: 9000, bawa: 25, potong: 200, tas: 16, harga: 12000, diskon: 0, turun: 75 },
    { sehari: 80, isi: 40, pak: 7500, bawa: 30, potong: 250, tas: 24, harga: 12500, diskon: 10, turun: 65 }
  );
  const lembar = c.sehari * 30;
  const pak = lembar / c.isi;
  const biaya = pak * c.pak;
  const biayaA = c.bawa * 30 * c.potong;
  const biayaB = (c.tas * c.harga * (100 - c.diskon)) / 100;
  const kurang = (lembar * c.turun) / 100;
  const hemat = (kurang / c.isi) * c.pak;
  const keluar = choice === 'a' ? biayaA : biayaB;
  return [
    {
      title: 'Selokan yang Mampet',
      ask: 'Selokan depan warung mampet lagi, dan isinya kantong plastik dari warung Ibu sendiri. Ibu malu. Sebulan itu habis berapa, ya?',
      make: () =>
        bagian('ijah', 1, {
          category: 'Konversi Satuan', title: 'Selokan yang Mampet', byline: 'Cerita Bu Ijah',
          prompt: 'Hitung banyak dan biaya kantong plastik warung selama 30 hari.',
          paragraphs: ['Setiap hujan deras, air di depan warung naik sampai ke teras. Waktu warga kerja bakti, yang diangkat dari selokan hampir semuanya kantong plastik.', `Warung Ibu memakai ${c.sehari} kantong plastik setiap hari. Ibu membelinya per pak. Satu pak berisi ${c.isi} lembar, harganya ${rp(c.pak)}.`],
        }, [
          baca('Apa yang menyumbat selokan itu?', ['Kantong plastik', 'Daun kering', 'Pasir dari jalan'], 'Warga mengangkat kantong plastik dari selokan saat kerja bakti.'),
          isi({ judul: 'Kantong sebulan', tanya: 'Berapa lembar kantong plastik dipakai dalam 30 hari?', jawab: lembar, satuan: 'lembar', konsep: 'Pemakaian sebulan = pemakaian sehari × 30.', langkah: `Kalikan ${c.sehari} dengan 30.`, cara: `${c.sehari} × 30` }),
          isi({ judul: 'Banyak pak', tanya: 'Berapa pak yang harus dibeli?', jawab: pak, satuan: 'pak', konsep: 'Banyak pak = banyak lembar ÷ isi satu pak.', langkah: `Bagi hasil tadi dengan ${c.isi}.`, cara: `${lembar} ÷ ${c.isi}` }),
          isi({ judul: 'Biaya sebulan', tanya: 'Berapa biaya kantong plastik sebulan?', jawab: biaya, satuan: 'Rp', konsep: 'Biaya = banyak pak × harga satu pak.', langkah: `Kalikan ${pak} dengan ${rp(c.pak)}.`, cara: `${pak} × ${rp(c.pak)}` }),
        ]),
      thanks: `Sebanyak itu, dan Ibu membayar ${rp(biaya)} hanya untuk dibuang orang! Harus ada cara lain. Besok kita pikirkan bersama, ya.`,
    },
    {
      title: 'Dua Cara Mengurangi',
      ask: 'Ibu punya dua cara supaya pembeli tidak minta plastik. Dua-duanya butuh biaya. Tolong hitungkan, supaya Ibu tidak asal pilih.',
      make: () =>
        bagian('ijah', 2, {
          category: g === 9 ? 'Persentase' : 'Bilangan', title: 'Dua Cara Mengurangi', byline: 'Catatan Bu Ijah',
          prompt: 'Bandingkan biaya dua cara mengurangi kantong plastik.',
          paragraphs: [`Cara pertama: pembeli yang membawa tas sendiri mendapat potongan ${rp(c.potong)}. Ibu memperkirakan ada ${c.bawa} orang setiap hari, selama 30 hari.`, `Cara kedua: Ibu membeli ${c.tas} tas kain seharga ${rp(c.harga)}${c.diskon ? ` dengan diskon ${c.diskon}%` : ''}, lalu meminjamkannya. Tas itu harus dikembalikan waktu belanja berikutnya.`],
        }, [
          baca('Apa kewajiban orang yang meminjam tas kain?', ['Mengembalikannya waktu belanja berikutnya', 'Mencucinya di warung', 'Membayar sewa setiap hari'], 'Catatan itu meminta tas dikembalikan waktu belanja berikutnya.'),
          isi({ judul: 'Biaya potongan harga', tanya: 'Berapa biaya cara pertama selama 30 hari?', jawab: biayaA, satuan: 'Rp', konsep: 'Biaya = orang sehari × banyak hari × potongan.', langkah: `Hitung ${c.bawa} × 30 × ${rp(c.potong)}.`, cara: `${c.bawa} × 30 × ${rp(c.potong)}` }),
          isi({ judul: 'Biaya tas kain', tanya: 'Berapa biaya membeli semua tas kain?', jawab: biayaB, satuan: 'Rp', konsep: c.diskon ? `Diskon ${c.diskon}% berarti yang dibayar ${100 - c.diskon}%.` : 'Biaya = banyak tas × harga satu tas.', langkah: c.diskon ? `Hitung ${c.tas} × ${rp(c.harga)}, lalu ambil ${100 - c.diskon}%.` : `Kalikan ${c.tas} dengan ${rp(c.harga)}.`, cara: c.diskon ? `${100 - c.diskon}% × ${rp(c.tas * c.harga)}` : `${c.tas} × ${rp(c.harga)}` }),
          isi({ judul: 'Selisih biaya', tanya: 'Berapa selisih kedua biaya itu?', jawab: biayaB - biayaA, satuan: 'Rp', konsep: 'Selisih = biaya yang besar − biaya yang kecil.', langkah: `Kurangkan ${rp(biayaA)} dari ${rp(biayaB)}.`, cara: `${rp(biayaB)} − ${rp(biayaA)}` }),
        ]),
      thanks: '',
      decide: {
        ask: 'Cara mana yang kamu sarankan kepada Bu Ijah?',
        options: {
          a: { label: 'Potongan bagi yang membawa tas', about: `${rp(biayaA)} sebulan. Lebih murah, tetapi dibayar setiap bulan.`, says: 'Orang memang senang dapat potongan. Papan pengumumannya Ibu tulis malam ini, besok sudah berdiri di depan!' },
          b: { label: 'Tas kain pinjaman', about: `${rp(biayaB)} sekali beli. Lebih mahal, tetapi bisa dipakai lama.`, says: 'Sekali beli, dipakai berkali-kali. Ibu suka! Tasnya Ibu ambil sore ini, besok sudah tergantung di depan warung.' },
        },
      },
    },
    {
      title: 'Hujan Pertama',
      ask: 'Semalam hujan deras, dan teras Ibu kering! Coba hitungkan, plastiknya berkurang berapa, dan Ibu jadi hemat atau tidak?',
      make: () =>
        bagian('ijah', 3, {
          category: 'Persentase', title: 'Hujan Pertama', byline: 'Catatan Bu Ijah',
          prompt: 'Hitung kantong plastik yang berkurang dan uang yang dihemat bulan ini.',
          paragraphs: [
            `Dulu warung memakai ${lembar.toLocaleString('id-ID')} kantong plastik sebulan. Sejak ada ${choice === 'a' ? 'potongan harga' : 'tas pinjaman'}, pemakaiannya turun ${c.turun}%.`,
            `Satu pak berisi ${c.isi} lembar dan harganya tetap ${rp(c.pak)}. ${choice === 'a' ? `Bulan ini potongan harga menghabiskan ${rp(biayaA)}.` : `Bulan ini Ibu membayar tas kain ${rp(biayaB)}, dan bulan depan tidak perlu membeli lagi.`} Warga ikut senang karena jalan tidak lagi tergenang.`,
          ],
        }, [
          isi({ judul: 'Kantong yang berkurang', tanya: 'Berapa lembar kantong plastik yang berkurang?', jawab: kurang, satuan: 'lembar', konsep: 'Yang berkurang = persen penurunan × pemakaian yang dulu.', langkah: `Hitung ${c.turun}% dari ${lembar}.`, cara: `${c.turun}% × ${lembar}` }),
          isi({ judul: 'Uang plastik yang dihemat', tanya: 'Berapa uang kantong plastik yang tidak jadi dibelanjakan?', jawab: hemat, satuan: 'Rp', konsep: 'Ubah lembar menjadi pak dulu, baru kalikan harga satu pak.', langkah: `${kurang} ÷ ${c.isi} = ${kurang / c.isi} pak. Kalikan dengan ${rp(c.pak)}.`, cara: `${kurang / c.isi} × ${rp(c.pak)}` }),
          isi({ judul: 'Hemat bersih', tanya: `Berapa hematnya setelah dikurangi biaya ${choice === 'a' ? 'potongan harga' : 'tas kain'}?`, jawab: hemat - keluar, satuan: 'Rp', konsep: 'Hemat bersih = uang yang dihemat − biaya caranya.', langkah: `Kurangkan ${rp(keluar)} dari ${rp(hemat)}.`, cara: `${rp(hemat)} − ${rp(keluar)}` }),
          baca('Mengapa warga ikut senang?', ['Jalan tidak lagi tergenang', 'Harga di warung turun semua', 'Mendapat tas gratis'], 'Catatan itu menyebut warga senang karena jalan tidak lagi tergenang.'),
        ]),
      thanks: 'Ibu berhemat, selokan lancar, dan tetangga tidak kebanjiran. Semua bermula dari kamu yang mau menghitung kantong plastik. Terima kasih, ya.',
    },
  ];
}

export const STORIES: Story[] = [
  { id: 'tini', title: 'Kantin yang Sepi', about: 'Bu Tini hampir menutup kantinnya.', from: PEOPLE.tini, chapter: 1, parts: tini },
  { id: 'jali', title: 'Gerobak Bang Jali', about: 'Bang Jali ingin punya gerobak sendiri.', from: PEOPLE.jali, chapter: 2, parts: jali },
  { id: 'budi', title: 'Perpustakaan yang Sunyi', about: 'Perpustakaan Pak Budi terancam menjadi gudang.', from: PEOPLE.budi, chapter: 2, parts: budi },
  { id: 'ijah', title: 'Warung Tanpa Plastik', about: 'Selokan di depan warung Bu Ijah terus mampet.', from: PEOPLE.ijah, chapter: 3, parts: ijah },
];
export const storyById = (id: string | null | undefined) => STORIES.find((s) => s.id === id) ?? null;

/* ---------- Keadaan ---------- */

export interface Progress {
  /** Parts finished, and the day of the last one. */
  parts: number;
  day: number;
  choice?: Saran;
}
export type StoryLog = Partial<Record<StoryId, Progress>>;
export const EMPTY_STORIES: StoryLog = {};

export type StoryState = 'terkunci' | 'siap' | 'besok' | 'tamat';
type At = { chapter: number; storyCompleted: boolean };

export function storyState(log: StoryLog, s: Story, day: number, at: At): StoryState {
  const p = log[s.id];
  if (!p) return !at.storyCompleted && at.chapter < s.chapter ? 'terkunci' : 'siap';
  if (p.parts >= PARTS) return 'tamat';
  // Life needs a night to move on
  return day > p.day ? 'siap' : 'besok';
}

export const partsDone = (log: StoryLog, s: Story) => log[s.id]?.parts ?? 0;

/** The part that comes next, told the way the pupil's decision left things. */
export function nextPart(log: StoryLog, s: Story, grade: GradeLevel): Part | null {
  const p = log[s.id];
  return s.parts(grade, p?.choice ?? 'a')[p?.parts ?? 0] ?? null;
}

export const tellers = (log: StoryLog, day: number, at: At) => STORIES.filter((s) => storyState(log, s, day, at) === 'siap');

/** Which story a finished worksheet belongs to, if it is the part now due. */
export function storyOf(log: StoryLog, challengeId: string): Story | null {
  return STORIES.find((s) => challengeId === `cerita_${s.id}_${partsDone(log, s) + 1}`) ?? null;
}

export function finishPart(log: StoryLog, id: StoryId, day: number, choice?: Saran): StoryLog {
  const p = log[id];
  const parts = Math.min(PARTS, (p?.parts ?? 0) + 1);
  const made = choice ?? p?.choice;
  return { ...log, [id]: { parts, day, ...(made ? { choice: made } : {}) } };
}

export const storiesTold = (log: StoryLog) => STORIES.filter((s) => partsDone(log, s) === PARTS).length;

/** What was decided is there the next morning, before the last part begins. */
export function signs(log: StoryLog, day: number): Record<StorySign, number> {
  const out = {} as Record<StorySign, number>;
  for (const { id } of STORIES) {
    const p = log[id];
    const up = p !== undefined && (p.parts === PARTS || (p.parts === PARTS - 1 && day > p.day));
    out[`${id}_a`] = +(up && p.choice === 'a');
    out[`${id}_b`] = +(up && p.choice === 'b');
  }
  return out;
}

/* ---------- Simpanan, di samping simpanan utama ---------- */

const KEY = 'koperasi_juara_cerita_v1';
const keyFor = (uid?: string | null) => (uid ? `${KEY}_${uid}` : KEY);

export function parseStories(raw: string | null): StoryLog {
  try {
    const v = JSON.parse(raw ?? 'null');
    const out: StoryLog = {};
    for (const { id } of STORIES) {
      const p = v?.[id];
      if (!p || !Number.isInteger(p.parts) || !Number.isInteger(p.day) || p.parts < 1 || p.parts > PARTS) continue;
      const choice: Saran | undefined = p.choice === 'a' || p.choice === 'b' ? p.choice : undefined;
      // The last part cannot be told without knowing what was decided
      const parts = choice ? p.parts : 1;
      out[id] = { parts, day: p.day, ...(choice ? { choice } : {}) };
    }
    return out;
  } catch {
    return EMPTY_STORIES;
  }
}

export function loadStories(uid?: string | null): StoryLog {
  try {
    return parseStories(localStorage.getItem(keyFor(uid)));
  } catch {
    return EMPTY_STORIES;
  }
}

export function persistStories(log: StoryLog, uid?: string | null) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(log));
  } catch {
    // A full disk costs the stories, not the game
  }
}

export function clearStories(uid?: string | null) {
  try {
    localStorage.removeItem(keyFor(uid));
  } catch {
    // Ignore
  }
}
