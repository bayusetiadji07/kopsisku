import { GameSaveState, GradeLevel } from '../types/game';
import { StageId, coopStage, leaderScore } from './coop';

/**
 * One line on the public board. Only the name typed into the game goes up:
 * never the Google name, the email address or the photo.
 */
export interface LeaderEntry {
  name: string;
  gradeLevel: GradeLevel;
  stage: StageId;
  score: number;
  points: number;
  day: number;
}

export type RankedEntry = LeaderEntry & { id: string };

/** Most rows anyone may ask for; firestore.rules refuses more. */
export const BOARD_SIZE = 20;

export function toLeaderEntry(save: GameSaveState): LeaderEntry {
  return {
    name: (save.profile.name.trim() || 'Pengurus').slice(0, 18),
    gradeLevel: save.profile.gradeLevel,
    stage: coopStage(save).id,
    score: leaderScore(save),
    points: Math.max(0, Math.min(10_000_000, Math.round(save.numeracyPoints))),
    day: Math.max(1, Math.min(3650, Math.round(save.day))),
  };
}

/* ---------- Izin tampil, per akun di perangkat ini ---------- */

const key = (uid: string) => `koperasi_juara_papan_v1_${uid}`;

export function hasJoined(uid: string): boolean {
  try {
    return localStorage.getItem(key(uid)) === 'ya';
  } catch {
    return false;
  }
}

export function rememberJoined(uid: string, joined: boolean) {
  try {
    if (joined) localStorage.setItem(key(uid), 'ya');
    else localStorage.removeItem(key(uid));
  } catch {
    // Without storage the choice simply lasts until the page closes
  }
}
