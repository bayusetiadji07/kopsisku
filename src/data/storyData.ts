import {
  ChapterNumber,
  CutsceneData,
  DialogLine,
  GameSaveState,
  GradeLevel,
  QuestStep,
  UniformOption,
} from '../types/game';
import { WAKE_EARLY } from '../utils/dayCycle';
import { createEmptyCategoryStats } from '../utils/storage';
import { HOME_WAKE, TILE_SIZE } from '../world/mapData';

export const UNIFORM_OPTIONS: UniformOption[] = [
  {
    id: 'smp-biru',
    label: 'Putih Biru SMP',
    description: 'Seragam harian SMP klasik dengan dasi biru tua.',
    shirtHex: '#F8FAFC',
    bottomHex: '#1E3A8A',
    accentHex: '#2563EB',
    shirtNum: 0xf8fafc,
    bottomNum: 0x1e3a8a,
    accentNum: 0x2563eb,
  },
  {
    id: 'batik-hijau',
    label: 'Batik Nusantara',
    description: 'Kemeja batik hijau zamrud khas hari Rabu & Kamis.',
    shirtHex: '#0F766E',
    bottomHex: '#1E293B',
    accentHex: '#F59E0B',
    shirtNum: 0x0f766e,
    bottomNum: 0x1e293b,
    accentNum: 0xf59e0b,
  },
  {
    id: 'pramuka',
    label: 'Seragam Pramuka',
    description: 'Cokelat muda lengkap dengan hasduk merah putih.',
    shirtHex: '#D6B384',
    bottomHex: '#5C3A21',
    accentHex: '#DC2626',
    shirtNum: 0xd6b384,
    bottomNum: 0x5c3a21,
    accentNum: 0xdc2626,
  },
  {
    id: 'osis-merah',
    label: 'Rompi Pengurus',
    description: 'Kemeja putih dengan rompi merah bata pengurus koperasi.',
    shirtHex: '#B91C1C',
    bottomHex: '#1E3A8A',
    accentHex: '#FBBF24',
    shirtNum: 0xb91c1c,
    bottomNum: 0x1e3a8a,
    accentNum: 0xfbbf24,
  },
];

export const GRADE_LEVEL_OPTIONS: {
  grade: GradeLevel;
  label: string;
  subtitle: string;
}[] = [
  {
    grade: 7,
    label: 'Kelas 7 (Dasar)',
    subtitle: 'Angka bulat, lusin/kodi, dan persentase dasar (10%, 20%).',
  },
  {
    grade: 8,
    label: 'Kelas 8 (Menengah)',
    subtitle: 'Gros, diskon bertingkat, pembulatan Rp500, dan grafik.',
  },
  {
    grade: 9,
    label: 'Kelas 9 (Mahir)',
    subtitle: 'Multi-satuan, persentase perubahan, dan SHU proporsional kompleks.',
  },
];

export const CHAPTER_TITLES: Record<ChapterNumber, string> = {
  1: 'Bab 1: Rak yang Kosong',
  2: 'Bab 2: Harga yang Adil',
  3: 'Bab 3: Jam Istirahat yang Sibuk',
  4: 'Bab 4: Buku Kas yang Hilang',
  5: 'Bab 5: Pesanan OSIS',
  6: 'Bab 6: Hari Pembagian SHU',
};

