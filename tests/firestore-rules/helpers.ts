/**
 * Shared fixtures for the `firestore.rules` emulator harness.
 *
 * Every payload builder here mirrors the shape the real client writes in
 * `src/firebase.ts` (`syncUserProfileToCloud` / `buildSanitizedSaveFields`),
 * so a rules change that breaks the game is caught by the happy-path tests
 * and not just by the adversarial ones.
 */
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { serverTimestamp, Timestamp } from 'firebase/firestore';

/** Must keep the `demo-` prefix: it keeps the SDK off real Google credentials. */
export const PROJECT_ID = 'demo-koperasi-juara';

/** The attacker-controlled identities used throughout `security_spec.md` §2. */
export const ALICE = 'uid_1';
export const BOB = 'uid_other';

/**
 * Fixed `createdAt` for documents planted with security rules disabled, so
 * update tests can echo the exact stored value back (the rules require
 * `incoming().createdAt == existing().createdAt`).
 */
export const SEEDED_AT = Timestamp.fromMillis(1_700_000_000_000);

/**
 * A timestamp the client picked itself. It can never equal `request.time`,
 * which is what `security_spec.md` §2.7 is about.
 */
export const CLIENT_FORGED_AT = Timestamp.fromMillis(1_600_000_000_000);

const RULES_PATH = new URL('../../firestore.rules', import.meta.url);

export async function createTestEnv(): Promise<RulesTestEnvironment> {
  // `firebase emulators:exec` exports FIRESTORE_EMULATOR_HOST; the fallback is
  // for running vitest against an emulator started by hand.
  const hostPort = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080';
  const separator = hostPort.lastIndexOf(':');
  const host = hostPort.slice(0, separator);
  const port = Number(hostPort.slice(separator + 1));

  return initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(RULES_PATH, 'utf8'),
      host,
      port,
    },
  });
}

/** A signed-in Google user whose email is verified. */
export function verified(env: RulesTestEnvironment, uid: string): RulesTestContext {
  return env.authenticatedContext(uid, {
    email: `${uid}@example.com`,
    email_verified: true,
  });
}

/** A signed-in Google user who has not verified their email yet. */
export function unverified(env: RulesTestEnvironment, uid: string): RulesTestContext {
  return env.authenticatedContext(uid, {
    email: `${uid}@example.com`,
    email_verified: false,
  });
}

type Overrides = Record<string, unknown>;

function userProfile(uid: string, stamp: unknown): Overrides {
  return {
    uid,
    displayName: 'Siti Pengurus',
    email: `${uid}@example.com`,
    photoUrl: 'https://example.com/avatar.png',
    createdAt: stamp,
    updatedAt: stamp,
  };
}

function emptyCategoryStats(): Overrides {
  const stat = { attempts: 0, correct: 0, points: 0 };
  return {
    Bilangan: { ...stat },
    'Konversi Satuan': { ...stat },
    Persentase: { ...stat },
    Data: { ...stat },
    Proporsi: { ...stat },
  };
}

function gameSave(uid: string, stamp: unknown): Overrides {
  return {
    ownerId: uid,
    profile: {
      name: 'Pengurus',
      uniform: 'smp-biru',
      gradeLevel: 7,
      gender: 'female',
    },
    currentMap: 'school',
    playerX: 560,
    playerY: 672,
    chapter: 1,
    stepIndex: 0,
    storyCompleted: false,
    cash: 150000,
    satisfaction: 4,
    numeracyPoints: 0,
    categoryStats: emptyCategoryStats(),
    day: 1,
    timeMinutes: 450,
    stock: { alatTulis: 0, snack: 0, atribut: 0 },
    upgrades: { rak: 0, kulkas: 0, etalase: 0, gudang: 0 },
    pricesSet: false,
    challengesSolved: 0,
    soundEnabled: true,
    bgmVolume: 0.6,
    queueTimerEnabled: true,
    pendingDeliveryBoxes: false,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

/** A `/users/{uid}` payload that satisfies every rule, as the client sends it. */
export function validUserProfile(uid: string, overrides: Overrides = {}): Overrides {
  return { ...userProfile(uid, serverTimestamp()), ...overrides };
}

/** A `/saves/{uid}` payload that satisfies every rule, as the client sends it. */
export function validGameSave(uid: string, overrides: Overrides = {}): Overrides {
  return { ...gameSave(uid, serverTimestamp()), ...overrides };
}

/** The same documents, but with fixed timestamps, for planting via `withSecurityRulesDisabled`. */
export function seedUserProfile(uid: string, overrides: Overrides = {}): Overrides {
  return { ...userProfile(uid, SEEDED_AT), ...overrides };
}

export function seedGameSave(uid: string, overrides: Overrides = {}): Overrides {
  return { ...gameSave(uid, SEEDED_AT), ...overrides };
}

/**
 * A full `/saves/{uid}` document for an *update*: `createdAt` echoes the
 * seeded value and `updatedAt` is a fresh server timestamp.
 */
export function gameSaveUpdate(uid: string, overrides: Overrides = {}): Overrides {
  return {
    ...gameSave(uid, SEEDED_AT),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

/** The same, for `/users/{uid}`. */
export function userProfileUpdate(uid: string, overrides: Overrides = {}): Overrides {
  return {
    ...userProfile(uid, SEEDED_AT),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}
