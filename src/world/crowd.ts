import { TimePhase } from '../types/game';
import type { NpcSpawn } from './mapData';

/** What someone looks like, for the 3D figure and the dialog portrait alike. */
export interface Look {
  skin: number;
  hair: number;
  shirt: number;
  bottom: number;
  accent: number;
  hijab?: number;
  apron?: number;
  skirt?: boolean;
  peci?: boolean;
  glasses?: boolean;
  tall?: number;
}

export type RoamKind = 'siswa' | 'warga' | 'ayam' | 'kucing';

type Spot = [number, number];

/** Open ground people drift between, in tiles. */
export const SPOTS = {
  halaman: [[14, 11.2], [21.5, 11.2], [12, 16.8], [19.5, 19.4], [22, 13.6], [17.5, 21.4]],
  kantin: [[29, 10.4], [34, 10.8], [30.5, 5.4], [29.4, 8]],
  perpus: [[54, 12.2], [54, 7], [50.5, 4.6]],
  kelas: [[8.6, 12.4], [8.6, 17.4], [3, 12]],
  jalan: [[30, 15.4], [41, 12], [47, 15.4]],
  kampung: [[6, 26.6], [16, 27.4], [29, 27], [45, 26.4], [55, 27], [9.5, 29.4]],
  pasar: [[47, 35.4], [53, 35.6], [49, 30.8], [58, 36.6]],
  lapangan: [[33, 54], [39, 57.6], [36, 60.6], [44.6, 51.6]],
  selatan: [[8, 47.6], [21, 48.2], [34, 47.4], [52, 47.6], [38.6, 42], [13.4, 41], [23, 50.4], [53.5, 50.4]],
  /** Under a roof on the school side. */
  teduh: [[29, 8], [32, 7.4], [54, 7], [50.5, 4.6], [8.6, 12.4], [8.6, 17.4], [18.2, 9.2]],
  pekarangan: [[2, 48.8], [19, 45.6], [28.6, 49.8], [20.5, 38.6], [26.4, 43], [13.4, 44.4]],
} satisfies Record<string, Spot[]>;

type Zone = keyof typeof SPOTS;

/** Where each kind of person tends to be. An empty list means at home. */
const WHERE: Record<RoamKind, Record<TimePhase, Zone[]>> = {
  siswa: {
    SUBUH: [],
    PAGI: ['halaman', 'kelas', 'halaman', 'jalan', 'perpus'],
    ISTIRAHAT: ['kantin', 'halaman', 'perpus', 'halaman'],
    SIANG: ['kelas', 'perpus', 'halaman'],
    PULANG: ['lapangan', 'kampung', 'selatan', 'pasar'],
    MALAM: [],
  },
  warga: {
    SUBUH: ['selatan', 'pasar'],
    PAGI: ['pasar', 'kampung', 'selatan'],
    ISTIRAHAT: ['pasar', 'kampung', 'selatan'],
    SIANG: ['pasar', 'kampung'],
    PULANG: ['selatan', 'lapangan', 'kampung', 'pasar'],
    MALAM: ['selatan'],
  },
  ayam: { SUBUH: ['pekarangan'], PAGI: ['pekarangan'], ISTIRAHAT: ['pekarangan'], SIANG: ['pekarangan'], PULANG: ['pekarangan'], MALAM: [] },
  kucing: { SUBUH: ['pekarangan'], PAGI: ['pasar', 'kantin'], ISTIRAHAT: ['kantin'], SIANG: ['halaman', 'kantin'], PULANG: ['pasar', 'selatan'], MALAM: ['selatan'] },
};

/** In the rain pupils and cats take shelter, hens stay in, and grown-ups carry on. */
const IN_RAIN: Partial<Record<RoamKind, Zone[]>> = { siswa: ['teduh'], kucing: ['teduh'], ayam: [] };

const pick = <T,>(a: readonly T[], rand: () => number): T => a[Math.floor(rand() * a.length)];

/** Somewhere to walk to next, or null when this kind stays home at this hour. */
/**
 * Where to wait out the rain: one of the nearest dry places, and once there,
 * nowhere else. Coordinates are in tiles.
 */
export function shelterSpot(x: number, y: number, dry: boolean, rand = Math.random): { x: number; y: number } {
  const far = (s: Spot) => Math.hypot(s[0] - x, s[1] - y);
  const near = [...(SPOTS.teduh as Spot[])].sort((a, b) => far(a) - far(b));
  const close = dry ? near.filter((s) => far(s) < 4) : near.slice(0, 3);
  const [sx, sy] = pick(close.length ? close : near.slice(0, 1), rand);
  return { x: sx, y: sy };
}

