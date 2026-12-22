import { CharacterId, GradeLevel, HabitId, InteractableType, ChallengeData } from '../types/game';
import { BEDTIME_FROM, DAY_ENDS, RISE_BY, SCHOOL_ENDS, SCHOOL_OPENS, SLEEP_BY, jam } from './dayCycle';
import {
  generateBankSampah,
  generateBukuHarian,
  generateJadwalPagi,
  generateKelasBuNila,
  generateKerjaBakti,
  generateLabelGizi,
  generateLombaLari,
  generatePojokBaca,
} from './habitChallenges';

/** Tujuh Kebiasaan Anak Indonesia Hebat, in the ministry's own order. */
export interface Habit {
  id: HabitId;
  label: string;
  where: string;
  target: InteractableType;
  also?: InteractableType[];
}

export const HABITS: Habit[] = [
  { id: 'bangun_pagi', label: 'Bangun Pagi', where: `Weker di kamar, sebelum pukul ${jam(RISE_BY)}`, target: 'obj_alarm' },
  { id: 'beribadah', label: 'Beribadah', where: 'Sudut doa di rumah atau musala', target: 'obj_ibadah', also: ['obj_musala'] },
  { id: 'berolahraga', label: 'Berolahraga', where: 'Lapangan warga, pagi sampai sore', target: 'npc_pak_joko' },
  { id: 'makan_sehat', label: 'Makan Sehat dan Bergizi', where: 'Meja makan di rumah', target: 'obj_meja_makan' },
  {
    id: 'gemar_belajar', label: 'Gemar Belajar', where: 'Kelas Bu Nila, Pojok Baca, atau meja belajar di rumah',
    target: 'npc_bu_nila', also: ['obj_pojok_baca', 'obj_meja_belajar'],
  },
  {
    id: 'bermasyarakat', label: 'Bermasyarakat', where: `Balai warga atau bank sampah, mulai ${jam(SCHOOL_ENDS)}`,
    target: 'npc_pak_rt', also: ['obj_bank_sampah'],
  },
  { id: 'tidur_cepat', label: 'Tidur Cepat', where: `Tempat tidur, pukul ${jam(BEDTIME_FROM)}–${jam(SLEEP_BY)}`, target: 'obj_kasur' },
];

/**
 * When each place is in use. A day should have a shape: home at dawn, school
 * through midday, the neighbourhood in the afternoon, home again at night.
 */
export const HOURS: Partial<
  Record<InteractableType, { from: number; to: number; who: CharacterId; name: string; closed: string }>
> = {
  obj_alarm: {
    from: 0, to: RISE_BY, who: 'ibu', name: 'Ibu',
    closed: `Weker berbunyi pukul 04.45 setiap pagi. Susun jadwalmu di sini sebelum pukul ${jam(RISE_BY)}, ya.`,
  },
  npc_pak_joko: {
    from: 0, to: 1065, who: 'pak_joko', name: 'Pak Joko',
    closed: 'Sudah gelap, lapangan licin. Besok pagi kita berlari lagi, ya!',
  },
  npc_bu_nila: {
    from: SCHOOL_OPENS, to: SCHOOL_ENDS, who: 'bu_nila', name: 'Bu Nila',
    closed: `Kelas Ibu berlangsung pukul ${jam(SCHOOL_OPENS)} sampai ${jam(SCHOOL_ENDS)}. Di rumah, kamu bisa belajar di meja belajarmu.`,
  },
  obj_pojok_baca: {
    from: SCHOOL_OPENS, to: 1065, who: 'pak_budi', name: 'Pak Budi',
    closed: 'Perpustakaan sudah tutup. Datang lagi besok, bukunya menunggumu.',
  },
  obj_meja_belajar: {
    from: SCHOOL_ENDS, to: DAY_ENDS, who: 'ibu', name: 'Ibu',
    closed: 'Buku kas baru ditutup setelah koperasi selesai berjualan. Kerjakan di meja ini sepulang sekolah, ya.',
  },
  npc_pak_rt: {
    from: SCHOOL_ENDS, to: BEDTIME_FROM, who: 'pak_rt', name: 'Pak RT',
    closed: `Kegiatan warga mulai pukul ${jam(SCHOOL_ENDS)}. Sekolah dan koperasi dulu, nanti sore kita bertemu lagi.`,
  },
  obj_bank_sampah: {
    from: SCHOOL_ENDS, to: BEDTIME_FROM, who: 'pak_rt', name: 'Pak RT',
    closed: `Bank sampah buka pukul ${jam(SCHOOL_ENDS)} sampai ${jam(BEDTIME_FROM)}.`,
  },
  obj_kasur: { from: BEDTIME_FROM, to: SLEEP_BY + 1, who: 'ibu', name: 'Ibu', closed: '' },
};

