import { InteractableType, MapId } from '../types/game';

/** How the body rests while something is being done. */
export type Sikap = 'berdiri' | 'duduk' | 'simpuh' | 'baring';

/** What the hands are busy with. */
export type Laku =
  | 'diam'
  | 'tidur'
  | 'doa'
  | 'makan'
  | 'minum'
  | 'baca'
  | 'tulis'
  | 'mandi'
  | 'olahraga'
  | 'ambil'
  | 'layani'
  | 'tunjuk'
  | 'siram'
  | 'angkat'
  | 'telepon'
  | 'sapu'
  | 'sapa';

/** A place made for sitting, kneeling, lying or standing in, in tiles. */
export interface Tempat {
  map: MapId;
  x: number;
  y: number;
  /** Radians; 0 faces south, growing towards east, like a walker's heading. */
  heading: number;
  /** Top of the seat or the mattress above the floor, in tiles. */
  tinggi: number;
  /** Which side to watch from, where furniture blocks the other one. */
  sisi?: 1 | -1;
}

export interface Gerak {
  sikap: Sikap;
  laku: Laku;
  /** Where it is done. Without one, wherever the player already stands. */
  di?: Tempat;
  /** Seconds to watch it happen before the worksheet or the effect comes. */
  tunggu: number;
  /** Seconds it goes on afterwards; Infinity until the player walks off. */
  sisa: number;
}

const S = 0;
const N = Math.PI;
const W = -Math.PI / 2;
const at = (x: number, y: number, heading: number, tinggi = 0, map: MapId = 'school'): Tempat => ({ map, x, y, heading, tinggi });

export const TEMPAT = {
  sofa: { ...at(5.2, 52.13, S, 0.46), sisi: 1 },
  bangku_sekolah: at(24.3, 12.8, W, 0.45),
  bangku_lapangan: at(45.3, 57, W, 0.45),
  kursi_makan: at(11.05, 57.02, S, 0.45),
  kursi_belajar: at(7.8, 58.72, S, 0.445),
  kursi_baca: at(50.95, 7.48, S, 0.47),
  bangku_kelas: at(6, 11.58, N, 0.445),
  bangku_kantin: at(28.1, 5.65, S, 0.45),
  kasur: at(4.1, 58.02, N, 0.74),
  sajadah_rumah: at(13.3, 53.2, W, 0.06),
  sajadah_musala: at(22.75, 54.7, W, 0.06),
  pancuran: at(16.25, 59.25, N, 0.05),
} satisfies Record<string, Tempat>;

const di = (laku: Laku, tunggu = 0.5, sisa = 0.5): Gerak => ({ sikap: 'berdiri', laku, tunggu, sisa });

/** Everything the player can be seen doing. */
export const GERAK = {
  duduk_sofa: { sikap: 'duduk', laku: 'diam', di: TEMPAT.sofa, tunggu: 0.7, sisa: Infinity },
  duduk_sekolah: { sikap: 'duduk', laku: 'diam', di: TEMPAT.bangku_sekolah, tunggu: 0.7, sisa: Infinity },
  duduk_lapangan: { sikap: 'duduk', laku: 'diam', di: TEMPAT.bangku_lapangan, tunggu: 0.7, sisa: Infinity },
  duduk_makan: { sikap: 'duduk', laku: 'diam', di: TEMPAT.kursi_makan, tunggu: 0.3, sisa: 0.8 },
  makan_rumah: { sikap: 'duduk', laku: 'makan', di: TEMPAT.kursi_makan, tunggu: 2.6, sisa: 1.2 },
  minum_rumah: { sikap: 'duduk', laku: 'minum', di: TEMPAT.kursi_makan, tunggu: 1.7, sisa: 0.6 },
  makan_kantin: { sikap: 'duduk', laku: 'makan', di: TEMPAT.bangku_kantin, tunggu: 0.6, sisa: 3.4 },
  minum_kantin: { sikap: 'duduk', laku: 'minum', di: TEMPAT.bangku_kantin, tunggu: 0.6, sisa: 2.4 },
  jajan: di('makan', 0.4, 2.6),
  minum: di('minum', 1.7, 0.4),
  belajar: { sikap: 'duduk', laku: 'tulis', di: TEMPAT.kursi_belajar, tunggu: 1, sisa: 0.8 },
  baca: { sikap: 'duduk', laku: 'baca', di: TEMPAT.kursi_baca, tunggu: 1, sisa: 0.8 },
  kelas: { sikap: 'duduk', laku: 'tulis', di: TEMPAT.bangku_kelas, tunggu: 1, sisa: 0.8 },
  tidur: { sikap: 'baring', laku: 'tidur', di: TEMPAT.kasur, tunggu: 1, sisa: 0.5 },
  doa_rumah: { sikap: 'simpuh', laku: 'doa', di: TEMPAT.sajadah_rumah, tunggu: 1.6, sisa: 0.8 },
  doa_musala: { sikap: 'simpuh', laku: 'doa', di: TEMPAT.sajadah_musala, tunggu: 1.6, sisa: 0.8 },
  mandi: { sikap: 'berdiri', laku: 'mandi', di: TEMPAT.pancuran, tunggu: 2.8, sisa: 0.4 },
  olahraga: di('olahraga', 1.8, 1),
  sapu: di('sapu', 1.3, 0.8),
  siram: di('siram', 1.3, 0.8),
  angkat: di('angkat', 1.2, 0.6),
  ambil: di('ambil', 0.6),
  layani: di('layani', 0.35),
  tunjuk: di('tunjuk', 0.4),
  catat: di('tulis', 0.5),
  telepon: di('telepon', 0.5),
  sapa: di('sapa', 0.1, 0.35),
} satisfies Record<string, Gerak>;

export type GerakId = keyof typeof GERAK;

/** What using a place looks like, before anything else happens there. */
const DI_TEMPAT: Partial<Record<InteractableType, GerakId>> = {
  obj_sofa: 'duduk_sofa',
  obj_bangku_sekolah: 'duduk_sekolah',
  obj_bangku_lapangan: 'duduk_lapangan',
  obj_meja_makan: 'duduk_makan',
  obj_meja_belajar: 'belajar',
  obj_pojok_baca: 'baca',
  obj_kasur: 'tidur',
  obj_ibadah: 'doa_rumah',
  obj_musala: 'doa_musala',
  obj_alarm: 'ambil',
  obj_rak_tulis: 'ambil',
  obj_rak_snack: 'ambil',
  obj_rak_atribut: 'ambil',
  obj_kasir: 'layani',
  obj_papan_harga: 'tunjuk',
  obj_papan_hitung: 'tunjuk',
  obj_papan_impian: 'tunjuk',
  obj_buku_utang: 'catat',
  obj_gudang: 'telepon',
  obj_kebun: 'siram',
  obj_bank_sampah: 'angkat',
  obj_timbangan: 'angkat',
};

/**
 * Places that may say no first (a clean player needs no bath, an empty bottle
 * needs a bottle), so App starts their movement once it knows.
 */
export const TANYA_DULU: InteractableType[] = ['obj_kamar_mandi', 'obj_dispenser'];

export function gerakUntuk(id: InteractableType): GerakId | null {
  return DI_TEMPAT[id] ?? (id.startsWith('npc_') || id.startsWith('acak_') ? 'sapa' : null);
}

/** Lessons and jobs with a person, begun after the greeting. */
export const GERAK_BERSAMA: Partial<Record<InteractableType, GerakId>> = {
  npc_bu_nila: 'kelas',
  npc_pak_joko: 'olahraga',
  npc_pak_rt: 'sapu',
};