export const STORY_STEPS: QuestStep[] = [
  {
    id: 'b1_intro_bu_rahma',
    chapter: 1,
    chapterTitle: 'Bab 1 · Rak yang Kosong',
    objective: 'Temui Bu Rahma di depan Koperasi Sekolah',
    hint: 'Bu Rahma berdiri di depan Koperasi beratap hijau, di utara lapangan. Ikuti panah kuning di tanah.',
    targetId: 'npc_bu_rahma',
    targetMap: 'school',
  },
  {
    id: 'b1_check_shelf',
    chapter: 1,
    chapterTitle: 'Bab 1 · Rak yang Kosong',
    objective: 'Periksa kondisi rak kosong di dalam Koperasi',
    hint: 'Masuk ke Koperasi Sekolah dan periksa Rak Alat Tulis.',
    targetId: 'obj_rak_tulis',
    targetMap: 'school',
  },
  {
    id: 'b1_anggaran',
    chapter: 1,
    chapterTitle: 'Bab 1 · Rak yang Kosong',
    objective: 'Susun anggaran belanja bersama Sari',
    hint: 'Sari ada di dalam Koperasi. Sisihkan dana cadangan dulu sebelum menghitung belanja.',
    targetId: 'npc_sari',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b1_anggaran',
  },
  {
    id: 'b1_go_wholesale',
    chapter: 1,
    chapterTitle: 'Bab 1 · Rak yang Kosong',
    objective: 'Belanja stok pertama di Toko Grosir Pak Darto',
    hint: 'Keluar melalui jalan timur sekolah menuju Toko Grosir Pak Darto, lalu bicara dengannya.',
    targetId: 'npc_pak_darto',
    targetMap: 'wholesale',
    requiresChallenge: true,
    challengeId: 'challenge_b1_grosir',
  },
  {
    id: 'b1_kemas',
    chapter: 1,
    chapterTitle: 'Bab 1 · Rak yang Kosong',
    objective: 'Kemas ulang barang karungan di timbangan Toko Grosir',
    hint: 'Timbangan ada di sisi kanan Toko Grosir Pak Darto. Membeli karungan lalu mengemasnya sendiri lebih hemat.',
    targetId: 'obj_timbangan',
    targetMap: 'wholesale',
    requiresChallenge: true,
    challengeId: 'challenge_b1_kemas',
  },
  {
    id: 'b2_talk_sari',
    chapter: 2,
    chapterTitle: 'Bab 2 · Harga yang Adil',
    objective: 'Kembali ke Koperasi dan temui Sari',
    hint: 'Gunakan jalan pulang ke sekolah, lalu masuk ke Koperasi untuk menemui Sari.',
    targetId: 'npc_sari',
    targetMap: 'school',
  },
  {
    id: 'b2_hpp_margin',
    chapter: 2,
    chapterTitle: 'Bab 2 · Harga yang Adil',
    objective: 'Hitung harga jual dari harga pokok sebelum menulis papan harga',
    hint: 'Koperasi membeli per lusin tetapi menjual per buah. Cari harga pokok satu buah dulu, baru tambahkan keuntungan yang diminta Bu Rahma.',
    targetId: 'obj_papan_harga',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b2_hpp',
  },
  {
    id: 'b2_survei_warung',
    chapter: 2,
    chapterTitle: 'Bab 2 · Harga yang Adil',
    objective: 'Belajar strategi harga dari Bu Ijah di warung kampung',
    hint: 'Keluar lewat gerbang selatan, lalu belok kiri. Warung hijau Bu Ijah ada di seberang jalan. Ikuti panah kuning di tanah.',
    targetId: 'npc_bu_ijah',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b2_warung',
  },
  {
    id: 'b2_pasar',
    chapter: 2,
    chapterTitle: 'Bab 2 · Harga yang Adil',
    objective: 'Bandingkan diskon bertingkat di Pasar Pagi',
    hint: 'Lapak Bang Jali ada di pasar, di seberang jalan sebelah timur. Diskon 20% lalu 10% tidak sama dengan 30%.',
    targetId: 'npc_bang_jali',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b2_pasar',
  },
  {
    id: 'b2_poster',
    chapter: 2,
    chapterTitle: 'Bab 2 · Harga yang Adil',
    objective: 'Periksa poster promosi bersama Bu Nila',
    hint: 'Kelas Bu Nila ada di sisi barat sekolah. Poster yang baik menarik sekaligus jujur.',
    targetId: 'npc_bu_nila',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b2_poster',
  },
  {
    id: 'b2_price_board',
    chapter: 2,
    chapterTitle: 'Bab 2 · Harga yang Adil',
    objective: 'Atur harga jual di Papan Harga Koperasi',
    hint: 'Periksa Papan Harga di dinding dalam Koperasi dan hitung harga jual bulat Rp500 terdekat.',
    targetId: 'obj_papan_harga',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b2_harga',
  },
  {
    id: 'b3_talk_rahma',
    chapter: 3,
    chapterTitle: 'Bab 3 · Jam Istirahat yang Sibuk',
    objective: 'Bicara dengan Bu Rahma saat bel istirahat berbunyi',
    hint: 'Temui Bu Rahma sebelum melayani antrean pembeli di Koperasi.',
    targetId: 'npc_bu_rahma',
    targetMap: 'school',
  },
  {
    id: 'b3_piket',
    chapter: 3,
    chapterTitle: 'Bab 3 · Jam Istirahat yang Sibuk',
    objective: 'Susun jadwal piket kasir bersama Sari',
    hint: 'Sari ada di dalam Koperasi. Semua pengurus harus mendapat giliran yang sama banyak.',
    targetId: 'npc_sari',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b3_piket',
  },
  {
    id: 'b3_kedaluwarsa',
    chapter: 3,
    chapterTitle: 'Bab 3 · Jam Istirahat yang Sibuk',
    objective: 'Selamatkan snack yang hampir kedaluwarsa dengan diskon',
    hint: 'Periksa Rak Snack. Barang yang kedaluwarsa lusa lebih baik dijual murah daripada terbuang percuma.',
    targetId: 'obj_rak_snack',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b3_kedaluwarsa',
  },
  {
    id: 'b3_resep_kantin',
    chapter: 3,
    chapterTitle: 'Bab 3 · Jam Istirahat yang Sibuk',
    objective: 'Bantu Bu Tini menghitung resep es untuk satu sekolah',
    hint: 'Kantin Bu Tini ada tepat di sebelah timur Koperasi.',
    targetId: 'npc_bu_tini',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b3_resep',
  },
  {
    id: 'b3_cashier_rush',
    chapter: 3,
    chapterTitle: 'Bab 3 · Jam Istirahat yang Sibuk',
    objective: 'Layani antrean siswa di Meja Kasir Koperasi',
    hint: 'Berdiri di depan Meja Kasir Koperasi dan tekan Aksi (E) untuk menghitung total, diskon, dan kembalian.',
    targetId: 'obj_kasir',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b3_istirahat',
  },
  {
    id: 'b3_pesan_stok',
    chapter: 3,
    chapterTitle: 'Bab 3 · Jam Istirahat yang Sibuk',
    objective: 'Pesan stok lewat HP di gudang sebelum rak kosong',
    hint: 'Gudang ada di sebelah timur kantin. Hitung kebutuhan sampai pesanan datang.',
    targetId: 'obj_gudang',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b3_stok',
  },
  {
    id: 'b4_sari_panic',
    chapter: 4,
    chapterTitle: 'Bab 4 · Buku Kas yang Hilang',
    objective: 'Temui Sari yang tampak kebingungan di Koperasi',
    hint: 'Bicara dengan Sari di dalam Koperasi.',
    targetId: 'npc_sari',
    targetMap: 'school',
  },
  {
    id: 'b4_laci',
    chapter: 4,
    chapterTitle: 'Bab 4 · Buku Kas yang Hilang',
    objective: 'Hitung uang di laci kasir',
    hint: 'Buka Meja Kasir. Pisahkan modal kembalian dari hasil penjualan.',
    targetId: 'obj_kasir',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b4_laci',
  },
  {
    id: 'b4_stok_opname',
    chapter: 4,
    chapterTitle: 'Bab 4 · Buku Kas yang Hilang',
    objective: 'Lakukan stok opname: cocokkan catatan buku dengan hitungan rak',
    hint: 'Hitung sendiri barang di Rak Alat Tulis, lalu bandingkan dengan jumlah yang tertulis di buku stok.',
    targetId: 'obj_rak_tulis',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b4_opname',
  },
  {
    id: 'b4_buku_utang',
    chapter: 4,
    chapterTitle: 'Bab 4 · Buku Kas yang Hilang',
    objective: 'Bereskan Buku Utang di pojok Koperasi',
    hint: 'Meja kecil di dekat pintu Koperasi. Jumlahkan utangnya, lalu susun cicilan yang adil.',
    targetId: 'obj_buku_utang',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b4_utang',
  },
  {
    id: 'b4_survei',
    chapter: 4,
    chapterTitle: 'Bab 4 · Buku Kas yang Hilang',
    objective: 'Olah angket kepuasan pembeli bersama Dimas',
    hint: 'Dimas ada di tepi lapangan sekolah dengan hasil angket OSIS.',
    targetId: 'npc_dimas',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b4_survei',
  },
  {
    id: 'b4_audit_kasir',
    chapter: 4,
    chapterTitle: 'Bab 4 · Buku Kas yang Hilang',
    objective: 'Periksa Buku Kas & Grafik Penjualan di Meja Kasir',
    hint: 'Interaksi dengan Meja Kasir Koperasi untuk menemukan kesalahan catat dan persentase perubahan.',
    targetId: 'obj_kasir',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b4_bukukas',
  },
  {
    id: 'b5_dimas_order',
    chapter: 5,
    chapterTitle: 'Bab 5 · Pesanan OSIS',
    objective: 'Temui Dimas (Ketua OSIS) di dekat Lapangan Sekolah',
    hint: 'Dimas menunggu di tepi lapangan untuk membahas pesanan Pentas Seni.',
    targetId: 'npc_dimas',
    targetMap: 'school',
  },
  {
    id: 'b5_impas',
    chapter: 5,
    chapterTitle: 'Bab 5 · Pesanan OSIS',
    objective: 'Hitung berapa tiket Pentas Seni yang harus terjual',
    hint: 'Bicara lagi dengan Dimas. Cari titik impas acara itu.',
    targetId: 'npc_dimas',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b5_impas',
  },
  {
    id: 'b5_titipan',
    chapter: 5,
    chapterTitle: 'Bab 5 · Pesanan OSIS',
    objective: 'Hitung bagi hasil barang titipan siswa',
    hint: 'Temui Sari. Ada siswa menitipkan dagangan, dan koperasi mengambil sebagian hasil penjualan sebagai jasa.',
    targetId: 'npc_sari',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b5_titipan',
  },
  {
    id: 'b5_panen_kebun',
    chapter: 5,
    chapterTitle: 'Bab 5 · Pesanan OSIS',
    objective: 'Hitung hasil panen Kebun Sekolah untuk bazar Pentas Seni',
    hint: 'Kebun ada di selatan jalan sekolah, di sebelah parkiran sepeda.',
    targetId: 'obj_kebun',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b5_kebun',
  },
  {
    id: 'b5_stan',
    chapter: 5,
    chapterTitle: 'Bab 5 · Pesanan OSIS',
    objective: 'Rancang denah stan bazar bersama Pak RT',
    hint: 'Pak RT ada di balai warga, di selatan kampung. Baca skala denahnya dengan teliti.',
    targetId: 'npc_pak_rt',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b5_stan',
  },
  {
    id: 'b5_plan_order',
    chapter: 5,
    chapterTitle: 'Bab 5 · Pesanan OSIS',
    objective: 'Hitung pesanan lusin/kodi Pentas Seni bersama Pak Darto',
    hint: 'Pergi ke Toko Grosir Pak Darto di jalan timur dan hitung kebutuhan satuannya.',
    targetId: 'npc_pak_darto',
    targetMap: 'wholesale',
    requiresChallenge: true,
    challengeId: 'challenge_b5_osis',
  },
  {
    id: 'b6_rahma_final',
    chapter: 6,
    chapterTitle: 'Bab 6 · Hari Pembagian SHU',
    objective: 'Temui Bu Rahma di Koperasi untuk laporan akhir semester',
    hint: 'Kembali ke Sekolah dan bicara dengan Bu Rahma.',
    targetId: 'npc_bu_rahma',
    targetMap: 'school',
  },
  {
    id: 'b6_simpanan',
    chapter: 6,
    chapterTitle: 'Bab 6 · Hari Pembagian SHU',
    objective: 'Hitung total simpanan anggota, modal koperasi selama ini',
    hint: 'Temui Bu Rahma. Simpanan pokok dibayar sekali saat mendaftar, simpanan wajib dibayar tiap bulan.',
    targetId: 'npc_bu_rahma',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b6_simpanan',
  },
  {
    id: 'b6_ramal_perpus',
    chapter: 6,
    chapterTitle: 'Bab 6 · Hari Pembagian SHU',
    objective: 'Baca data pengunjung bersama Pak Budi di Perpustakaan',
    hint: 'Perpustakaan beratap biru ada di ujung timur sekolah.',
    targetId: 'npc_pak_budi',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b6_data',
  },
  {
    id: 'b6_laba_rugi',
    chapter: 6,
    chapterTitle: 'Bab 6 · Hari Pembagian SHU',
    objective: 'Susun laporan laba rugi bersama Sari',
    hint: 'Sari sudah mengumpulkan semua catatan satu semester di dalam Koperasi.',
    targetId: 'npc_sari',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b6_laba',
  },
  {
    id: 'b6_kuorum',
    chapter: 6,
    chapterTitle: 'Bab 6 · Hari Pembagian SHU',
    objective: 'Baca undangan Rapat Anggota bersama Bu Nila',
    hint: 'Kelas Bu Nila ada di sisi barat sekolah. Rapat hanya sah bila syaratnya terpenuhi.',
    targetId: 'npc_bu_nila',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b6_kuorum',
  },
  {
    id: 'b6_shu_kasir',
    chapter: 6,
    chapterTitle: 'Bab 6 · Hari Pembagian SHU',
    objective: 'Hitung pembagian SHU proporsional 5 anggota di Meja Kasir',
    hint: 'Interaksi dengan Meja Kasir Koperasi untuk menghitung jasa modal dan jasa usaha.',
    targetId: 'obj_kasir',
    targetMap: 'school',
    requiresChallenge: true,
    challengeId: 'challenge_b6_shu',
  },
];

