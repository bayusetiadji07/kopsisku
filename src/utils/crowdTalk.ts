import { ChallengeData, GradeLevel, TimePhase } from '../types/game';
import { pick, stepped } from './shopChallenges';
import { formatRibuan, formatRupiah as rp } from './storage';

/** Small talk with whoever happens to walk by. */
const PUPIL: Record<TimePhase, string[]> = {
  SUBUH: ['Pagi sekali kamu bangun!'],
  PAGI: ['Hai! Hari ini kopsis buka, kan? Aku mau beli pulpen.', 'Tadi pagi aku sarapan nasi goreng. Kamu sudah sarapan?', 'Aku belum hafal rumus persen. Nanti ajari aku, ya!', 'Bu Nila suka kalau kita membaca teksnya dua kali.'],
  ISTIRAHAT: ['Antrean kopsis panjang, tapi pelayanannya ramah.', 'Aku bawa bekal dari rumah, jadi uang sakuku bisa kutabung.', 'Nasi pecel Bu Tini paling enak kalau datang lebih awal.', 'Jangan lupa minum, ya. Panas sekali hari ini.'],
  SIANG: ['Sebentar lagi pulang. Kamu piket sampai jam berapa?', 'Aku pinjam buku cerita di Pojok Baca. Seru!', 'Aku menyisihkan dua ribu setiap hari untuk beli sepatu.'],
  PULANG: ['Ayo main ke lapangan! Pak Joko mengajak lomba lari.', 'Sampah plastik di rumahku kubawa ke bank sampah.', 'Sore begini enaknya jalan lewat pematang sawah.'],
  MALAM: ['Aku mau pulang dulu, sudah malam.'],
};
const ADULT = [
  'Wah, pengurus kopsis, ya? Rajin sekali. Semoga lancar.',
  'Harga cabai di pasar naik lagi. Untung kami menanam sendiri.',
  'Hari Minggu ada kerja bakti di balai warga. Ikut, ya.',
  'Anak saya juga sekolah di SMPN 3 Besuki. Titip salam buat gurunya.',
  'Uang saku jangan dihabiskan sekaligus, Nak. Sisihkan sedikit untuk ditabung.',
  'Hati-hati menyeberang. Jalan sini mulai ramai.',
];

export const smallTalk = (pupil: boolean, phase: TimePhase) => pick(pupil ? PUPIL[phase] : ADULT);

/** One quick sum a schoolmate might really ask, answered in one step. */
export function generateTanyaTeman(name: string, grade: GradeLevel): ChallengeData {
  const base = (prompt: string, category: ChallengeData['category']) => ({
    id: 'tanya_teman',
    category,
    stationKind: 'kebiasaan' as const,
    stationTitle: `Pertanyaan ${name}`,
    chapterLabel: 'Membantu Teman',
    prompt,
    contextData: [],
    minutes: 3,
    cashDeltaCorrect: 0,
    cashDeltaWrong: 0,
    satisfactionDeltaCorrect: 0.05,
    satisfactionDeltaWrong: 0,
  });

  if (grade === 7) {
    const price = pick([1500, 2000, 2500]);
    const n = pick([2, 3, 4]);
    const answer = 10000 - price * n;
    return stepped(base(`“Uangku ${rp(10000)}. Aku mau beli ${n} pensil, harganya ${rp(price)} satu. Nanti sisa berapa, ya?”`, 'Bilangan'), [
      {
        title: 'Sisa uang', prompt: `Berapa sisa uang ${name}?`, inputType: 'currency', inputLabel: 'Sisa uang', inputPlaceholder: 'Contoh: 3000', expectedAnswer: answer,
        hints: {
          konsep: 'Sisa uang = uang yang dibawa − total belanja.',
          langkah: `Hitung dulu harga ${n} pensil, lalu kurangkan dari ${rp(10000)}.`,
          pembahasan: `${n} × ${formatRibuan(price)} = ${formatRibuan(price * n)}. ${formatRibuan(10000)} − ${formatRibuan(price * n)} = ${rp(answer)}.`,
        },
        explanation: `Sisa uangnya ${rp(answer)}.`,
      },
    ]);
  }
  if (grade === 8) {
    const daily = pick([2000, 2500, 3000]);
    const days = pick([12, 16, 20]);
    const target = daily * days;
    return stepped(base(`“Aku ingin beli buku seharga ${rp(target)}. Kalau menabung ${rp(daily)} setiap hari, berapa hari baru cukup?”`, 'Proporsi'), [
      {
        title: 'Lama menabung', prompt: 'Berapa hari ia harus menabung?', inputType: 'number', inputLabel: 'Lama menabung', unitSuffix: 'hari', expectedAnswer: days,
        hints: {
          konsep: 'Lama menabung = harga barang ÷ tabungan setiap hari.',
          langkah: `Bagi ${formatRibuan(target)} dengan ${formatRibuan(daily)}.`,
          pembahasan: `${formatRibuan(target)} ÷ ${formatRibuan(daily)} = ${days} hari.`,
        },
        explanation: `Ia perlu menabung ${days} hari.`,
      },
    ]);
  }
  const pocket = pick([10000, 15000, 20000]);
  const pct = pick([20, 30, 40]);
  const saved = (pocket * pct) / 100;
  return stepped(base(`“Uang sakuku ${rp(pocket)}. Aku ingin menabung ${pct}% setiap hari. Dalam 5 hari sekolah, terkumpul berapa?”`, 'Persentase'), [
    {
      title: 'Tabungan 5 hari', prompt: 'Berapa tabungannya setelah 5 hari?', inputType: 'currency', inputLabel: 'Tabungan', inputPlaceholder: 'Contoh: 12000', expectedAnswer: saved * 5,
      hints: {
        konsep: 'Persen berarti bagian dari seratus. Cari tabungan sehari dulu.',
        langkah: `Hitung ${pct}% dari ${formatRibuan(pocket)}, lalu kalikan 5.`,
        pembahasan: `${pct}% × ${formatRibuan(pocket)} = ${formatRibuan(saved)}. Dalam 5 hari: ${formatRibuan(saved)} × 5 = ${rp(saved * 5)}.`,
      },
      explanation: `Tabungannya menjadi ${rp(saved * 5)}.`,
    },
  ]);
}
