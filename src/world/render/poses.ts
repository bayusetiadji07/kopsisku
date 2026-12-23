import { Laku, Sikap } from '../gerak';

/**
 * Where every joint is at one moment. Pairs are [right, left]. Turning a limb
 * by minus a quarter turn points it straight ahead.
 */
export interface Pose {
  /** Hips above their standing height, in tiles. */
  naik: number;
  /** The whole body tipped back; minus a quarter turn is flat on the back. */
  rebah: number;
  paha: [number, number];
  lutut: [number, number];
  /** Legs apart. */
  buka: number;
  lengan: [number, number];
  /** Arms towards the middle; negative spreads them. */
  rapat: [number, number];
  condong: number;
  putar: number;
  miring: number;
  /** How far a skirt is gathered up over the lap. */
  lipat: number;
  /** Tilt of whatever is held. */
  tuang: number;
}

export const TEGAK: Pose = {
  naik: 0, rebah: 0, paha: [0, 0], lutut: [0, 0], buka: 0, lengan: [0, 0], rapat: [0, 0], condong: 0, putar: 0, miring: 0, lipat: 0, tuang: 0,
};

const HIP = 0.45;
const THIGH = 0.1;
const { sin, cos, abs, max, PI } = Math;
/** 0 to 1 and back, resting a while at both ends. */
const lift = (t: number, seconds: number) => {
  const s = 0.5 - 0.5 * cos((t / seconds) * PI * 2);
  return s * s * (3 - 2 * s);
};

function body(sikap: Sikap, tinggi: number, t: number): Pose {
  const breath = sin(t * 1.9) * 0.012;
  switch (sikap) {
    case 'duduk':
      return { ...TEGAK, naik: tinggi + THIGH - HIP, paha: [-1.5, -1.5], lutut: [1.42 + sin(t * 1.7) * 0.1, 1.42 + sin(t * 1.7 + 2) * 0.1], lengan: [-0.62, -0.62], rapat: [0.12, 0.12], condong: 0.03 + breath, lipat: 0.6 };
    case 'simpuh':
      return { ...TEGAK, naik: tinggi + 0.17 - HIP, paha: [-1.28, -1.28], lutut: [2.62, 2.62], buka: 0.1, lengan: [-0.7, -0.7], rapat: [0.12, 0.12], condong: 0.05 + breath, lipat: 0.62 };
    case 'baring':
      return { ...TEGAK, naik: tinggi + breath, rebah: -PI / 2 + 0.07, buka: 0.04, lengan: [-0.12, -0.12], rapat: [0.32, 0.32] };
    default:
      return { ...TEGAK, naik: 0, condong: breath };
  }
}

export function pose(sikap: Sikap, laku: Laku, tinggi: number, t: number): Pose {
  const p = body(sikap, tinggi, t);
  switch (laku) {
    case 'doa':
      // Palms raised and head bowed, a gesture every faith would recognise
      return { ...p, lengan: [-1.62, -1.62], rapat: [0.34, 0.34], condong: 0.16 + sin(t * 1.3) * 0.02 };
    case 'makan': {
      const up = lift(t, 1.5);
      return { ...p, lengan: [-0.95 - up * 1.1, -0.95], rapat: [0.2 + up * 0.32, 0.18], condong: p.condong + 0.14 - up * 0.08, tuang: 0.2 };
    }
    case 'minum': {
      const up = lift(t + 0.2, 2.2);
      return { ...p, lengan: [-1.05 - up * 1, -0.6], rapat: [0.2 + up * 0.36, 0.1], condong: p.condong - up * 0.1, tuang: up * -0.75 };
    }
    case 'baca':
      return { ...p, lengan: [-1.08, -1.08], rapat: [0.34, 0.34], condong: p.condong + 0.09, putar: sin(t * 0.9) * 0.05 };
    case 'tulis':
      return { ...p, lengan: [-0.98 + sin(t * 9) * 0.05, -0.9], rapat: [0.32 + sin(t * 2.3) * 0.12, 0.22], condong: p.condong + 0.17 };
    case 'mandi': {
      const rub = sin(t * 8) * 0.22;
      return { ...p, lengan: [-2.55 + rub, -2.55 - rub], rapat: [0.42, 0.42], putar: sin(t * 1.4) * 0.3, condong: 0.06 };
    }
    case 'olahraga': {
      // Star jumps: arms and legs open together, feet off the floor in between
      const open = lift(t, 0.85);
      return { ...p, naik: abs(sin((t / 0.85) * PI * 2)) * 0.17, buka: open * 0.42, lengan: [0, 0], rapat: [-0.15 - open * 2.45, -0.15 - open * 2.45] };
    }
    case 'ambil': {
      const reach = lift(t, 1.2);
      return { ...p, lengan: [-1.25 - reach * 0.75, -1.2], rapat: [0.05, 0.25], putar: 0.12 - reach * 0.24, condong: 0.05 + reach * 0.1 };
    }
    case 'layani': {
      const a = lift(t, 0.7);
      return { ...p, lengan: [-1.05 - a * 0.35, -1.4 + a * 0.35], rapat: [0.15, 0.15], condong: 0.09, putar: (a - 0.5) * 0.2 };
    }
    case 'tunjuk':
      return { ...p, lengan: [-1.95 + sin(t * 2.6) * 0.16, -0.1], rapat: [0.1 + sin(t * 1.7) * 0.2, 0], condong: 0.02 };
    case 'siram':
      return { ...p, lengan: [-1.12, -0.95], rapat: [0.2, 0.3], condong: 0.12, putar: sin(t * 2) * 0.38, tuang: 0.55 };
    case 'angkat': {
      const down = 1 - lift(t + 0.05, 1.6);
      return { ...p, naik: -0.13 * down, paha: [-0.95 * down, -0.95 * down], lutut: [1.55 * down, 1.55 * down], lengan: [-1.35 + down * 0.45, -1.35 + down * 0.45], rapat: [0.12, 0.12], condong: 0.05 + down * 0.45, lipat: down * 0.3 };
    }
    case 'telepon':
      return { ...p, lengan: [-1.3 + max(0, sin(t * 7)) * 0.09, -1.2], rapat: [0.38, 0.4], condong: 0.09 };
    case 'sapu':
      return { ...p, lengan: [-1 + sin(t * 4.2) * 0.12, -0.85 - sin(t * 4.2) * 0.12], rapat: [0.35, 0.35], condong: 0.18, putar: sin(t * 4.2) * 0.32 };
    case 'sapa':
      return { ...p, lengan: [-0.3, 0], rapat: [-2.55 + sin(t * 13) * 0.24, 0], miring: 0.04 };
    default:
      return p;
  }
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const pair = (a: [number, number], b: [number, number], k: number): [number, number] => [mix(a[0], b[0], k), mix(a[1], b[1], k)];

export function blend(a: Pose, b: Pose, k: number): Pose {
  return {
    naik: mix(a.naik, b.naik, k),
    rebah: mix(a.rebah, b.rebah, k),
    paha: pair(a.paha, b.paha, k),
    lutut: pair(a.lutut, b.lutut, k),
    buka: mix(a.buka, b.buka, k),
    lengan: pair(a.lengan, b.lengan, k),
    rapat: pair(a.rapat, b.rapat, k),
    condong: mix(a.condong, b.condong, k),
    putar: mix(a.putar, b.putar, k),
    miring: mix(a.miring, b.miring, k),
    lipat: mix(a.lipat, b.lipat, k),
    tuang: mix(a.tuang, b.tuang, k),
  };
}