/**
 * Saves store a position in STORY_STEPS, and missions get added between
 * others. When the numbering has moved, restart the chapter the player was on:
 * repeating a mission is a nuisance, skipping a chapter breaks the story.
 */
export function reconcileStoryStep(save: GameSaveState): GameSaveState {
  if (save.storyCompleted || STORY_STEPS[save.stepIndex]?.chapter === save.chapter) return save;
  const stepIndex = STORY_STEPS.findIndex((s) => s.chapter === save.chapter);
  return stepIndex < 0 ? save : { ...save, stepIndex };
}

export function getStepDialog(stepId: string, playerName: string): DialogLine[] {
  const p = playerName || 'Pengurus';
  switch (stepId) {
    case 'b1_intro_bu_rahma':
      return [
        {
          speakerId: 'bu_rahma',
          speakerName: 'Bu Rahma',
          speakerRole: 'Guru Pembina Koperasi',
          expression: 'happy',
          text: `Selamat pagi, ${p}! Syukurlah kamu bersedia menjadi pengurus baru Koperasi Sekolah kita.`,
        },
        {
          speakerId: 'bu_rahma',
          speakerName: 'Bu Rahma',
          speakerRole: 'Guru Pembina Koperasi',
          expression: 'annoyed',
          text: 'Kas kita tinggal Rp150.000, rak banyak yang kosong, dan catatan kemarin berantakan. Kepala Sekolah memberi waktu sampai Pentas Seni akhir semester!',
        },
        {
          speakerId: 'bu_rahma',
          speakerName: 'Bu Rahma',
          speakerRole: 'Guru Pembina Koperasi',
          expression: 'normal',
          text: 'Ayo mulai dengan memeriksa kondisi rak kosong di dalam Koperasi.',
        },
      ];
    case 'b1_check_shelf':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'annoyed',
          text: `Lihat deh ${p}... Rak alat tulis dan camilan hampir kosong melompong.`,
        },
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'normal',
          text: 'Nanti kita belanja di Toko Grosir Pak Darto lewat jalan timur sekolah. Hati-hati, ia menjual per lusin, kodi, dan gros, dan "promo"-nya kadang malah lebih mahal!',
        },
      ];
    case 'b1_go_wholesale':
      return [
        {
          speakerId: 'pak_darto',
          speakerName: 'Pak Darto',
          speakerRole: 'Pemilik Toko Grosir',
          expression: 'happy',
          text: `Halo pengurus baru! Mau kulakan stok buat Koperasi? Bapak jual per lusin, kodi, dan gros ya. Coba bandingkan penawaran Bapak dengan teliti!`,
        },
      ];
    case 'b1_complete_after':
      return [
        {
          speakerId: 'pak_darto',
          speakerName: 'Pak Darto',
          speakerRole: 'Pemilik Toko Grosir',
          expression: 'happy',
          text: `Wah, jago berhitung juga kamu, ${p}! Kardus stok langsung Bapak kirim ke Koperasi. Nanti lihat kardusnya masuk ke rak ya!`,
        },
      ];
    case 'b2_talk_sari':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'happy',
          text: `Hore! Kardus barang dari Pak Darto sudah masuk dan rak penuh lagi! Sekarang kita tentukan harga jual yang adil. Mulai dari menghitung modal tiap barang, ya.`,
        },
      ];
    case 'b2_hpp_margin':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'normal',
          text: `Sebelum menulis papan harga, kita harus tahu dulu modal satu barang, ${p}. Kita belinya per paket, tapi jualnya per buah. Bantu aku menghitungnya ya!`,
        },
      ];
    case 'b2_price_board':
      return [
        {
          speakerId: 'player',
          speakerName: p,
          speakerRole: 'Pengurus Koperasi',
          expression: 'normal',
          text: 'Mari kita hitung harga jual berdasarkan persentase keuntungan lalu dibulatkan ke Rp500 terdekat.',
        },
      ];
    case 'b2_complete_after':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'happy',
          text: 'Mantap! Papan harga sudah terpasang rapi. Sebentar lagi bel istirahat berbunyi!',
        },
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'normal',
          text: 'Kas kita jangan disimpan saja. Buka tombol Kembangkan: di sana ada syarat setiap tahap koperasi dan perabot yang bisa dibeli. Kulkas laris saat panas, dan perabotnya nanti benar-benar terpasang di sini.',
        },
      ];
    case 'b3_talk_rahma':
      return [
        {
          speakerId: 'bu_rahma',
          speakerName: 'Bu Rahma',
          speakerRole: 'Guru Pembina Koperasi',
          expression: 'happy',
          text: `Kringgg! Waktunya melayani pembeli, ${p}! Siswa-siswa datang membawa daftar belanjaan. Segera layani mereka di Meja Kasir ya!`,
        },
      ];
    case 'b3_kedaluwarsa':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'annoyed',
          text: `${p}, lihat tanggal di rak camilan ini! Beberapa barang kedaluwarsa lusa. Kita diskon saja supaya cepat laku. Kira-kira berapa uang yang masuk?`,
        },
      ];
    case 'b3_cashier_rush':
      return [
        {
          speakerId: 'siswa',
          speakerName: 'Pembeli Antrean',
          speakerRole: 'Siswa SMPN 3 Besuki',
          expression: 'normal',
          text: 'Permisi Kak pengurus! Ini daftar belanjaanku, tolong hitung total dan kembaliannya ya.',
        },
      ];
    case 'b3_complete_after':
      return [
        {
          speakerId: 'bu_rahma',
          speakerName: 'Bu Rahma',
          speakerRole: 'Guru Pembina Koperasi',
          expression: 'happy',
          text: `Bagus sekali, ${p}! Siswa senang dengan pelayanan yang ramah dan hitungan yang pas.`,
        },
      ];
    case 'b4_sari_panic':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'annoyed',
          text: `Gawat ${p}! Ada angka di Buku Kas yang tidak cocok dengan grafik penjualan asli! Ayo kita periksa bersama di Meja Kasir.`,
        },
      ];
    case 'b4_stok_opname':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'normal',
          text: `Sebelum memeriksa buku kas, kita stok opname dulu, ${p}. Aku sudah menghitung barang di rak satu per satu, tapi jumlahnya berbeda dari catatan.`,
        },
      ];
    case 'b4_audit_kasir':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'annoyed',
          text: 'Tolong bandingkan tabel Buku Kas dengan Grafik Batang penjualan untuk mencari hari yang salah, lalu hitung persentase perubahannya!',
        },
      ];
    case 'b4_complete_after':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'happy',
          text: `Leganya! Makasih sudah bantu audit buku kas, ${p}. Sekarang catatan keuangan kita akurat 100%!`,
        },
      ];
    case 'b5_dimas_order':
      return [
        {
          speakerId: 'dimas',
          speakerName: 'Dimas',
          speakerRole: 'Ketua OSIS',
          expression: 'happy',
          text: `Hai ${p}! Untuk Pentas Seni akhir semester, OSIS mau pesan perlengkapan dalam jumlah besar lewat koperasi. Silakan hitung kebutuhannya ke Toko Pak Darto ya!`,
        },
      ];
    case 'b5_titipan':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'happy',
          text: `${p}, ada siswa yang menitipkan dagangan di koperasi! Kita dapat jasa titip beberapa persen, sisanya hak dia. Tolong hitung uang yang harus kita serahkan ya.`,
        },
      ];
    case 'b5_plan_order':
      return [
        {
          speakerId: 'pak_darto',
          speakerName: 'Pak Darto',
          speakerRole: 'Pemilik Toko Grosir',
          expression: 'happy',
          text: `Siap bantu pesanan OSIS, ${p}! Ingat konversi lusin dan kodi supaya jumlahnya pas tanpa kurang.`,
        },
      ];
    case 'b5_complete_after':
      return [
        {
          speakerId: 'pak_darto',
          speakerName: 'Pak Darto',
          speakerRole: 'Pemilik Toko Grosir',
          expression: 'happy',
          text: 'Pesanan Pentas Seni OSIS sudah Bapak kirim ke sekolah! Koperasi kalian makin maju!',
        },
      ];
    case 'b6_rahma_final':
      return [
        {
          speakerId: 'bu_rahma',
          speakerName: 'Bu Rahma',
          speakerRole: 'Guru Pembina Koperasi',
          expression: 'happy',
          text: `Kita sampai di akhir semester, ${p}. Sebelum Rapat Anggota kita rapikan dulu semua angkanya: simpanan, data pembeli, laporan laba rugi, lalu pembagian SHU yang adil.`,
        },
      ];
    case 'b6_simpanan':
      return [
        {
          speakerId: 'bu_rahma',
          speakerName: 'Bu Rahma',
          speakerRole: 'Guru Pembina Koperasi',
          expression: 'happy',
          text: `Sebelum membagi SHU, kita lihat dulu dari mana modal koperasi berasal, ${p}. Ada simpanan pokok dan simpanan wajib dari semua anggota. Coba hitung totalnya.`,
        },
      ];
    case 'b6_shu_kasir':
      return [
        {
          speakerId: 'dimas',
          speakerName: 'Dimas',
          speakerRole: 'Ketua OSIS',
          expression: 'happy',
          text: 'Semua anggota sudah berkumpul menunggu hasil perhitungan SHU yang adil. Ayo hitung dengan teliti!',
        },
      ];
    case 'b2_survei_warung':
      return [
        {
          speakerId: 'bu_ijah',
          speakerName: 'Bu Ijah',
          speakerRole: 'Pemilik Warung Kampung',
          expression: 'happy',
          text: `Eh, ini ${p} dari koperasi sekolah ya? Sini, Ibu ajari rahasia warung. Harga paling mahal itu belum tentu paling untung!`,
        },
        {
          speakerId: 'bu_ijah',
          speakerName: 'Bu Ijah',
          speakerRole: 'Pemilik Warung Kampung',
          expression: 'normal',
          text: `Ibu sudah coba tiga harga dan mencatat berapa yang laku. Coba kamu hitung, harga mana yang labanya paling besar.`,
        },
      ];
    case 'b3_resep_kantin':
      return [
        {
          speakerId: 'bu_tini',
          speakerName: 'Bu Tini',
          speakerRole: 'Ibu Kantin',
          expression: 'happy',
          text: `${p}, untung kamu datang! Besok pesanan es Ibu banyak sekali. Resepnya cuma untuk beberapa gelas, padahal rasanya harus tetap sama.`,
        },
        {
          speakerId: 'bu_tini',
          speakerName: 'Bu Tini',
          speakerRole: 'Ibu Kantin',
          expression: 'normal',
          text: `Bantu Ibu hitung gulanya, modalnya, dan untungnya ya. Habis itu, antrean koperasi menunggumu!`,
        },
      ];
    case 'b4_buku_utang':
      return [
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'annoyed',
          text: `Satu lagi, ${p}. Buku Utang ini belum pernah dijumlahkan. Banyak yang bilang "catat dulu ya", lalu lupa.`,
        },
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'normal',
          text: `Kita hitung totalnya, lalu buat cicilan yang tidak memberatkan. Menagih juga harus sopan dan adil.`,
        },
      ];
    case 'b5_panen_kebun':
      return [
        {
          speakerId: 'dimas',
          speakerName: 'Dimas',
          speakerRole: 'Ketua OSIS',
          expression: 'happy',
          text: `${p}! Kebun sekolah panen tepat waktu. Hasilnya mau kita jual di bazar Pentas Seni lewat koperasi.`,
        },
        {
          speakerId: 'dimas',
          speakerName: 'Dimas',
          speakerRole: 'Ketua OSIS',
          expression: 'normal',
          text: `Kita perlu tahu luas kebunnya, berat panennya, dan kira-kira berapa uangnya. Yuk, ukur bareng!`,
        },
      ];
    case 'b6_ramal_perpus':
      return [
        {
          speakerId: 'pak_budi',
          speakerName: 'Pak Budi',
          speakerRole: 'Penjaga Perpustakaan',
          expression: 'happy',
          text: `Selamat datang di perpustakaan, ${p}. Bapak rajin mencatat pengunjung yang mampir jajan ke koperasi kalian.`,
        },
        {
          speakerId: 'pak_budi',
          speakerName: 'Pak Budi',
          speakerRole: 'Penjaga Perpustakaan',
          expression: 'normal',
          text: `Data itu seperti buku: ada ceritanya kalau kita mau membaca. Coba baca grafik ini untuk laporan akhir semester.`,
        },
      ];
    case 'b1_anggaran':
      return [
        { speakerId: 'sari', speakerName: 'Sari', speakerRole: 'Bendahara Koperasi', expression: 'normal', text: `Sebelum berangkat, kita susun anggaran dulu, ${p}. Kas kita sedikit, jadi salah belanja sekali saja bisa repot.` },
        { speakerId: 'sari', speakerName: 'Sari', speakerRole: 'Bendahara Koperasi', expression: 'happy', text: `Bu Rahma meninggalkan catatan di lemari kas. Ayo kita baca bersama.` },
      ];
    case 'b1_kemas':
      return [
        { speakerId: 'pak_darto', speakerName: 'Pak Darto', speakerRole: 'Pemilik Toko Grosir', expression: 'happy', text: `Mau lebih hemat lagi, ${p}? Beli karungan, lalu kemas sendiri di timbangan ini. Asal hitungannya benar, untungnya lumayan.` },
      ];
    case 'b2_pasar':
      return [
        { speakerId: 'bang_jali', speakerName: 'Bang Jali', speakerRole: 'Pedagang Pasar Pagi', expression: 'happy', text: `Mampir, ${p}! Lapak Abang lagi banting harga. Ada diskon, masih ditambah diskon lagi!` },
        { speakerId: 'bang_jali', speakerName: 'Bang Jali', speakerRole: 'Pedagang Pasar Pagi', expression: 'normal', text: `Tapi jangan asal senang. Hitung dulu, benar tidak lebih murah dari lapak sebelah.` },
      ];
    case 'b2_poster':
      return [
        { speakerId: 'bu_nila', speakerName: 'Bu Nila', speakerRole: 'Guru Bahasa Indonesia', expression: 'happy', text: `Koperasi mau memasang poster di mading? Ibu bantu periksa bahasanya, ${p}.` },
        { speakerId: 'bu_nila', speakerName: 'Bu Nila', speakerRole: 'Guru Bahasa Indonesia', expression: 'normal', text: `Teks persuasif boleh membujuk, tetapi isinya harus benar. Angka diskonnya juga harus tepat.` },
      ];
    case 'b3_piket':
      return [
        { speakerId: 'sari', speakerName: 'Sari', speakerRole: 'Bendahara Koperasi', expression: 'annoyed', text: `Kemarin aku menjaga kasir sendirian sampai tidak sempat makan, ${p}. Kita perlu jadwal piket yang adil.` },
        { speakerId: 'sari', speakerName: 'Sari', speakerRole: 'Bendahara Koperasi', expression: 'normal', text: `Ini hasil kesepakatan pengurus. Tolong susun pembagiannya.` },
      ];
    case 'b3_pesan_stok':
      return [
        { speakerId: 'player', speakerName: p, speakerRole: 'Pengurus Koperasi', expression: 'normal', text: `Istirahat tadi ramai sekali. Kalau stok tidak dipesan sekarang, rak bisa kosong sebelum kiriman datang.` },
      ];
    case 'b4_laci':
      return [
        { speakerId: 'sari', speakerName: 'Sari', speakerRole: 'Bendahara Koperasi', expression: 'annoyed', text: `Jangan panik dulu, kata Bu Rahma. Mulai dari yang bisa dipegang: uang di laci. Hitung lembar demi lembar, ya.` },
      ];
    case 'b4_survei':
      return [
        { speakerId: 'dimas', speakerName: 'Dimas', speakerRole: 'Ketua OSIS', expression: 'happy', text: `${p}! Angket kepuasan koperasi sudah terkumpul. Ada pujian, ada juga keluhan.` },
        { speakerId: 'dimas', speakerName: 'Dimas', speakerRole: 'Ketua OSIS', expression: 'normal', text: `Bantu aku membacanya. Dari sini kelihatan kenapa penjualan ada yang naik dan ada yang turun.` },
      ];
    case 'b5_impas':
      return [
        { speakerId: 'dimas', speakerName: 'Dimas', speakerRole: 'Ketua OSIS', expression: 'normal', text: `Satu lagi yang membuatku susah tidur, ${p}. Sewa panggungnya mahal. Berapa tiket yang harus laku supaya OSIS tidak rugi?` },
      ];
    case 'b5_stan':
      return [
        { speakerId: 'pak_rt', speakerName: 'Pak RT', speakerRole: 'Ketua Rukun Tetangga', expression: 'happy', text: `Lapangan boleh dipakai untuk bazar, ${p}. Warga juga senang kalau sekolah ramai.` },
        { speakerId: 'pak_rt', speakerName: 'Pak RT', speakerRole: 'Ketua Rukun Tetangga', expression: 'normal', text: `Tapi jalan darurat harus tetap kosong. Coba kamu hitung berapa stan yang muat.` },
      ];
    case 'b6_laba_rugi':
      return [
        { speakerId: 'sari', speakerName: 'Sari', speakerRole: 'Bendahara Koperasi', expression: 'happy', text: `Semua nota satu semester sudah kukumpulkan, ${p}! Tinggal menyusun laporannya. Dari situ kita tahu berapa SHU yang bisa dibagi.` },
      ];
    case 'b6_kuorum':
      return [
        { speakerId: 'bu_nila', speakerName: 'Bu Nila', speakerRole: 'Guru Bahasa Indonesia', expression: 'happy', text: `Undangan Rapat Anggota sudah jadi, ${p}. Sebelum disebar, pastikan kamu paham isinya, karena nanti kamu yang memimpin penghitungan suara.` },
      ];
    case 'b6_epilogue':
      return [
        {
          speakerId: 'bu_rahma',
          speakerName: 'Bu Rahma',
          speakerRole: 'Guru Pembina Koperasi',
          expression: 'happy',
          text: `SHU sudah terbagi adil, ${p}. Sekarang Rapat Anggota akan menilai koperasi kita dari empat hal: nilai koperasi, ketelitian berhitung, kepuasan pembeli, dan perkembangannya.`,
        },
        {
          speakerId: 'sari',
          speakerName: 'Sari',
          speakerRole: 'Bendahara Koperasi',
          expression: 'happy',
          text: 'Apa pun hasilnya, perjalanan kita belum selesai. Kita masih bisa mengembangkan koperasi sampai menjadi percontohan bagi sekolah lain. Ayo dengarkan keputusannya!',
        },
      ];
    default:
      return [];
  }
}

