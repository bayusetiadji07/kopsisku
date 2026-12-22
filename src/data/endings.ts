import { CharacterExpression, EndingTier } from '../types/game';

/** What the members' meeting decides, for each way the semester can go. */
export interface Ending {
  title: string;
  kicker: string;
  color: string;
  story: (name: string) => string;
  ahead: string;
  faces: { player: CharacterExpression; rahma: CharacterExpression; sari: CharacterExpression; dimas: CharacterExpression };
}

export const ENDINGS: Record<EndingTier, Ending> = {
  juara: {
    title: 'Koperasi Juara Percontohan!',
    kicker: 'Hasil terbaik',
    color: '#0F766E',
    story: (n) =>
      `Tim penilai kabupaten datang ke SMPN 3 Besuki. Mereka melihat rak yang penuh, buku kas yang cocok, dan antrean yang tertib. Koperasi yang dulu hampir ditutup kini menjadi tempat belajar sekolah lain, dan ${n} diminta menceritakan caranya.`,
    ahead: 'Semua sasaran tercapai. Pertahankan, dan naikkan skormu di papan peringkat.',
    faces: { player: 'happy', rahma: 'happy', sari: 'happy', dimas: 'happy' },
  },
  baik: {
    title: 'Koperasi Terpercaya',
    kicker: 'Hasil baik',
    color: '#1D4ED8',
    story: (n) =>
      `Kepala sekolah menutup map rencana penutupan koperasi. Kas sehat, hitungan rapi, dan pembeli puas. Rapat Anggota sepakat menunjuk ${n} memimpin satu semester lagi, dengan satu cita-cita: menjadi koperasi percontohan.`,
    ahead: 'Penuhi sasaran di bawah ini untuk menjadi Koperasi Juara Percontohan.',
    faces: { player: 'happy', rahma: 'happy', sari: 'happy', dimas: 'happy' },
  },
  cukup: {
    title: 'Koperasi Bertahan',
    kicker: 'Hasil cukup',
    color: '#B45309',
    story: (n) =>
      `Koperasi tetap buka. Kepala sekolah memberi satu semester lagi untuk membuktikan bahwa koperasi bisa berdiri sendiri. Sari sudah menandai catatan yang perlu diperbaiki, dan ${n} tahu harus mulai dari mana.`,
    ahead: 'Perbaiki yang masih kurang, lalu minta Bu Rahma menilai lagi.',
    faces: { player: 'happy', rahma: 'happy', sari: 'normal', dimas: 'normal' },
  },
  pas_pasan: {
    title: 'Koperasi dalam Pembinaan',
    kicker: 'Hasil kurang',
    color: '#57534E',
    story: (n) =>
      `Koperasi belum ditutup, tetapi hanya boleh buka saat istirahat dan setiap belanja diperiksa Bu Rahma. "Kesalahan yang dicatat bisa diperbaiki," kata Bu Rahma. ${n} masih punya kesempatan membangun kepercayaan itu lagi.`,
    ahead: 'Mulai dari yang paling tertinggal, lalu minta Bu Rahma menilai lagi.',
    faces: { player: 'normal', rahma: 'normal', sari: 'annoyed', dimas: 'normal' },
  },
};
