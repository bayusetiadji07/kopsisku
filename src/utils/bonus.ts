import { ChallengeData, CharacterId, ChapterNumber, GradeLevel, InteractableType, MapId } from '../types/game';
import {
  generateDendaBuku,
  generateKaos,
  generateKlasemen,
  generateListrik,
  generateMading,
  generateMenuHemat,
  generateMuatan,
  generatePengumuman,
  generateRecehan,
  generateRonda,
  generateStruk,
  generateTimbang,
} from './bonusChallenges';

/**
 * Favours for the people of the school and the village. They stand beside the
 * story: nothing waits for them, but each pays in score and pocket money, and
 * can be done again on another day for half as much.
 */

export interface Person {
  id: InteractableType;
  speaker: CharacterId;
  name: string;
  role: string;
  map: MapId;
}

/** Everyone who may ask for something. */
export const PEOPLE = {
  ibu: { id: 'npc_ibu', speaker: 'ibu', name: 'Ibu', role: 'Di rumah', map: 'school' },
  tini: { id: 'npc_bu_tini', speaker: 'bu_tini', name: 'Bu Tini', role: 'Ibu Kantin', map: 'school' },
  joko: { id: 'npc_pak_joko', speaker: 'pak_joko', name: 'Pak Joko', role: 'Guru PJOK', map: 'school' },
  ijah: { id: 'npc_bu_ijah', speaker: 'bu_ijah', name: 'Bu Ijah', role: 'Pemilik Warung Kampung', map: 'school' },
  jali: { id: 'npc_bang_jali', speaker: 'bang_jali', name: 'Bang Jali', role: 'Pedagang Pasar Pagi', map: 'school' },
  nila: { id: 'npc_bu_nila', speaker: 'bu_nila', name: 'Bu Nila', role: 'Guru Bahasa Indonesia', map: 'school' },
  budi: { id: 'npc_pak_budi', speaker: 'pak_budi', name: 'Pak Budi', role: 'Penjaga Perpustakaan', map: 'school' },
  sari: { id: 'npc_sari', speaker: 'sari', name: 'Sari', role: 'Bendahara Koperasi', map: 'school' },
  dimas: { id: 'npc_dimas', speaker: 'dimas', name: 'Dimas', role: 'Ketua OSIS', map: 'school' },
  rt: { id: 'npc_pak_rt', speaker: 'pak_rt', name: 'Pak RT', role: 'Ketua Rukun Tetangga', map: 'school' },
  darto: { id: 'npc_pak_darto', speaker: 'pak_darto', name: 'Pak Darto', role: 'Pemilik Toko Grosir', map: 'wholesale' },
  rahma: { id: 'npc_bu_rahma', speaker: 'bu_rahma', name: 'Bu Rahma', role: 'Guru Pembina Koperasi', map: 'school' },
} satisfies Record<string, Person>;

export interface BonusMission {
  id: string;
  title: string;
  from: Person;
  /** What they say when asking. */
  ask: string;
  make: (grade: GradeLevel) => ChallengeData;
  /** Where the result has to be taken afterwards, if anywhere. */
  then?: { to: Person; task: string; says: string };
  /** What the giver, or the one it was brought to, says at the end. */
  thanks: string;
  /** Extra score on top of the points for the answers, and pocket money. */
  score: number;
  saku: number;
  chapter: ChapterNumber;
}

