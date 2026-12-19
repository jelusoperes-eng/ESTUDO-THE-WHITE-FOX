# Security Specification — ESTUDO PCMG (Firestore & Auth)

## 1. Data Invariants
- **PII Isolation**: Student email addresses and account approval states live exclusively in `/users/{userId}` and are readable only by the owning user (`uid == request.auth.uid`) or a verified administrator (`jelusoperes@gmail.com` or `/admins/{uid}`).
- **Approval Gate**: Newly registered accounts start with `role: 'student'` and `status: 'pending'`. Students cannot self-approve or escalate `role` to `'admin'`.
- **Ranking Gate**: Only verified, approved users (`status == 'approved'`) or admins can create/update their own `/ranking/{entryId}` entry; `/ranking` never stores `email` or private fields.
- **Private Real-Time Workspace Gate**: `/users/{userId}/workspace/{docId}` and `/users/{userId}/materias/{subjectId}` belong strictly to `userId`. Only the verified owner whose parent `/users/{userId}` document is `approved` (or an admin) can read, list, create, update, or delete their workspace and subject documents.
- **Temporal & Identity Integrity**: `createdAt` (immutable on `/users`) and `updatedAt` must match `request.time` on Firestore writes, and `uid` inside subcollection documents must match the parent `{userId}` path and `request.auth.uid`.

## 2. Adversarial Test Vectors ("Dirty Dozen" Scenarios)
1. **Unauthenticated read on `/users/{uid}` or `/users/{uid}/workspace/progress`** -> `PERMISSION_DENIED` (`isOwner || isAdmin` fails).
2. **Self-promotion on create (`role: 'admin'`)** -> `PERMISSION_DENIED` (`incoming().role == 'student'` enforced for non-admin).
3. **Self-approval on create (`status: 'approved'`)** -> `PERMISSION_DENIED` (`incoming().status == 'pending'` enforced for non-admin).
4. **Privilege escalation on update (`role: 'admin'` or `status: 'approved'`)** -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(...)` + equality invariant blocks `role`/`status` mutations by owners).
5. **Cross-user workspace/materias access (`get` or `write` `/users/otherUid/workspace/progress` or `/users/otherUid/materias/lp`)** -> `PERMISSION_DENIED`.
6. **Blanket list query on `/users` or subcollections by wrong user** -> `PERMISSION_DENIED` (`existing().uid == request.auth.uid` enforced).
7. **Shadow ghost field (`isVerified: true` in `/users`, `/ranking`, `/workspace`, or `/materias`)** -> `PERMISSION_DENIED` (`hasOnly(...)` rejects unknown keys).
8. **Pending/rejected user writing to `/ranking/{uid}`, `/users/{uid}/workspace/*`, or `/users/{uid}/materias/*`** -> `PERMISSION_DENIED` (`get(/users/uid).data.status == 'approved'` rejects pending/rejected users).
9. **Spoofed timestamp (`createdAt != request.time` or `updatedAt != request.time`)** -> `PERMISSION_DENIED`.
10. **Oversized ID poisoning (`userId`, `docId`, or `subjectId` > 128 chars or invalid chars)** -> `PERMISSION_DENIED` (`isValidId` regex + size guard).
11. **Oversized string or unbounded list poisoning (`items.size() > 250`, `errorNotebook.size() > 250`, `bio > 280`)** -> `PERMISSION_DENIED`.
12. **Unverified email spoofing admin (`email == 'jelusoperes@gmail.com', email_verified == false`)** -> `PERMISSION_DENIED` (`email_verified == true` required).
