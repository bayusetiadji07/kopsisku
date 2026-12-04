# What the first run of this harness found, and what was done about it

Environment: Firestore emulator (firebase-tools 15.38.1, Temurin 21),
`@firebase/rules-unit-testing` 6.

The suite is green: **31/31**, plus `bun run lint`, `bun run typecheck`
and `bun run build`. Three defects were found on the way there — two in
`firestore.rules`, one in the tests themselves. All are fixed; the
evidence is kept here because the reasoning is not obvious from the diff.

## Finding 1 (fixed) — the game could not save at all

Every `create` and `update` on `/saves/{userId}` was refused, valid
payloads included:

```
7 PERMISSION_DENIED:
Unable to evaluate the expression as the maximum of 1000 expressions
to evaluate has been reached. for 'create' @ L148
```

Firestore caps rule evaluation at 1000 expressions per request, and
`isValidGameSave()` exceeded it on its own. It failed closed, so it was
never a security hole — but the save feature was dead for every player.

What cost the budget:

- each of the five validators spelled its key list out **twice**, once for
  `hasAll` and once for `hasOnly` — including a 23-element list in
  `isValidGameSave()`;
- `isValidCategoryStats()` calls `isValidCatStat()` five times, so every
  expression saved inside it was saved five times over;
- `update` paid for all of the above and then a 21-element
  `diff(existing()).affectedKeys().hasOnly([...])`.

The fix, in two parts:

1. `keys().hasAll(L) && keys().hasOnly(L)` became
   `keys().size() == N && keys().hasOnly(L)` in all five validators. With
   exactly `N` keys, all drawn from an `N`-element set, the key set *is*
   `L`, so this is the same constraint at half the cost.
2. The `affectedKeys()` allowlist on `/saves` `update` was dropped as
   redundant: `isValidGameSave()` already pins the key set to those 23
   keys, and the two equality checks beside it pin the only two that must
   not change. The allowlist of "the other 21" stated the same thing a
   third time. Mutation S3 below confirms the remaining checks carry the
   weight.

`/users` was deliberately left alone — it is well inside the budget, and a
rule that works does not need editing.

## Finding 2 (fixed) — a test that passed for the wrong reason

With Finding 1 outstanding, *every* `/saves` write was denied, so an
`assertFails` on one passed no matter what the rule said. That made the
whole `/saves` half of the suite vacuous, which is how the second defect
stayed hidden: mutation S6 deleted `cash <= 1000000000` and the suite
stayed green, because the only cash case was `cash: -5000` — rejected by
the untouched `cash >= 0`.

Five ranges turned out to be tested at one end only (`cash`,
`satisfaction`, `chapter`, `stock`, `profile.name`). `rejects the untested
end of every range` now covers the other end of each, and the missing
empty-`displayName` case was added for `/users`.

## The one behaviour change from dropping `affectedKeys()`

Raised in review, and worth stating precisely because the obvious reading
is slightly too broad. Removing the allowlist is safe for `ownerId` and
`createdAt` — both are pinned by the explicit equality checks, and
mutation S3 proves it. There is exactly one other difference, and it only
shows up on a `/saves` document that holds a key outside the 23-key
schema:

- **A full replacement that drops the stray key is now allowed.** The old
  allowlist counted the vanishing key as "affected" and refused, so such a
  document could never be written again. Verified against the emulator.
- **A partial update is still refused**, before and after. `request.resource.data`
  on an update is the *merged result*, so it still has 24 keys and fails
  `keys().size() == 23`. Also verified.