export function getChapterCutscene(
  chapter: ChapterNumber,
  kind: 'start' | 'end',
  playerName: string
): CutsceneData {
  const p = playerName || 'Pengurus';
  const map: Record<ChapterNumber, { start: CutsceneData; end: CutsceneData }> = {
    1: {
      start: {
        chapter: 1,
        kind: 'start',
        title: 'Bab 1 · Rak yang Kosong',
        subtitle: 'Pagi Pertama di SMPN 3 Besuki',
        narration: `Kas koperasi menipis dan rak hampir kosong. Sebagai pengurus baru, ${p} harus mengenal kondisi koperasi dan belanja stok pertama di Toko Grosir Pak Darto.`,
        speakerId: 'bu_rahma',
        expression: 'normal',
      },
      end: {
        chapter: 1,
        kind: 'end',
        title: 'Bab 1 Tuntas!',
        subtitle: 'Stok Pertama Berhasil Dibeli',
        narration: `Kardus buku dan camilan dari Pak Darto meluncur menuju Koperasi Sekolah. Saatnya menentukan harga jual yang adil!`,
        speakerId: 'pak_darto',
        expression: 'happy',
      },
    },
    2: {
      start: {
        chapter: 2,
        kind: 'start',
        title: 'Bab 2 · Harga yang Adil',
        subtitle: 'Menata Papan Harga Koperasi',
        narration: `Rak koperasi kembali terisi penuh! Kini ${p} dan Sari perlu menghitung harga jual dari persentase keuntungan agar tetap ramah di kantong siswa.`,
        speakerId: 'sari',
        expression: 'happy',
      },
      end: {
        chapter: 2,
        kind: 'end',
        title: 'Bab 2 Tuntas!',
        subtitle: 'Papan Harga Terpasang Rapi',
        narration: `Semua barang kini memiliki label harga bulat yang jelas. Bel istirahat sebentar lagi berbunyi—siap-siap melayani pembeli!`,
        speakerId: 'sari',
        expression: 'happy',
      },
    },
    3: {
      start: {
        chapter: 3,
        kind: 'start',
        title: 'Bab 3 · Jam Istirahat yang Sibuk',
        subtitle: 'Bel Berbunyi, Koperasi Ramai!',
        narration: `Murid-murid berbondong-bondong masuk ke Koperasi Sekolah dan mengantre di depan meja kasir. Hitung total, diskon, dan kembalian dengan cermat!`,
        speakerId: 'bu_rahma',
        expression: 'happy',
      },
      end: {
        chapter: 3,
        kind: 'end',
        title: 'Bab 3 Tuntas!',
        subtitle: 'Antrean Istirahat Terlayani',
        narration: `Senyum puas murid-murid dan koin yang masuk ke laci kasir membuat koperasi kembali hidup!`,
        speakerId: 'siswa',
        expression: 'happy',
      },
    },
    4: {
      start: {
        chapter: 4,
        kind: 'start',
        title: 'Bab 4 · Buku Kas yang Hilang',
        subtitle: 'Selisih Catatan Keuangan',
        narration: `Siang harinya, Sari panik karena catatan buku kas tidak cocok dengan grafik penjualan asli. Saatnya ${p} membantu melakukan audit!`,
        speakerId: 'sari',
        expression: 'annoyed',
      },
      end: {
        chapter: 4,
        kind: 'end',
        title: 'Bab 4 Tuntas!',
        subtitle: 'Catatan Keuangan Akurat',
        narration: `Angka yang keliru ditemukan dan persentase perubahan penjualan berhasil dihitung. Kepercayaan seluruh sekolah makin kuat!`,
        speakerId: 'sari',
        expression: 'happy',
      },
    },
    5: {
      start: {
        chapter: 5,
        kind: 'start',
        title: 'Bab 5 · Pesanan OSIS',
        subtitle: 'Persiapan Pentas Seni Akhir Semester',
        narration: `Dimas sang Ketua OSIS datang membawa pesanan besar untuk Pentas Seni. Jika sukses, koperasi punya bekal kuat untuk Rapat Anggota!`,
        speakerId: 'dimas',
        expression: 'happy',
      },
      end: {
        chapter: 5,
        kind: 'end',
        title: 'Bab 5 Tuntas!',
        subtitle: 'Pesanan OSIS Siap Dikirim',
        narration: `Seluruh perlengkapan Pentas Seni terpenuhi tepat waktu! Kini tiba acara puncak akhir semester.`,
        speakerId: 'dimas',
        expression: 'happy',
      },
    },
    6: {
      start: {
        chapter: 6,
        kind: 'start',
        title: 'Bab 6 · Hari Pembagian SHU',
        subtitle: 'Akhir Semester & Pentas Seni',
        narration: `Pentas Seni berlangsung meriah! Sebagai tugas pamungkas, hitung pembagian Sisa Hasil Usaha (SHU) secara proporsional bagi 5 anggota koperasi.`,
        speakerId: 'bu_rahma',
        expression: 'happy',
      },
      end: {
        chapter: 6,
        kind: 'end',
        title: 'Bab 6 Tuntas!',
        subtitle: 'Rapat Anggota Dimulai',
        narration: `Semua anggota berkumpul di Rapat Anggota. Kepala sekolah membuka laporan akhir semester dan bersiap menyampaikan keputusannya.`,
        speakerId: 'bu_rahma',
        expression: 'happy',
      },
    },
  };

  return map[chapter][kind];
}

export function createInitialSaveState(
  name: string,
  uniform: UniformOption['id'],
  gradeLevel: GradeLevel = 7,
  gender: 'male' | 'female' = 'female'
): GameSaveState {
  return {
    profile: {
      name: name.trim() || (gender === 'male' ? 'Bima' : 'Alya'),
      uniform,
      gradeLevel,
      gender,
    },
    currentMap: 'school',
    playerX: Math.round(HOME_WAKE.x * TILE_SIZE),
    playerY: Math.round(HOME_WAKE.y * TILE_SIZE),
    chapter: 1,
    stepIndex: 0,
    storyCompleted: false,
    cash: 150000,
    satisfaction: 4.0,
    numeracyPoints: 0,
    categoryStats: createEmptyCategoryStats(),
    day: 1,
    timeMinutes: WAKE_EARLY,
    stock: {
      alatTulis: 10,
      snack: 5,
      atribut: 15,
    },
    upgrades: { rak: 0, kulkas: 0, etalase: 0, gudang: 0 },
    pricesSet: false,
    challengesSolved: 0,
    soundEnabled: true,
    bgmVolume: 0.6,
    queueTimerEnabled: true,
    pendingDeliveryBoxes: false,
  };
}
