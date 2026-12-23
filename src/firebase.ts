import { initializeApp } from 'firebase/app';
import {
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { MAX_SHELF, normaliseUpgrades } from './utils/upgrades';
import { GameSaveState, NumeracyCategory } from './types/game';
import { createEmptyCategoryStats } from './utils/storage';
import { BOARD_SIZE, LeaderEntry, RankedEntry } from './utils/leaderboard';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

/**
 * Diagnostic payload for a failed Firestore operation.
 *
 * Deliberately free of personal data: no email addresses, no display names and
 * no per-provider identities. Only the opaque auth uid and coarse auth flags
 * are kept, since those are what actually explain a PERMISSION_DENIED.
 */
export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | null;
    emailVerified: boolean | null;
    isAnonymous: boolean | null;
    providerIds: string[];
  };
}

/** Error thrown by every Firestore helper in this module. */
export class FirestoreOperationError extends Error {
  readonly info: FirestoreErrorInfo;

  constructor(info: FirestoreErrorInfo) {
    super(
      `Firestore ${info.operationType} failed` +
        (info.path ? ` on "${info.path}"` : '') +
        `: ${info.error}`
    );
    this.name = 'FirestoreOperationError';
    this.info = info;
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const user = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      providerIds: user?.providerData?.map((p) => p.providerId) ?? [],
    },
    operationType,
    path,
  };
  throw new FirestoreOperationError(errInfo);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

/** Firebase deletes an account only shortly after its owner has signed in. */
export async function confirmIdentity(): Promise<void> {
  if (!auth.currentUser) throw new Error('Not signed in');
  await reauthenticateWithPopup(auth.currentUser, googleProvider);
}

/**
 * Everything stored online under this account. Comes before deleteAccount():
 * without an account there is no permission left to delete anything. Deleting
 * what is already gone succeeds, so a half-finished run can be repeated.
 */
