import { ShelfStock } from '../types/game';
import type { ShelfKey } from './shopStock';

/**
 * The day's weather. It follows from the day number alone, so a forecast read
 * in the morning always comes true and nothing new has to be saved.
 */

export type Weather = 'cerah' | 'panas' | 'berawan' | 'gerimis' | 'hujan';

export const WEATHER_LABEL: Record<Weather, string> = {
  cerah: 'Cerah',
  panas: 'Panas terik',
  berawan: 'Berawan',
  gerimis: 'Gerimis',
  hujan: 'Hujan deras',
};

const PARTS = [
  { until: 600, label: 'pagi' },
  { until: 840, label: 'siang' },
  { until: 1080, label: 'sore' },
  { until: Infinity, label: 'malam' },
] as const;

const PATTERNS: [Weather, Weather, Weather, Weather][] = [
  ['cerah', 'berawan', 'hujan', 'gerimis'],
  ['cerah', 'panas', 'cerah', 'cerah'],
  ['berawan', 'gerimis', 'cerah', 'cerah'],
  ['cerah', 'panas', 'hujan', 'berawan'],
  ['hujan', 'berawan', 'cerah', 'cerah'],
  ['berawan', 'cerah', 'berawan', 'cerah'],
  ['gerimis', 'hujan', 'berawan', 'cerah'],
];

function patternFor(day: number) {
  // Day one always clouds over after a clear morning, to introduce the idea
  if (day <= 1) return PATTERNS[0];
  const h = Math.abs(Math.sin(day * 127.1 + 11.7) * 43758.5453) % 1;
  return PATTERNS[Math.floor(h * PATTERNS.length)];
}

export function weatherAt(day: number, minutes: number): Weather {
  return patternFor(day)[PARTS.findIndex((p) => minutes < p.until)];
}

export const isRain = (w: Weather) => w === 'hujan' || w === 'gerimis';

/** "Pagi cerah, siang berawan, sore hujan deras, malam gerimis." */
export function forecast(day: number): string {
  const text = patternFor(day)
    .map((w, i) => `${PARTS[i].label} ${WEATHER_LABEL[w].toLowerCase()}`)
    .join(', ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

/** What to do about it, or null on a day that asks for nothing. */
export function advice(day: number, hasUmbrella: boolean): string | null {
  const today = patternFor(day);
  if (today.slice(0, 3).some(isRain)) {
    return hasUmbrella ? 'Payungmu sudah siap di tas.' : 'Kamu belum punya payung. Kalau hujan, berteduhlah.';
  }
  return today.includes('panas') ? 'Banyak minum, ya. Minuman dingin di koperasi pasti laris.' : null;
}

/* ---------- Pengaruh di kasir ---------- */

export interface Demand {
  /** Takings are multiplied by this. */
  factor: number;
  /** One shelf empties faster. */
  shelf: ShelfKey | null;
  extra: number;
  note: string | null;
}

const CALM: Demand = { factor: 1, shelf: null, extra: 0, note: null };

/** Weather only ever helps trade: luck must not decide the ending. */
export function demand(w: Weather, fridgeLevel: number): Demand {
  if (w === 'panas') {
    const factor = fridgeLevel > 0 ? 1.2 : 1.1;
    return { factor, shelf: 'snack', extra: 4, note: fridgeLevel > 0 ? 'Cuaca panas, minuman dingin dari kulkas laris.' : 'Cuaca panas, minuman laris. Kulkas membuatnya lebih laris lagi.' };
  }
  if (w === 'hujan') return { factor: 1.15, shelf: 'atribut', extra: 4, note: 'Hujan deras, jas hujan dan payung lipat laris.' };
  if (w === 'gerimis') return { factor: 1.05, shelf: 'atribut', extra: 2, note: 'Gerimis, siswa berteduh sambil belanja.' };
  return CALM;
}

export function withDemand(draw: ShelfStock, d: Demand): ShelfStock {
  return d.shelf ? { ...draw, [d.shelf]: draw[d.shelf] + d.extra } : draw;
}

/* ---------- Pengaruh pada badan ---------- */

export interface Exposure {
  weather: Weather;
  /** Out from under any roof. */
  outside: boolean;
}