export const BONUS: BonusMission[] = [
  {
    id: 'struk', title: 'Struk Belanja Ibu', from: PEOPLE.ibu, chapter: 1, score: 100, saku: 5000, make: generateStruk,
    ask: 'Nak, struk belanja Ibu kok terasa janggal. Kamu kan pengurus koperasi, tolong periksa hitungannya, ya.',
    then: { to: PEOPLE.ijah, task: 'Tunjukkan struk yang benar kepada Bu Ijah', says: 'Aduh, benar juga! Bu Ijah salah kali tadi. Ini kelebihannya, dan salam buat ibumu.' },
    thanks: 'Terima kasih sudah bicara baik-baik. Jujur begini yang membuat orang percaya pada koperasimu.',
  },
  {
    id: 'menu', title: 'Paket Hemat Bu Tini', from: PEOPLE.tini, chapter: 1, score: 100, saku: 5000, make: generateMenuHemat,
    ask: 'Anak-anak minta paket makan siang yang murah. Ibu punya idenya, tetapi belum yakin hitungannya. Bantu Ibu, ya?',
    thanks: 'Pas sekali! Besok papan paketnya Ibu pasang. Ini sedikit uang lelah untukmu.',
  },
  {
    id: 'klasemen', title: 'Klasemen Voli Antarkelas', from: PEOPLE.joko, chapter: 1, score: 100, saku: 4000, make: generateKlasemen,
    ask: 'Bapak punya catatan pertandingannya, tetapi kolom poinnya terkena hujan. Sebelum lari, bantu Bapak menyusun klasemennya!',
    then: { to: PEOPLE.dimas, task: 'Serahkan klasemen kepada Dimas untuk ditempel', says: 'Wah, klasemennya sudah jadi! Semua kelas menunggu ini sejak kemarin.' },
    thanks: 'Langsung kutempel di mading. Terima kasih sudah mengantarkannya!',
  },
  {
    id: 'listrik', title: 'Token Listrik Warung', from: PEOPLE.ijah, chapter: 2, score: 110, saku: 6000, make: generateListrik,
    ask: 'Token listrik warung Ibu baru diisi, eh sudah bunyi lagi. Coba hitungkan, sebulan itu habis berapa?',
    thanks: 'Oh, begitu cara menghitungnya. Mulai besok pintu kulkas Ibu tempeli tulisan! Ini untuk jajanmu.',
  },
  {
    id: 'timbang', title: 'Bruto, Tara, Neto', from: PEOPLE.jali, chapter: 2, score: 110, saku: 6000, make: generateTimbang,
    ask: 'Pisang Abang baru datang. Bantu menimbang, ya, supaya pembeli tidak ikut membayar keranjangnya!',
    then: { to: PEOPLE.tini, task: 'Antar contoh pisang ke kantin Bu Tini', says: 'Pisang dari Bang Jali? Manis dan beratnya jelas. Ibu pesan untuk pisang goreng besok.' },
    thanks: 'Sampaikan terima kasih Ibu ke Bang Jali. Ini upahmu, ia sudah menitipkannya.',
  },
  {
    id: 'pengumuman', title: 'Pengumuman yang Kurang Lengkap', from: PEOPLE.nila, chapter: 2, score: 110, saku: 4000, make: generatePengumuman,
    ask: 'Pengumuman lomba ini harus dicetak hari ini, tetapi Ibu merasa ada yang kurang. Matamu masih segar, coba baca.',
    then: { to: PEOPLE.budi, task: 'Tempel pengumuman di perpustakaan Pak Budi', says: 'Pengumuman lomba bercerita? Tempel di dekat pintu saja, supaya semua membacanya.' },
    thanks: 'Tulisannya jelas dan lengkap. Bapak jadi ingin ikut bercerita!',
  },
  {
    id: 'denda', title: 'Buku yang Terlambat Kembali', from: PEOPLE.budi, chapter: 3, score: 120, saku: 5000, make: generateDendaBuku,
    ask: 'Rafi tidak berani mengembalikan buku karena takut dendanya besar. Tolong hitung yang sebenarnya, supaya ia tenang.',
    thanks: 'Ternyata tidak seberat yang ia bayangkan. Bukunya kembali, dan Rafi mau membaca lagi.',
  },
  {
    id: 'recehan', title: 'Menukar Uang Receh', from: PEOPLE.sari, chapter: 3, score: 120, saku: 5000, make: generateRecehan,
    ask: 'Laci kita kehabisan uang kecil. Kemarin ada yang diberi permen sebagai kembalian, dan aku malu sekali. Bantu aku menukar uang, ya.',
    thanks: 'Beres! Besok semua pembeli menerima kembalian yang benar.',
  },
  {
    id: 'kaos', title: 'Kaos Panitia Pentas', from: PEOPLE.dimas, chapter: 3, score: 120, saku: 6000, make: generateKaos,
    ask: 'Aku mau memesan kaos panitia, tetapi tagihannya bikin bingung. Ada diskon, ada tambahan ukuran. Hitungkan, dong!',
    then: { to: PEOPLE.rahma, task: 'Mintakan persetujuan Bu Rahma', says: 'Rinciannya jelas, diskonnya juga tepat. Ibu setuju, asal contohnya dilihat dulu.' },
    thanks: 'Bagus. Begini caranya mengajukan anggaran: lengkap dan bisa diperiksa.',
  },
  {
    id: 'ronda', title: 'Jadwal Ronda dan Iuran Warga', from: PEOPLE.rt, chapter: 4, score: 130, saku: 7000, make: generateRonda,
    ask: 'Warga bertanya kapan semua kelompok ronda bisa berkumpul, dan berapa sisa kasnya. Bapak pusing menghitungnya sendirian.',
    thanks: 'Hebat. Malam itu Bapak siapkan wedang jahe. Kamu juga boleh mampir bersama ibumu.',
  },
  {
    id: 'muatan', title: 'Muatan Pikap Pak Darto', from: PEOPLE.darto, chapter: 4, score: 130, saku: 7000, make: generateMuatan,
    ask: 'Bapak harus mengantar kardus ke beberapa sekolah. Kalau salah hitung, bensinnya habis di jalan. Bantu Bapak, ya!',
    thanks: 'Tepat! Bapak jadi bisa pulang sebelum magrib. Ini bagianmu.',
  },
  {
    id: 'mading', title: 'Kabar Koperasi di Mading', from: PEOPLE.rahma, chapter: 4, score: 130, saku: 5000, make: generateMading,
    ask: 'Mading perlu berita tentang koperasi kita. Ibu mau kamu yang menulisnya, lengkap dengan rata-rata dan mediannya.',
    then: { to: PEOPLE.nila, task: 'Mintakan suntingan Bu Nila', says: 'Beritanya singkat dan angkanya benar. Ibu hanya mengubah satu koma.' },
    thanks: 'Tulisan yang jujur seperti ini yang dicari pembaca. Teruskan menulis, ya.',
  },
];

