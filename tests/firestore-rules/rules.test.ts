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
 * The happy paths are not decoration. Firestore caps rule evaluation at 1000
 * expressions per request, and the first run of this suite found that
 * `isValidGameSave()` blew that budget: every write to `/saves` was refused,
 * valid ones included, so the game could not save at all. While that was
 * true the adversarial `/saves` cases all passed for the wrong reason -- the
 * expression limit, not the protection each one names. Keep the happy paths
 * green, or the rest of this file stops meaning anything.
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
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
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

  it('lets a verified owner create their own save', async () => {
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

  it('lets a verified owner update their own save with real progress', async () => {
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

  it('accepts every valid uniform, grade level and map', async () => {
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
  it('lets a player delete their own account data, twice if need be', async () => {
    await seedBothUsers();
    const db = verified(env, ALICE).firestore();
    for (const path of ['leaderboard', 'saves', 'users', 'leaderboard', 'saves', 'users']) {
      await assertSucceeds(deleteDoc(doc(db, path, ALICE)));
    }
  });

  it("never allows deleting someone else's profile", async () => {
    await seedBothUsers();
    await assertFails(deleteDoc(doc(verified(env, ALICE).firestore(), 'users', BOB)));
    await assertFails(deleteDoc(doc(env.unauthenticatedContext().firestore(), 'users', ALICE)));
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

  // Every range in the rules has two ends, but the cases above happen to test
  // only one end per field. Mutation testing caught that: deleting
  // `cash <= 1000000000` left the suite green, because the only cash case is a
  // negative value, which the untouched `cash >= 0` still rejects. This closes
  // the other end of each range.
  it('rejects the untested end of every range', async () => {
    const db = verified(env, ALICE).firestore();
    const cases: Array<[string, Record<string, unknown>]> = [
      ['cash above the cap', { cash: 2_000_000_000 }],
      ['satisfaction below zero', { satisfaction: -0.5 }],
      ['chapter below one', { chapter: 0 }],
      ['stepIndex above the cap', { stepIndex: 51 }],
      ['day below one', { day: 0 }],
      ['timeMinutes beyond a day', { timeMinutes: 1441 }],
      ['playerX off the map', { playerX: 2001 }],
      ['playerY below zero', { playerY: -1 }],
      ['numeracyPoints above the cap', { numeracyPoints: 10_000_001 }],
      ['challengesSolved above the cap', { challengesSolved: 100_001 }],
      ['bgmVolume above one', { bgmVolume: 1.5 }],
      ['negative stock', { stock: { alatTulis: -1, snack: 0, atribut: 0 } }],
      [
        'empty player name',
        {
          profile: {
            name: '',
            uniform: 'smp-biru',
            gradeLevel: 7,
            gender: 'female',
          },
        },
      ],
    ];
    for (const [label, patch] of cases) {
      try {
        await assertFails(
          setDoc(doc(db, 'saves', ALICE), validGameSave(ALICE, patch))
        );
      } catch (err) {
        throw new Error(
          `the rules accepted ${label}, which they should reject: ${String(err)}`
        );
      }
    }
  });

  // `email` and `photoUrl` on a profile are written by the client, so the rules
  // pin what they are allowed to be: the email must be the one in the verified
  // token, and the photo must be https (or absent). See FINDINGS.md.
  it('rejects a profile email that is not the verified token email', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, 'users', ALICE),
        validUserProfile(ALICE, { email: 'attacker@evil.example' })
      )
    );
  });

  it('rejects a photoUrl that is not https', async () => {
    const db = verified(env, ALICE).firestore();
    for (const photoUrl of [
      'javascript:alert(1)',
      'data:text/html;base64,PHNjcmlwdD4=',
      'http://example.com/avatar.png',
      '//example.com/avatar.png',
    ]) {
      try {
        await assertFails(
          setDoc(doc(db, 'users', ALICE), validUserProfile(ALICE, { photoUrl }))
        );
      } catch (err) {
        throw new Error(
          `the rules accepted photoUrl ${photoUrl}: ${String(err)}`
        );
      }
    }
  });

  // The client writes '' when the Google account has no picture, so this has to
  // keep working or sign-in breaks for those users.
  it('accepts an empty photoUrl, which is the no-photo case', async () => {
    const db = verified(env, ALICE).firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE), validUserProfile(ALICE, { photoUrl: '' }))
    );
  });

  it('rejects an empty displayName on a user profile', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE), validUserProfile(ALICE, { displayName: '' }))
    );
  });

  // The cap is 200, not 100: the `rak` upgrade buys bigger shelves, and
  // src/utils/upgrades.ts clamps writes to the same number.
  it('accepts stock up to the largest shelf the rak upgrade can buy', async () => {
    const db = verified(env, ALICE).firestore();
    await assertSucceeds(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, { stock: { alatTulis: 200, snack: 0, atribut: 0 } })
      )
    );
  });

  it('rejects stock above the per-shelf cap', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, { stock: { alatTulis: 201, snack: 0, atribut: 0 } })
      )
    );
  });

  it('rejects an upgrade level outside 0..3', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, {
          upgrades: { rak: 4, kulkas: 0, etalase: 0, gudang: 0 },
        })
      )
    );
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, {
          upgrades: { rak: -1, kulkas: 0, etalase: 0, gudang: 0 },
        })
      )
    );
  });

  it('rejects a fractional upgrade level', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, {
          upgrades: { rak: 1.5, kulkas: 0, etalase: 0, gudang: 0 },
        })
      )
    );
  });

  it('rejects an upgrades map with a stray key', async () => {
    const db = verified(env, ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, 'saves', ALICE),
        validGameSave(ALICE, {
          upgrades: { rak: 0, kulkas: 0, etalase: 0, gudang: 0, curang: 3 },
        })
      )
    );
  });

  it('rejects a save with no upgrades map at all', async () => {
    const db = verified(env, ALICE).firestore();
    const payload = validGameSave(ALICE) as Record<string, unknown>;
    delete payload.upgrades;
    await assertFails(setDoc(doc(db, 'saves', ALICE), payload));
  });

  // Dropping the `affectedKeys().hasOnly([...])` allowlist from /saves update
  // (see FINDINGS.md) has one deliberate behaviour change, and these two pin
  // its exact edge. A save that somehow holds a key outside the 23-key schema
  // can now be normalised by a full replacement -- the old allowlist counted
  // the vanishing key as "affected" and refused. Partial updates to such a
  // document are still refused either way, because the merged result has 24
  // keys and fails `keys().size() == 23`.
  it('lets an owner normalise a legacy save holding an off-schema key', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'saves', ALICE), {
        ...seedGameSave(ALICE),
        legacyJunk: 'written before the schema was pinned',
      });
    });
    const db = verified(env, ALICE).firestore();
    await assertSucceeds(
      setDoc(doc(db, 'saves', ALICE), gameSaveUpdate(ALICE, { cash: 777 }))
    );
  });

  it('still rejects a partial update to a legacy save holding an off-schema key', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'saves', ALICE), {
        ...seedGameSave(ALICE),
        legacyJunk: 'written before the schema was pinned',
      });
    });
    const db = verified(env, ALICE).firestore();
    await assertFails(updateDoc(doc(db, 'saves', ALICE), { cash: 123 }));
  });

  it('rejects another user deleting your save', async () => {
    await seedBothUsers();
    const db = verified(env, BOB).firestore();
    await assertFails(deleteDoc(doc(db, 'saves', ALICE)));
  });
});