export function nextSpot(kind: RoamKind, phase: TimePhase, rand = Math.random, rain = false): { x: number; y: number } | null {
  const usual = WHERE[kind][phase];
  const zones = (rain && usual.length && IN_RAIN[kind]) || usual;
  if (!zones.length) return null;
  const [x, y] = pick(SPOTS[pick(zones, rand)] as Spot[], rand);
  return { x, y };
}

const GIRLS = ['Putri', 'Salsa', 'Dewi', 'Aisyah', 'Citra', 'Laras', 'Nadia', 'Rini', 'Zahra', 'Tari', 'Wulan', 'Mega'];
const BOYS = ['Fajar', 'Ilham', 'Dani', 'Yoga', 'Reza', 'Arif', 'Galih', 'Hendra', 'Bima', 'Aldi', 'Joko', 'Wahyu'];
const WOMEN = ['Bu Sri', 'Bu Endang', 'Bu Lilis', 'Mbak Yuni', 'Bu Hartini', 'Mbak Ratna'];
const MEN = ['Pak Agus', 'Pak Karto', 'Mas Eko', 'Pak Suwito', 'Mas Bowo', 'Pak Hadi'];
const SKINS = [0xf5caa6, 0xeab992, 0xe0a77c, 0xd2986c, 0xc68a60, 0xb67a50];
const HAIRS = [0x111827, 0x1f2937, 0x292524, 0x3b2314];
const SHIRTS = [0x0d9488, 0xa16207, 0xbe185d, 0x4d7c0f, 0x1d4ed8, 0xb91c1c, 0x7c3aed, 0xc2410c];
const BOTTOMS = [0x1f2937, 0x44403c, 0x4c1d95, 0x334155, 0x7c2d12];
const HIJABS = [0xf8fafc, 0xbfdbfe, 0xfbcfe8, 0xc4b5fd, 0x99f6e4, 0xfde68a];
const WHITE = 0xf8fafc;
const NAVY = 0x1e3a8a;

function person(kind: 'siswa' | 'warga', girl: boolean, rand: () => number): Look {
  const pupil = kind === 'siswa';
  const hijab = girl && rand() < 0.65;
  return {
    skin: pick(SKINS, rand),
    hair: !pupil && rand() < 0.3 ? 0x9ca3af : pick(HAIRS, rand),
    shirt: pupil ? WHITE : pick(SHIRTS, rand),
    bottom: pupil ? NAVY : pick(BOTTOMS, rand),
    accent: pupil ? NAVY : 0xfef3c7,
    // Pupils wear white with the uniform; at home anything goes
    hijab: hijab ? (pupil ? WHITE : pick(HIJABS, rand)) : undefined,
    skirt: girl,
    peci: !pupil && !girl && rand() < 0.35,
    glasses: rand() < 0.18,
    tall: pupil ? 0.94 + rand() * 0.12 : 1.02 + rand() * 0.12,
  };
}

/** A different crowd each time: names, faces, clothes and where they start. */
export function makeCrowd(phase: TimePhase, size: Record<RoamKind, number>, rand = Math.random): NpcSpawn[] {
  const names = { siswa: [[...GIRLS], [...BOYS]], warga: [[...WOMEN], [...MEN]] };
  const out: NpcSpawn[] = [];
  for (const kind of Object.keys(size) as RoamKind[]) {
    for (let i = 0; i < size[kind]; i++) {
      const at = nextSpot(kind, phase, rand) ?? nextSpot(kind, 'PULANG', rand)!;
      const n = out.length;
      if (kind === 'ayam' || kind === 'kucing') {
        out.push({ id: `${kind}_${n}`, name: '', ...at, roams: kind });
        continue;
      }
      const girl = i % 2 === 0;
      const pool = names[kind][girl ? 0 : 1];
      if (!pool.length) break;
      const [name] = pool.splice(Math.floor(rand() * pool.length), 1);
      out.push({
        id: `acak_${n}`,
        interactId: `acak_${n}`,
        name: kind === 'siswa' ? `${name} (${7 + Math.floor(rand() * 3)}${pick(['A', 'B', 'C'], rand)})` : name,
        ...at,
        roams: kind,
        look: person(kind, girl, rand),
      });
    }
  }
  return out;
}