export const bonusById = (id: string | null | undefined) => BONUS.find((b) => b.id === id) ?? null;

/* ---------- Keadaan ---------- */

export interface BonusLog {
  /** The day each favour was last done, and how often altogether. */
  done: Record<string, { day: number; times: number }>;
  /** The favour in hand; `solved` once only the errand is left. */
  active: { id: string; solved: boolean } | null;
}

export const EMPTY_BONUS: BonusLog = { done: {}, active: null };

export type BonusState = 'terkunci' | 'baru' | 'ulang' | 'jalan' | 'besok';

export function bonusState(log: BonusLog, m: BonusMission, day: number, at: { chapter: number; storyCompleted: boolean }): BonusState {
  if (log.active?.id === m.id) return 'jalan';
  if (!at.storyCompleted && at.chapter < m.chapter) return 'terkunci';
  const past = log.done[m.id];
  if (!past) return 'baru';
  return past.day === day ? 'besok' : 'ulang';
}

/** Half pay for a favour done before, in whole thousands the shops can use. */
export const rewardOf = (log: BonusLog, m: BonusMission) =>
  log.done[m.id] ? { score: Math.round(m.score / 2), saku: Math.floor(m.saku / 2000) * 1000 } : { score: m.score, saku: m.saku };

/** One favour at a time, so the arrow always has one place to point. */
export function takeBonus(log: BonusLog, id: string): BonusLog {
  return log.active ? log : { ...log, active: { id, solved: false } };
}

export const dropBonus = (log: BonusLog): BonusLog => ({ ...log, active: null });

/** Where the favour in hand leads now, and what there is to do there. */
export function bonusStop(log: BonusLog): { mission: BonusMission; at: Person; task: string } | null {
  const mission = bonusById(log.active?.id);
  if (!mission) return null;
  return log.active!.solved && mission.then
    ? { mission, at: mission.then.to, task: mission.then.task }
    : { mission, at: mission.from, task: `Bantu ${mission.from.name}: ${mission.title}` };
}

export function finishBonus(log: BonusLog, day: number): BonusLog {
  if (!log.active) return log;
  const { id } = log.active;
  return { active: null, done: { ...log.done, [id]: { day, times: (log.done[id]?.times ?? 0) + 1 } } };
}

/** Whoever has a favour to ask right now, for the marks over their heads. */
export function askers(log: BonusLog, day: number, at: { chapter: number; storyCompleted: boolean }): BonusMission[] {
  if (log.active) return [];
  return BONUS.filter((m) => ['baru', 'ulang'].includes(bonusState(log, m, day, at)));
}

export const bonusDone = (log: BonusLog) => BONUS.filter((b) => log.done[b.id]).length;

/* ---------- Simpanan, di samping simpanan utama seperti jurnal ---------- */

const KEY = 'koperasi_juara_bonus_v1';
const keyFor = (uid?: string | null) => (uid ? `${KEY}_${uid}` : KEY);

/** Anything on disk may be old or edited by hand, so take only what fits. */
export function parseBonus(raw: string | null): BonusLog {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<BonusLog> | null;
    const done: BonusLog['done'] = {};
    for (const { id } of BONUS) {
      const d = v?.done?.[id];
      if (d && Number.isInteger(d.day) && Number.isInteger(d.times) && d.times > 0) done[id] = { day: d.day, times: d.times };
    }
    const mission = bonusById(v?.active?.id);
    return { done, active: mission ? { id: mission.id, solved: Boolean(v!.active!.solved) && Boolean(mission.then) } : null };
  } catch {
    return EMPTY_BONUS;
  }
}

export function loadBonus(uid?: string | null): BonusLog {
  try {
    return parseBonus(localStorage.getItem(keyFor(uid)));
  } catch {
    return EMPTY_BONUS;
  }
}

export function persistBonus(log: BonusLog, uid?: string | null) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(log));
  } catch {
    // A full disk costs the list of favours, not the game
  }
}

export function clearBonus(uid?: string | null) {
  try {
    localStorage.removeItem(keyFor(uid));
  } catch {
    // Ignore
  }
}