describe('leaderboard', () => {
  const entry = (over: Record<string, unknown> = {}) => ({
    name: 'Alya',
    gradeLevel: 7,
    stage: 2,
    score: 640,
    points: 800,
    day: 3,
    updatedAt: serverTimestamp(),
    ...over,
  });
  const at = (ctx: ReturnType<typeof verified>, uid = ALICE) => doc(ctx.firestore(), 'leaderboard', uid);
  const top = (ctx: { firestore: () => ReturnType<ReturnType<typeof verified>['firestore']> }, n: number) =>
    getDocs(query(collection(ctx.firestore(), 'leaderboard'), orderBy('score', 'desc'), limit(n)));

  it('lets a verified player post, improve and remove their own score', async () => {
    const me = verified(env, ALICE);
    await assertSucceeds(getDoc(at(me)));
    await assertSucceeds(setDoc(at(me), entry()));
    await assertSucceeds(setDoc(at(me), entry({ score: 700 })));
    await assertSucceeds(deleteDoc(at(me)));
  });

  it('is readable by anyone, twenty rows at a time', async () => {
    await assertSucceeds(setDoc(at(verified(env, ALICE)), entry()));
    await assertSucceeds(top(env.unauthenticatedContext(), 20));
    await assertFails(top(env.unauthenticatedContext(), 21));
    await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), 'leaderboard')));
  });

  it('refuses a score for somebody else, or from an unverified account', async () => {
    await assertFails(setDoc(at(verified(env, BOB), ALICE), entry()));
    await assertFails(setDoc(at(unverified(env, ALICE)), entry()));
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'leaderboard', ALICE), entry()));
    await assertSucceeds(setDoc(at(verified(env, ALICE)), entry()));
    await assertFails(deleteDoc(at(verified(env, BOB), ALICE)));
    await assertFails(getDoc(at(verified(env, BOB), ALICE)));
  });

  it('refuses impossible scores, lower scores and extra fields', async () => {
    const me = at(verified(env, ALICE));
    await assertFails(setDoc(me, entry({ score: 1042 })));
    await assertFails(setDoc(me, entry({ score: 640.5 })));
    await assertFails(setDoc(me, entry({ email: 'uid_1@example.com' })));
    await assertFails(setDoc(me, entry({ name: '' })));
    await assertFails(setDoc(me, entry({ name: 'x'.repeat(19) })));
    await assertFails(setDoc(me, entry({ stage: 5 })));
    await assertFails(setDoc(me, entry({ updatedAt: CLIENT_FORGED_AT })));
    await assertSucceeds(setDoc(me, entry({ score: 1041 })));
    await assertFails(setDoc(me, entry({ score: 1040 })));
  });
});