export async function deleteCloudData(uid: string): Promise<void> {
  await leaveLeaderboard(uid);
  await deleteCloudSaveState(uid);
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export async function deleteAccount(): Promise<void> {
  if (auth.currentUser) await deleteUser(auth.currentUser);
}

export async function syncUserProfileToCloud(user: User): Promise<void> {
  if (!user.uid || !user.email) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeDisplayName = (
    user.displayName?.trim() ||
    user.email.split('@')[0] ||
    'Pengurus Koperasi'
  ).slice(0, 80);
  // 254 is the practical maximum length of an address (RFC 5321), and matches
  // the cap in firestore.rules. Truncating shorter would produce a value that
  // cannot equal request.auth.token.email, which the rules now require.
  const safeEmail = user.email.trim().slice(0, 254);
  const safePhotoUrl = (user.photoURL || '').slice(0, 500);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: safeDisplayName,
        email: safeEmail,
        photoUrl: safePhotoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: safeDisplayName,
        email: safeEmail,
        photoUrl: safePhotoUrl,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

const CATEGORIES: NumeracyCategory[] = [
  'Bilangan',
  'Konversi Satuan',
  'Persentase',
  'Data',
  'Proporsi',
];

function clampNumber(val: number, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function clampInt(val: number, min: number, max: number, fallback: number): number {
  return Math.round(clampNumber(val, min, max, fallback));
}

function buildSanitizedSaveFields(state: GameSaveState) {
  const baseStats = createEmptyCategoryStats();
  const sanitizedStats = { ...baseStats };
  for (const cat of CATEGORIES) {
    const src = state.categoryStats?.[cat];
    sanitizedStats[cat] = {
      attempts: clampInt(src?.attempts ?? 0, 0, 100000, 0),
      correct: clampInt(src?.correct ?? 0, 0, 100000, 0),
      points: clampInt(src?.points ?? 0, 0, 10000000, 0),
    };
  }

  const rawName = (state.profile?.name || 'Pengurus').trim() || 'Pengurus';

  return {
    profile: {
      name: rawName.slice(0, 30),
      uniform: state.profile.uniform,
      gradeLevel: state.profile.gradeLevel,
      gender: state.profile.gender,
    },
    currentMap: state.currentMap,
    playerX: clampNumber(state.playerX, 0, 2000, 560),
    playerY: clampNumber(state.playerY, 0, 2000, 672),
    chapter: clampInt(state.chapter, 1, 6, 1),
    stepIndex: clampInt(state.stepIndex, 0, 50, 0),
    storyCompleted: Boolean(state.storyCompleted),
    cash: clampNumber(state.cash, 0, 1000000000, 0),
    satisfaction: clampNumber(state.satisfaction, 0, 5, 4),
    numeracyPoints: clampInt(state.numeracyPoints, 0, 10000000, 0),
    categoryStats: sanitizedStats,
    day: clampInt(state.day, 1, 3650, 1),
    timeMinutes: clampInt(state.timeMinutes, 0, 1440, 450),
    stock: {
      alatTulis: clampNumber(state.stock?.alatTulis ?? 0, 0, MAX_SHELF, 0),
      snack: clampNumber(state.stock?.snack ?? 0, 0, MAX_SHELF, 0),
      atribut: clampNumber(state.stock?.atribut ?? 0, 0, MAX_SHELF, 0),
    },
    upgrades: normaliseUpgrades(state.upgrades),
    pricesSet: Boolean(state.pricesSet),
    challengesSolved: clampInt(state.challengesSolved, 0, 100000, 0),
    soundEnabled: Boolean(state.soundEnabled),
    bgmVolume: clampNumber(state.bgmVolume, 0, 1, 0.6),
    queueTimerEnabled: Boolean(state.queueTimerEnabled),
    pendingDeliveryBoxes: Boolean(state.pendingDeliveryBoxes),
  };
}

export async function saveGameStateToCloud(
  uid: string,
  state: GameSaveState
): Promise<void> {
  const path = `saves/${uid}`;
  const ref = doc(db, 'saves', uid);
  const fields = buildSanitizedSaveFields(state);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudSaveState(uid: string): Promise<void> {
  const path = `saves/${uid}`;
  try {
    await deleteDoc(doc(db, 'saves', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeCloudSave(
  uid: string,
  onSave: (save: GameSaveState | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `saves/${uid}`;
  const ref = doc(db, 'saves', uid);

  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onSave(null);
        return;
      }
      const data = snapshot.data();
      if (!data || !data.profile) {
        onSave(null);
        return;
      }
      const parsed: GameSaveState = {
        profile: {
          name: String(data.profile.name ?? 'Pengurus'),
          uniform: data.profile.uniform ?? 'smp-biru',
          gradeLevel: data.profile.gradeLevel ?? 7,
          gender: data.profile.gender ?? 'female',
        },
        currentMap: data.currentMap ?? 'school',
        playerX: Number(data.playerX ?? 560),
        playerY: Number(data.playerY ?? 672),
        chapter: data.chapter ?? 1,
        stepIndex: Number(data.stepIndex ?? 0),
        storyCompleted: Boolean(data.storyCompleted),
        cash: Number(data.cash ?? 150000),
        satisfaction: Number(data.satisfaction ?? 3.6),
        numeracyPoints: Number(data.numeracyPoints ?? 0),
        categoryStats: data.categoryStats ?? createEmptyCategoryStats(),
        day: Number(data.day ?? 1),
        timeMinutes: Number(data.timeMinutes ?? 450),
        stock: {
          alatTulis: Number(data.stock?.alatTulis ?? 15),
          snack: Number(data.stock?.snack ?? 15),
          atribut: Number(data.stock?.atribut ?? 10),
        },
        upgrades: normaliseUpgrades(data.upgrades),
        pricesSet: Boolean(data.pricesSet),
        challengesSolved: Number(data.challengesSolved ?? 0),
        soundEnabled: data.soundEnabled ?? true,
        bgmVolume: typeof data.bgmVolume === 'number' ? data.bgmVolume : 0.6,
        queueTimerEnabled: data.queueTimerEnabled ?? true,
        pendingDeliveryBoxes: Boolean(data.pendingDeliveryBoxes),
      };
      onSave(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/* ---------- Papan peringkat ---------- */

export async function fetchLeaderboard(): Promise<RankedEntry[]> {
  try {
    const top = await getDocs(query(collection(db, 'leaderboard'), orderBy('score', 'desc'), limit(BOARD_SIZE)));
    return top.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        name: String(v.name ?? 'Pengurus').slice(0, 18),
        gradeLevel: v.gradeLevel ?? 7,
        stage: v.stage ?? 1,
        score: Number(v.score ?? 0),
        points: Number(v.points ?? 0),
        day: Number(v.day ?? 1),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'leaderboard');
  }
}

/** Keeps the best score: a fresh game never pulls an older result down. */
export async function submitLeaderboard(uid: string, entry: LeaderEntry): Promise<void> {
  const path = `leaderboard/${uid}`;
  const ref = doc(db, 'leaderboard', uid);
  try {
    const old = await getDoc(ref);
    if (old.exists() && Number(old.data().score) >= entry.score) return;
    await setDoc(ref, { ...entry, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function leaveLeaderboard(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'leaderboard', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `leaderboard/${uid}`);
  }
}
