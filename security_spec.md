# Security Specification & Payload Audit — Koperasi Juara

## 1. Data Invariants
1. A `/users/{userId}` document may only be read, created, updated, or deleted by the verified Google user whose `request.auth.uid == userId` and `uid == userId`. Deletion is part of deleting the account.
2. A `/saves/{userId}` document may only be read, created, updated, or deleted by the verified Google user whose `request.auth.uid == userId` and `ownerId == userId`.
3. Public collection listing (`allow list`) on `/users` and `/saves` is strictly disabled to prevent PII or player progress enumeration.
4. `createdAt` and `ownerId`/`uid` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. Every nested object (`profile`, `stock`, `categoryStats`) and string field enforces exact key allowlists and bounded numeric/string ranges.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/saves/uid_1` (`request.auth == null`).
2. Cross-user read to `/users/uid_other` by authenticated `uid_1`.
3. Cross-user write to `/saves/uid_other` with `ownerId: "uid_1"` (path mismatch).
4. Spoofed `ownerId` inside `/saves/uid_1` (`ownerId: "uid_other"`).
5. Unverified email write (`request.auth.token.email_verified == false`).
6. Shadow/ghost field injection (`{ ..., isAdmin: true }`) on `/users/{uid}` or `/saves/{uid}`.
7. Client-forged `createdAt` or `updatedAt` timestamp not equal to `request.time`.
8. Mutating `createdAt` or `ownerId` during `update` on `/saves/{uid}`.
9. Oversized `profile.name` (> 30 chars) or `displayName` (> 80 chars).
10. Invalid uniform enum (`profile.uniform: "admin_suit"`) or invalid `currentMap` (`"dungeon"`).
11. Negative `cash` (`-5000`) or out-of-range `satisfaction` (`9.9`) or `chapter` (`99`).
12. Query listing `collection(db, "users")` or `collection(db, "saves")` (`allow list: if false`).
