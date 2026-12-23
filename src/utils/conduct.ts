import { INCIDENT_IDS, Incident, Later, Nilai, Option } from './incidents';

/** What the player decided when something happened, and what is still to come of it. */
export interface Decision {
  day: number;
  title: string;
  label: string;
  nilai: Nilai;
}

export interface Conduct {
  /** Met since the last time every incident had come round. */
  met: string[];
  lastDay: number;
  count: Record<Nilai, number>;
  recent: Decision[];
  due: (Omit<Later, 'days'> & { day: number })[];
}

const KEEP = 12;
export const EMPTY_CONDUCT: Conduct = { met: [], lastDay: 0, count: { baik: 0, cukup: 0, kurang: 0 }, recent: [], due: [] };

export const decided = (c: Conduct) => c.count.baik + c.count.cukup + c.count.kurang;

/** One a day at most, and none twice before all have been seen. */
export function nextIncident(c: Conduct, day: number, rand: () => number = Math.random): string | null {
  if (c.lastDay === day) return null;
  const left = INCIDENT_IDS.filter((id) => !c.met.includes(id));
  const pool = left.length ? left : INCIDENT_IDS;
  return pool[Math.floor(rand() * pool.length)];
}

export function decide(c: Conduct, incident: Incident, option: Option, day: number): Conduct {
  const met = c.met.length >= INCIDENT_IDS.length ? [] : c.met;
  const { days, ...later } = option.later;
  return {
    met: met.includes(incident.id) ? met : [...met, incident.id],
    lastDay: day,
    count: { ...c.count, [option.nilai]: c.count[option.nilai] + 1 },
    recent: [{ day, title: incident.challenge.stationTitle, label: option.label, nilai: option.nilai }, ...c.recent].slice(0, KEEP),
    due: [...c.due, { ...later, day: day + days }],
  };
}

/** What comes back on this new day. */
export function settleConduct(c: Conduct, day: number) {
  const now = c.due.filter((d) => d.day <= day);
  const sum = (key: 'cash' | 'mood' | 'saku') => now.reduce((n, d) => n + (d[key] ?? 0), 0);
  return {
    conduct: now.length ? { ...c, due: c.due.filter((d) => d.day > day) } : c,
    cash: sum('cash'),
    mood: sum('mood'),
    saku: sum('saku'),
    news: now.map((d) => d.text),
  };
}

/* ---------- Penyimpanan di perangkat ---------- */

const keyFor = (uid?: string | null) => `koperasi_juara_sikap_v1${uid ? `_${uid}` : ''}`;
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const NILAI: Nilai[] = ['baik', 'cukup', 'kurang'];
const within = (v: unknown, most: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-most, Math.min(most, v)) : 0);

export function parseConduct(raw: string | null): Conduct {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<Conduct> | null;
    const list = <T,>(x: T[] | undefined): T[] => (Array.isArray(x) ? x.filter(Boolean) : []);
    return {
      met: INCIDENT_IDS.filter((id) => list(v?.met).includes(id)),
      lastDay: whole(v?.lastDay) ? v.lastDay : 0,
      count: Object.fromEntries(NILAI.map((k) => [k, whole(v?.count?.[k]) ? v.count[k] : 0])) as Conduct['count'],
      recent: list(v?.recent)
        .filter((d) => whole(d.day) && typeof d.title === 'string' && typeof d.label === 'string' && NILAI.includes(d.nilai))
        .slice(0, KEEP)
        .map(({ day, title, label, nilai }) => ({ day, title: title.slice(0, 80), label: label.slice(0, 80), nilai })),
      due: list(v?.due)
        .filter((d) => whole(d.day) && typeof d.text === 'string')
        .slice(0, KEEP)
        .map((d) => ({ day: d.day, text: d.text.slice(0, 200), cash: within(d.cash, 100000), mood: within(d.mood, 1), saku: within(d.saku, 100000) })),
    };
  } catch {
    return EMPTY_CONDUCT;
  }
}

export function loadConduct(uid?: string | null): Conduct {
  try {
    return parseConduct(localStorage.getItem(keyFor(uid)));
  } catch {
    return EMPTY_CONDUCT;
  }
}

export function persistConduct(c: Conduct, uid?: string | null) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(c));
  } catch {
    // A full disk costs the record of choices, not the game
  }
}

export function clearConduct(uid?: string | null) {
  try {
    localStorage.removeItem(keyFor(uid));
  } catch {
    // Ignore
  }
}
