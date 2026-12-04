# Findings from the first run of the Firestore rules harness

Environment: Firestore emulator (firebase-tools 15.38.1, Temurin 21),
`@firebase/rules-unit-testing` 6, rules as of commit `54d2906`.

## Finding 1 (blocking) — no game save can ever be written

Every `create` and `update` on `/saves/{userId}` is rejected, including
perfectly valid payloads produced by the game itself:

```
7 PERMISSION_DENIED:
Unable to evaluate the expression as the maximum of 1000 expressions
to evaluate has been reached. for 'create' @ L148,
... for 'update' @ L154
```

Firestore caps rule evaluation at 1000 expressions per request.
`isValidGameSave()` exceeds it on its own:

- two 23-element key lists (`hasAll` **and** `hasOnly`) on the same keys,
- `isValidCategoryStats()`, which calls `isValidCatStat()` five times
  (~10 expressions each),
- `isValidShelfStock()` and `isValidPlayerProfile()`,
- ~40 further per-field type and range checks.

`update` is worse than `create`: it evaluates all of the above and then a
21-element `diff(existing()).affectedKeys().hasOnly([...])`.

This is fail-closed, so it is not a security hole — but the save feature is
non-functional in production, for every player.

### Verified partial fix (not applied)

Replacing the duplicated key lists in `isValidGameSave()`

```
data.keys().hasAll([...23 keys...]) && data.keys().hasOnly([...23 keys...])
```

with

```
data.keys().size() == 23 && data.keys().hasOnly([...23 keys...])
```

brings `create` under the budget — the suite went from 3 failures to 1.
`update` still exceeds it and needs a further reduction (for example
hoisting the repeated `isValidCatStat` work, or dropping the redundant
`affectedKeys().hasOnly(...)` whose keys are already pinned by the
validator plus the explicit `ownerId`/`createdAt` immutability checks).

The rules were reverted after each experiment; this repository still
contains the original, broken rules. Fixing them is a deliberate decision
for the repository owner, not something this harness should slip in.

## Finding 2 — the `/saves` adversarial tests are currently vacuous

Because *all* `/saves` writes are denied by Finding 1, an `assertFails`
on a `/saves` write passes no matter what the rule says. Mutation testing
proves it:

| # | Mutation | Expected | Result |
|---|----------|----------|--------|
| M1 | `/users` `allow get` loses `isOwner(userId)` | detected | **detected** (red) |
| M2 | `/users` `allow delete: if false` → `if isOwner(userId)` | detected | **detected** (red) |
| M3 | `isValidGameSave` loses `data.ownerId == request.auth.uid` | detected | **NOT detected** (stayed green) |
| M4 | M3 **plus** the Finding 1 key-list fix | detected | **detected** (red) |

M1 and M2 show the harness genuinely bites where the rules can be
evaluated. M3 shows it cannot speak about `/saves` today. M4 shows the
tests themselves are sound — they start working the moment the rules fit
the evaluation budget.

So the `/saves` section of this suite should be treated as *pending*, not
as passing, until Finding 1 is fixed.

## Reproducing

```
bun install
bun run test        # whole suite
```

To run a single case, go through the emulator wrapper directly -- the `test`
script passes a fixed command string to `emulators:exec`, so appending
`-- -t ...` to `bun run test` reaches firebase, not vitest:

```
npx firebase emulators:exec --only firestore --project demo-koperasi-juara "npx vitest run -t \"spoofed ownerId\""
```

Use double quotes for the inner filter, escaped for your shell; the single
quotes some shells accept are not re-quoted on the way to vitest and the
filter arrives truncated.

Requires a JDK on `PATH` — the Firestore emulator is a Java program and
`firebase-tools` only wraps it.
