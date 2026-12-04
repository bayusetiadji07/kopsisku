/**
 * Emulator harness for `firestore.rules`.
 *
 * Part 1 covers the happy paths the real client depends on. Without them the
 * suite would stay green even if the rules were replaced by `allow read,
 * write: if false`, which would break the game while "passing" security.
 *
 * Part 2 executes the twelve adversarial payloads listed in
 * `security_spec.md` §2, each of which must be rejected.
 *
 * ---------------------------------------------------------------------------
 * KNOWN BUG, found by this harness on its first run -- see FINDINGS.md.
 *
 * Every write to `/saves/{userId}` is rejected by the rules engine with
 * "maximum of 1000 expressions to evaluate has been reached", because
 * `isValidGameSave()` is too large to evaluate. The game therefore cannot
 * save at all. The three happy-path save tests below are marked `it.fails`
 * to record that: they assert the CURRENT broken behaviour, not the desired
 * one. Fix the rules and they will go red, which is the signal to delete the
 * `.fails` markers.
 *
 * Consequence: the §2 adversarial assertions that target `/saves` currently
 * pass vacuously -- the writes are refused by the expression limit, not by
 * the specific protection each test names. Mutation testing confirms this
 * (FINDINGS.md). The `/users` assertions are unaffected and do bite.
 * ---------------------------------------------------------------------------
 */
import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import {
  ALICE,
  BOB,
  CLIENT_FORGED_AT,
  createTestEnv,
  gameSaveUpdate,
  seedGameSave,
  seedUserProfile,
  unverified,
  userProfileUpdate,
  validGameSave,
  validUserProfile,
  verified,
} from './helpers';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await createTestEnv();
});

afterEach(async () => {
  await env.clearFirestore();
});

afterAll(async () => {
  await env.cleanup();
});

/** Plant documents for both users with the rules switched off. */
async function seedBothUsers(): Promise<void> {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const raw = ctx.firestore();
    for (const uid of [ALICE, BOB]) {
      await setDoc(doc(raw, 'users', uid), seedUserProfile(uid));
      await setDoc(doc(raw, 'saves', uid), seedGameSave(uid));
    }
  });
}

// ===========================================================================
// Part 1 — happy paths. These must SUCCEED.
// ===========================================================================
describe('happy paths the game depends on', () => {
  it('lets a verified owner create their own profile', async () => {
    const db = verified(env, ALICE).firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE), validUserProfile(ALICE))
    );
  });

  // KNOWN BUG (see file header): blocked by the 1000-expression limit on /saves.
  it.fails('lets a verified owner create their own save', async () => {
    const db = verified(env, ALICE).firestore();
    await assertSucceeds(
      setDoc(doc(db, 'saves', ALICE), validGameSave(ALICE))
    );
  });

  it('lets an owner read back their own profile and save', async () => {
    await seedBothUsers();
    const db = verified(env, ALICE).firestore();
    await assertSucceeds(getDoc(doc(db, 'users', ALICE)));
    await assertSucceeds(getDoc(doc(db, 'saves', ALICE)));
  });

  it('lets a verified owner update their own profile', async () => {
    await seedBothUsers();
    const db = verified(env, ALICE).firestore();
    await assertSucceeds(
      setDoc(
        doc(db, 'users', ALICE),
        userProfileUpdate(ALICE, { displayName: 'Siti Juara' })
      )
    );
  });

  // KNOWN BUG (see file header): blocked by the 1000-expression limit on /saves.
  it.fails('lets a verified owner update their own save with real progress', async () => {
    await seedBothUsers();
    const db = verified(env, ALICE).firestore();
    await assertSucceeds(
      setDoc(
        doc(db, 'saves', ALICE),
        gameSaveUpdate(ALICE, {
          cash: 275_000,
          chapter: 3,
          day: 12,
          numeracyPoints: 480,
          challengesSolved: 17,
          satisfaction: 4.5,
          stock: { alatTulis: 24, snack: 40, atribut: 12 },
          pricesSet: true,
        })
      )
    );
  });

  it('lets a verified owner delete their own save', async () => {
    await seedBothUsers();
    const db = verified(env, ALICE).firestore();
    await assertSucceeds(deleteDoc(doc(db, 'saves', ALICE)));
  });

  // KNOWN BUG (see file header): blocked by the 1000-expression limit on /saves.
  it.fails('accepts every valid uniform, grade level and map', async () => {
    const db = verified(env, ALICE).firestore();
    for (const uniform of ['smp-biru', 'pramuka', 'batik-hijau', 'osis-merah']) {
      for (const gradeLevel of [7, 8, 9]) {
        await env.clearFirestore();
        await assertSucceeds(
          setDoc(
            doc(db, 'saves', ALICE),
            validGameSave(ALICE, {
              profile: { name: 'Pengurus', uniform, gradeLevel, gender: 'male' },
              currentMap: 'wholesale',
            })
          )
        );
      }
    }
  });
});

