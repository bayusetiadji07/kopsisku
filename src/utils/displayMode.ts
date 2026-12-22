import { useEffect, useState } from 'react';
import { DisplayPreference, ResolvedDevice } from '../types/game';

const DISPLAY_PREF_KEY = 'koperasi_juara_display_mode';

export const DISPLAY_MODE_OPTIONS: {
  id: DisplayPreference;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'auto',
    label: 'Otomatis',
    shortLabel: 'Auto',
    description: 'Menyesuaikan ukuran layar & sentuh',
  },
  {
    id: 'mobile',
    label: 'HP',
    shortLabel: 'HP',
    description: 'HUD ringkas & kontrol jempol',
  },
  {
    id: 'tablet',
    label: 'Tablet',
    shortLabel: 'Tablet',
    description: 'Tombol sentuh lega & tap peta',
  },
  {
    id: 'ifp',
    label: 'Papan Interaktif',
    shortLabel: 'Papan Digital',
    description: 'Teks besar, tap peta & papan angka',
  },
];

export function loadDisplayPreference(): DisplayPreference {
  try {
    const raw = localStorage.getItem(DISPLAY_PREF_KEY);
    if (
      raw === 'auto' ||
      raw === 'mobile' ||
      raw === 'tablet' ||
      raw === 'ifp'
    ) {
      return raw;
    }
    return 'auto';
  } catch {
    return 'auto';
  }
}

export function saveDisplayPreference(pref: DisplayPreference): void {
  try {
    localStorage.setItem(DISPLAY_PREF_KEY, pref);
  } catch {
    // Ignore storage errors
  }
}

export function detectDeviceCapabilities() {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      hasTouch: false,
      isLandscape: true,
    };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const hasTouch =
    window.matchMedia('(pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0 ||
    'ontouchstart' in window;
  return {
    width,
    height,
    hasTouch,
    isLandscape: width > height,
  };
}

export function resolveDeviceMode(pref: DisplayPreference): {
  device: ResolvedDevice;
  hasTouch: boolean;
  isLandscape: boolean;
  isCompactHeight: boolean;
} {
  const { width, height, hasTouch, isLandscape } = detectDeviceCapabilities();
  const isCompactHeight = height < 520;

  if (pref !== 'auto') {
    return {
      device: pref,
      hasTouch: pref === 'mobile' || pref === 'tablet' || pref === 'ifp' || hasTouch,
      isLandscape,
      isCompactHeight,
    };
  }

  let device: ResolvedDevice = 'desktop';
  if (width < 640 || (height < 520 && hasTouch)) {
    device = 'mobile';
  } else if (width < 1180) {
    device = 'tablet';
  } else if (width >= 1600 || (width >= 1200 && hasTouch)) {
    device = 'ifp';
  } else {
    device = 'desktop';
  }

  return {
    device,
    hasTouch,
    isLandscape,
    isCompactHeight,
  };
}

export function useViewportDisplay(pref: DisplayPreference) {
  const [state, setState] = useState(() => resolveDeviceMode(pref));

  useEffect(() => {
    const update = () => setState(resolveDeviceMode(pref));
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [pref]);

  return state;
}

export function toggleFullscreenSafe(): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  try {
    if (!document.fullscreenElement) {
      const req = document.documentElement.requestFullscreen?.();
      if (req) {
        return req.then(() => true).catch(() => false);
      }
      return Promise.resolve(false);
    } else {
      const exit = document.exitFullscreen?.();
      if (exit) {
        return exit.then(() => false).catch(() => Boolean(document.fullscreenElement));
      }
      return Promise.resolve(false);
    }
  } catch {
    return Promise.resolve(false);
  }
}

/**
 * Fill the screen and turn it on its side. Android browsers can do both;
 * iPhones allow neither, so false means the player has to turn the phone.
 */
export async function playLandscape(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    const turn = screen.orientation as ScreenOrientation & { lock?: (to: 'landscape') => Promise<void> };
    if (!turn.lock) return false;
    await turn.lock('landscape');
    return true;
  } catch {
    return false;
  }
}
