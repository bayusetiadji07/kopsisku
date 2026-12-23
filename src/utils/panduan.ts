import { STORY_STEPS } from '../data/storyData';
import { GameSaveState, HabitId, InteractableType } from '../types/game';
import { RISE_BY, SCHOOL_OPENS, SLEEP_BY, jam } from './dayCycle';

/** What a newcomer has been shown. Everything else is read from the game itself. */
export interface Panduan {
  on: boolean;
  /** Buku Misi has been opened once. */
  buku: boolean;
}

export const NO_PANDUAN: Panduan = { on: false, buku: false };
export const NEW_PANDUAN: Panduan = { on: true, buku: false };
export const PANDUAN_PAY = { score: 50, saku: 5000 };

/** The part of the screen a step is about. */
export type Spot = 'diri' | 'koperasi' | 'misi';

export interface Situation {
  save: Pick<GameSaveState, 'day' | 'timeMinutes' | 'stepIndex' | 'storyCompleted'>;
  habits: HabitId[];
  /** Pocket money shared out, or none to share. */
  planned: boolean;
  seen: Panduan;
}

interface Step {
  id: string;
  title: string;
  how: (touch: boolean) => string;
  /** Where the arrow leads. Without one it follows the story. */
  target?: InteractableType;
  spot?: Spot;
  done: (s: Situation) => boolean;
  /** Its moment: outside it, the step is passed over. */
  open?: (s: Situation) => boolean;
}

const past = (id: string) => {
  const at = STORY_STEPS.findIndex((s) => s.id === id);
  return ({ save }: Situation) => save.storyCompleted || save.stepIndex > at;
};
const atHome = ({ save }: Situation) => save.timeMinutes < SCHOOL_OPENS && save.stepIndex === 0;
const DUSK = 1065; // 17.45

export const PANDUAN: Step[] = [
  {
    id: 'jadwal',
    title: 'Susun jadwal pagi',
    how: (touch) => `Jam weker ada di sebelahmu. ${touch ? 'Ketuk tombol oranye di kanan bawah' : 'Tekan E'}, lalu jawab soalnya.`,
    target: 'obj_alarm',
    done: (s) => s.habits.includes('bangun_pagi'),
    open: (s) => atHome(s) && s.save.timeMinutes < RISE_BY,
  },
  {
    id: 'ibadah',
    title: 'Berjalan ke sudut doa',
    how: (touch) => `Ikuti panah kuning. ${touch ? 'Geser lingkaran di kiri bawah untuk berjalan' : 'Tekan W A S D atau tombol panah untuk berjalan'}.`,
    target: 'obj_ibadah',
    done: (s) => s.habits.includes('beribadah'),
    open: atHome,
  },
  {
    id: 'sarapan',
    title: 'Sarapan di meja makan',
    how: () => 'Lima cincin di kartumu menunjukkan kondisi badan. Cincin yang hampir habis perlu diisi.',
    target: 'obj_meja_makan',
    spot: 'diri',
    done: (s) => s.habits.includes('makan_sehat'),
    open: atHome,
  },
  {
    id: 'saku',
    title: 'Bagi uang sakumu',
    how: () => 'Ketuk fotomu di kiri atas. Tentukan untuk makan, keperluan, dan tabungan.',
    spot: 'diri',
    done: (s) => s.planned,
  },
  {
    id: 'rahma',
    title: 'Temui Bu Rahma di sekolah',
    how: () => 'Keluar rumah dan ikuti panah kuning. Ketuk peta di kanan atas kalau tersesat.',
    done: past('b1_intro_bu_rahma'),
  },
  {
    id: 'rak',
    title: 'Periksa rak koperasi',
    how: () => 'Masuk ke koperasi beratap hijau. Kas, kepuasan pembeli, dan stoknya selalu terlihat di atas.',
    spot: 'koperasi',
    done: past('b1_check_shelf'),
  },
  {
    id: 'anggaran',
    title: 'Susun anggaran bersama Sari',
    how: () => 'Kerjakan soalnya selangkah demi selangkah. Kalau bingung, buka Petunjuk Bu Rahma.',
    done: past('b1_anggaran'),
  },
  {
    id: 'grosir',
    title: 'Belanja di toko Pak Darto',
    how: () => 'Lewat jalan di timur sekolah. Bandingkan harga per buah sebelum memilih.',
    done: past('b1_go_wholesale'),
  },
  {
    id: 'kemas',
    title: 'Kemas ulang di timbangan',
    how: () => 'Timbangannya ada di toko ini juga. Setelah itu stok dikirim ke koperasi.',
    done: past('b1_kemas'),
  },
  {
    id: 'buku',
    title: 'Buka Buku Misi',
    how: () => 'Misi wajib, misi bonus, latihan, dan nilaimu ada di sini.',
    spot: 'misi',
    done: (s) => s.seen.buku,
  },
  {
    id: 'tidur',
    title: 'Pulang dan tidur',
    how: () => `Hari mulai gelap. Tidur paling lambat pukul ${jam(SLEEP_BY)} supaya besok bangun segar.`,
    target: 'obj_kasur',
    done: (s) => s.save.day > 1,
    open: (s) => s.save.timeMinutes >= DUSK,
  },
];

/** What to show now: the night comes first once it is dark, whatever is left undone. */
export function panduanStep(s: Situation): (Step & { no: number }) | null {
  if (!s.seen.on || s.save.day > 1) return null;
  const last = PANDUAN.length - 1;
  const at = s.save.timeMinutes >= DUSK ? last : PANDUAN.findIndex((p) => !p.done(s) && (p.open?.(s) ?? true));
  return at < 0 ? null : { ...PANDUAN[at], no: at + 1 };
}

const KEY = 'koperasi_juara_panduan_v1';
const keyFor = (uid?: string | null) => (uid ? `${KEY}_${uid}` : KEY);

/** No record means an older game, whose player needs no introduction. */
export function parsePanduan(raw: string | null): Panduan {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<Panduan> | null;
    return { on: v?.on === true, buku: v?.buku === true };
  } catch {
    return NO_PANDUAN;
  }
}

export function loadPanduan(uid?: string | null): Panduan {
  try {
    return parsePanduan(localStorage.getItem(keyFor(uid)));
  } catch {
    return NO_PANDUAN;
  }
}

export function persistPanduan(p: Panduan, uid?: string | null) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(p));
  } catch {
    // A full disk costs the guide, not the game
  }
}

export function clearPanduan(uid?: string | null) {
  try {
    localStorage.removeItem(keyFor(uid));
  } catch {
    // Ignore
  }
}