// ===========================================================================
// Part 2 — security_spec.md §2, the "Dirty Dozen". These must FAIL.
// ===========================================================================
describe('security_spec.md §2 adversarial payloads', () => {
  it('§2.1 rejects unauthenticated read and write of a save', async () => {
    await seedBothUsers();
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'saves', ALICE)));
    await assertFails(setDoc(doc(db, 'saves', ALICE), validGameSave(ALICE)));
  });

  it('§2.2 rejects a cross-user profile read', async () => {
    await seedBothUsers();
    const db = verified(env, ALICE).firestore();
    await assertFails(getDoc(doc(db, 'users', BOB)));
    await assertFails(getDoc(doc(db, 'saves', BOB)));
  });

  it('§2.3 rejects writing to another user’s save path', async () => {
    const db = verified(env, ALICE).firestore();
    // ownerId is Alice's own uid, but the document path belongs to Bob.
    await assertFails(setDoc(doc(db, 'saves', BOB), validGameSave(ALICE)));
  });

  it('§2.4 rejects a spoofed ownerId inside your own save', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(doc(db, 'saves', ALICE), validGameSave(ALICE, { ownerId: BOB }))
    );
  });

  it('§2.5 rejects writes from an unverified email', async () => {
    const db = unverified(env, ALICE).firestore();
    await assertFails(setDoc(doc(db, 'users', ALICE), validUserProfile(ALICE)));
    await assertFails(setDoc(doc(db, 'saves', ALICE), validGameSave(ALICE)));
  });

  it('§2.6 rejects ghost field injection such as isAdmin', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE), validUserProfile(ALICE, { isAdmin: true }))
    );
    await assertFails(
      setDoc(doc(db, 'saves', ALICE), validGameSave(ALICE, { isAdmin: true }))
    );
  });

  it('§2.7 rejects client-forged createdAt and updatedAt', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, { createdAt: CLIENT_FORGED_AT })
      )
    );
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, { updatedAt: CLIENT_FORGED_AT })
      )
    );
  });

  it('§2.8 rejects mutating createdAt or ownerId on update', async () => {
    await seedBothUsers();
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        gameSaveUpdate(ALICE, { createdAt: CLIENT_FORGED_AT })
      )
    );
    await assertFails(
      setDoc(doc(db, 'saves', ALICE), gameSaveUpdate(ALICE, { ownerId: BOB }))
    );
  });

  it('§2.9 rejects oversized name and displayName', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, {
          profile: {
            name: 'A'.repeat(31),
            uniform: 'smp-biru',
            gradeLevel: 7,
            gender: 'female',
          },
        })
      )
    );
    await assertFails(
      setDoc(
        doc(db, 'users', ALICE),
        validUserProfile(ALICE, { displayName: 'B'.repeat(81) })
      )
    );
  });

  it('§2.10 rejects invalid uniform and currentMap enums', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, {
          profile: {
            name: 'Pengurus',
            uniform: 'admin_suit',
            gradeLevel: 7,
            gender: 'female',
          },
        })
      )
    );
    await assertFails(
      setDoc(doc(db, 'saves', ALICE), validGameSave(ALICE, { currentMap: 'dungeon' }))
    );
  });

  it('§2.11 rejects out-of-range cash, satisfaction and chapter', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(doc(db, 'saves', ALICE), validGameSave(ALICE, { cash: -5000 }))
    );
    await assertFails(
      setDoc(doc(db, 'saves', ALICE), validGameSave(ALICE, { satisfaction: 9.9 }))
    );
    await assertFails(
      setDoc(doc(db, 'saves', ALICE), validGameSave(ALICE, { chapter: 99 }))
    );
  });

  it('§2.12 rejects listing the users and saves collections', async () => {
    await seedBothUsers();
    const db = verified(env, ALICE).firestore();
    await assertFails(getDocs(collection(db, 'users')));
    await assertFails(getDocs(collection(db, 'saves')));
  });
});

// ===========================================================================
// Part 3 — invariants stated in security_spec.md §1 but not in the Dirty Dozen.
// ===========================================================================
describe('additional invariants', () => {
  it('never allows deleting a user profile, even your own', async () => {
    await seedBothUsers();
    const db = verified(env, ALICE).firestore();
    await assertFails(deleteDoc(doc(db, 'users', ALICE)));
  });

  it('rejects a save that is missing a required field', async () => {
    const db = verified(env, ALICE).firestore();
    const incomplete = validGameSave(ALICE);
    delete incomplete.categoryStats;
    await assertFails(setDoc(doc(db, 'saves', ALICE), incomplete));
  });

  it('rejects a categoryStats map with an unknown category', async () => {
    const db = verified(env, ALICE).firestore();
    const stat = { attempts: 0, correct: 0, points: 0 };
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, {
          categoryStats: {
            Bilangan: { ...stat },
            'Konversi Satuan': { ...stat },
            Persentase: { ...stat },
            Data: { ...stat },
            Proporsi: { ...stat },
            Aljabar: { ...stat },
          },
        })
      )
    );
  });

  it('rejects stock above the per-shelf cap', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, { stock: { alatTulis: 101, snack: 0, atribut: 0 } })
      )
    );
  });

  it('rejects another user deleting your save', async () => {
    await seedBothUsers();
    const db = verified(env, BOB).firestore();
    await assertFails(deleteDoc(doc(db, 'saves', ALICE)));
  });
});
