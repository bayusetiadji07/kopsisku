/**
 * Playing on its side, on a phone.
 *
 * Android turns the screen when asked. An iPhone, and the browser inside
 * another app, refuse; there the game itself is drawn on its side, in a frame
 * that is as wide as the phone is tall. Being a real window of its own, the
 * frame gets the sideways layout, and touches land where they look.
 */
export type Layar = 'kunci' | 'bingkai';

const KEY = 'koperasi_juara_layar_v1';
const PARAM = 'layar';
export const TEGAK = 'koperasi-juara:tegak';

export function loadLayar(): Layar | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'kunci' || v === 'bingkai' ? v : null;
  } catch {
    return null;
  }
}

export function persistLayar(v: Layar | null): void {
  try {
    if (v) localStorage.setItem(KEY, v);
    else localStorage.removeItem(KEY);
  } catch {
    // The choice then lasts for this visit only
  }
}

export function frameUrl(base: string, lanjut: boolean): string {
  return `${base}?${PARAM}=mendatar${lanjut ? '&lanjut=1' : ''}`;
}

export function readFrame(search: string): { framed: boolean; lanjut: boolean } {
  const q = new URLSearchParams(search);
  const framed = q.get(PARAM) === 'mendatar';
  return { framed, lanjut: framed && q.get('lanjut') === '1' };
}

/** Is this window the sideways one? Opened by itself, the address means nothing. */
export const FRAME = typeof window !== 'undefined' && window.parent !== window ? readFrame(window.location.search) : { framed: false, lanjut: false };

export interface Kotak {
  width: number;
  height: number;
  transform: string;
}

/** How to lay a sideways game over a screen, turned only if the screen is upright. */
export function layFrame(w: number, h: number): Kotak {
  return w >= h ? { width: w, height: h, transform: 'none' } : { width: h, height: w, transform: `translateX(${w}px) rotate(90deg)` };
}

/** Small enough to be held in one hand, whichever way round. */
export const isPhone = (w: number, h: number, touch: boolean) => touch && Math.min(w, h) < 600;

export function askUpright(lanjut: boolean): void {
  window.parent.postMessage({ type: TEGAK, lanjut }, window.location.origin);
}

/** Give the screen back to the phone after a lock. */
export async function leaveLandscape(): Promise<void> {
  try {
    screen.orientation?.unlock?.();
    if (document.fullscreenElement) await document.exitFullscreen();
  } catch {
    // Already free
  }
}