So the change is narrower than "updates may now delete unknown keys": only
a wholesale replacement carrying a fully valid 23-key payload can, with
`ownerId` and `createdAt` preserved. That is normalisation toward the
schema, not a loosening — and it un-bricks a document the old rule had
frozen permanently. Both edges are pinned by tests in
`rules.test.ts` ("normalise a legacy save", "partial update to a legacy
save").

## Finding 3 (fixed) — two self-reported profile fields

Neither was privilege escalation: both concern fields a user writes into
their *own* document, so they mattered only if the app trusted them
downstream. Both were verified against the emulator before and after.

1. **`users/{uid}.email` was not pinned to the verified token email.**
   `isValidUserProfile()` checked only `is string` and a 3–120 length, so a
   verified user could store `attacker@evil.example` in their own profile,
   and anything reading the field as an identity was reading self-reported
   data. Now `data.email == request.auth.token.email`.

   The length cap moved 120 → 254 (the practical maximum for an address,
   RFC 5321) and `src/firebase.ts` was changed to match. That part is not
   cosmetic: the client truncated with `slice(0, 120)`, so pinning equality
   while leaving the cap at 120 would have made a longer address produce a
   truncated value that can never equal the token — a `PERMISSION_DENIED`
   on sign-in that the user could do nothing about.

2. **`users/{uid}.photoUrl` had no scheme restriction** and accepted
   `javascript:alert(1)`. Now it must be `https://...` — or the empty
   string, which is the case the client actually writes
   (`(user.photoURL || '').slice(0, 500)`) when the Google account has no
   picture. Omitting that branch would break sign-in for every user without
   a profile photo, which is why mutation S11 exists.

   Today both call sites read `authUser.photoURL` from the live auth object
   rather than this field, and render it into `<img src>`, where a
   `javascript:` URL would not execute. The restriction is for whoever next
   reads the stored value, into an `href` or into markup.

## Mutation testing

Each mutation was applied to `firestore.rules`, the relevant case run, and
the file reverted. "Detected" means the suite went red.

Before Finding 1 was fixed:

| Mutation | Expected | Result |
|---|---|---|
| `/users` `get` loses `isOwner(userId)` | detected | **detected** |
| `/users` `delete: if false` → `if isOwner(userId)` | detected | **detected** |
| `isValidGameSave` loses `ownerId == request.auth.uid` | detected | **NOT detected** |
| the same, plus the Finding 1 fix | detected | **detected** |

After both fixes:

| # | Mutation | Expected | Result |
|---|---|---|---|
| S1 | `isValidGameSave` loses `ownerId == request.auth.uid` | detected | **detected** |
| S2 | `uniform` enum widened to `is string` | detected | **detected** |
| S3 | `createdAt` immutability dropped from `update` | detected | **detected** |
| S4 | key set unpinned (`size() == 23` → `>= 23`, `hasOnly` → `hasAll`) | detected | **detected** |
| S5 | `email_verified == true` requirement dropped | detected | **detected** |
| S6 | `cash <= 1000000000` removed | detected | **detected** |
| S7 | `satisfaction >= 0` removed | detected | **detected** |
| S8 | `profile.name.size() >= 1` removed | detected | **detected** |
| S9 | `email == request.auth.token.email` removed | detected | **detected** |
| S10 | `photoUrl` scheme check removed | detected | **detected** |
| S11 | `photoUrl` check forgets the empty-string branch | detected | **detected** |
| S12 | `allow list: if false` → `if isSignedIn()` on both collections | detected | **detected** |
| S13 | `satisfaction <= 5` removed (the end S7 does not touch) | detected | **detected** |
| C1 | two independent `is bool` checks reordered (no semantic change) | **not** detected | **not detected** |

S12 and S13 were added when the suite was re-run to gate CI on it: S12
covers `security_spec.md` §2.12, the one payload the table above had no
mutation for, and each failed exactly one case (`§2.12 rejects listing the
users and saves collections` and `§2.11 rejects out-of-range cash,
satisfaction and chapter`), leaving the other 30 green — so the suite
localises a regression rather than just going red.

S1 is the one that flipped: undetectable before Finding 1 was fixed,
detected after. S3 is the one that matters for the `affectedKeys()`
removal. S11 matters because the obvious way to write the `photoUrl` rule
forgets that the client writes `''` for a user with no picture, which would
break sign-in for them. C1 is a control — a mutation that changes nothing
must leave the suite green, or "detected" would mean nothing.

## Reproducing

```
bun install
bun run test        # whole suite
```

To run a single case, go through the emulator wrapper directly — the
`test` script hands a fixed command string to `emulators:exec`, so
appending `-- -t ...` to `bun run test` reaches firebase, not vitest:

```
npx firebase emulators:exec --only firestore --project demo-koperasi-juara "npx vitest run -t \"spoofed ownerId\""
```

Use double quotes for the inner filter, escaped for your shell; the single
quotes some shells accept are not re-quoted on the way to vitest and the
filter arrives truncated.

Requires a JDK on `PATH` — the Firestore emulator is a Java program and
`firebase-tools` only wraps it.

On every pull request, `.github/workflows/ci.yml` runs this suite alongside
`lint`, `typecheck` and `build`, with Temurin 21 installed for the emulator,
so a rules change that breaks one of these cases fails the PR instead of
reaching `main`.