export const isOpen = (id: InteractableType, minutes: number) => {
  const h = HOURS[id];
  return !h || (minutes >= h.from && minutes < h.to);
};

/** Where a habit can be done at this hour, if anywhere. */
export const openTarget = (h: Habit, minutes: number) => [h.target, ...(h.also ?? [])].find((id) => isOpen(id, minutes));

/** Why it cannot be done right now: too early to start, or over for today. */
export function closedNote(h: Habit, minutes: number): string | null {
  if (openTarget(h, minutes)) return null;
  const later = [h.target, ...(h.also ?? [])].map((id) => HOURS[id]!.from).filter((from) => from > minutes);
  return later.length ? `Mulai pukul ${jam(Math.min(...later))}` : 'Coba lagi besok';
}

export const HABIT_JOBS: Partial<Record<InteractableType, (grade: GradeLevel) => ChallengeData>> = {
  obj_alarm: generateJadwalPagi,
  npc_pak_joko: generateLombaLari,
  obj_meja_makan: generateLabelGizi,
  npc_bu_nila: generateKelasBuNila,
  obj_pojok_baca: generatePojokBaca,
  obj_meja_belajar: generateBukuHarian,
  npc_pak_rt: generateKerjaBakti,
  obj_bank_sampah: generateBankSampah,
};

export interface HabitLog {
  /** Habits done, by game day. */
  days: Record<number, HabitId[]>;
  /** Reading questions met, and answered right the first time. */
  literasi: { asked: number; firstTry: number };
}

export const EMPTY_LOG: HabitLog = { days: {}, literasi: { asked: 0, firstTry: 0 } };
const KEEP_DAYS = 60;
const IDS = new Set<string>(HABITS.map((h) => h.id));

export const doneOn = (log: HabitLog, day: number): HabitId[] => log.days[day] ?? [];

export function recordHabit(log: HabitLog, day: number, id: HabitId): HabitLog {
  const today = doneOn(log, day);
  if (today.includes(id)) return log;
  const days = { ...log.days, [day]: [...today, id] };
  for (const key of Object.keys(days)) if (Number(key) <= day - KEEP_DAYS) delete days[Number(key)];
  return { ...log, days };
}

export function recordReading(log: HabitLog, asked: number, firstTry: number): HabitLog {
  if (!asked) return log;
  return { ...log, literasi: { asked: log.literasi.asked + asked, firstTry: log.literasi.firstTry + firstTry } };
}

/** A rested, well-fed clerk serves better: five habits or more lift the mood. */
export const HEALTHY_DAY = 5;
export const healthyDayBonus = (done: number) => (done >= HEALTHY_DAY ? 0.2 : 0);

/** What to suggest next, in the order a day runs. */
export function nextHabit(log: HabitLog, day: number, minutes: number) {
  const done = doneOn(log, day);
  return HABITS.find((h) => !done.includes(h.id) && openTarget(h, minutes));
}

/*
 * Kept beside the save rather than in it. The cloud rules pin a save to an
 * exact set of fields, so a new one would make every cloud save be refused.
 */
const KEY = 'koperasi_juara_harian_v1';
const keyFor = (uid?: string | null) => (uid ? `${KEY}_${uid}` : KEY);

/** Anything on disk may be old or edited by hand, so take only what fits. */
export function parseLog(raw: string | null): HabitLog {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<HabitLog> | null;
    const days: HabitLog['days'] = {};
    for (const [day, ids] of Object.entries(v?.days ?? {})) {
      if (/^\d+$/.test(day) && Array.isArray(ids)) days[Number(day)] = [...new Set(ids)].filter((id) => IDS.has(id));
    }
    const asked = Math.max(0, Math.floor(Number(v?.literasi?.asked) || 0));
    const firstTry = Math.min(asked, Math.max(0, Math.floor(Number(v?.literasi?.firstTry) || 0)));
    return { days, literasi: { asked, firstTry } };
  } catch {
    return EMPTY_LOG;
  }
}

export function loadHabitLog(uid?: string | null): HabitLog {
  try {
    return parseLog(localStorage.getItem(keyFor(uid)));
  } catch {
    return EMPTY_LOG;
  }
}

export function persistHabitLog(log: HabitLog, uid?: string | null) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(log));
  } catch {
    // A full disk costs the journal, not the game
  }
}

export function clearHabitLog(uid?: string | null) {
  try {
    localStorage.removeItem(keyFor(uid));
  } catch {
    // Ignore
  }
}
