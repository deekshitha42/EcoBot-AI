# EcoBot AI Firestore Security Specification

## Data Invariants
1. **Default Deny**: No collection is readable or writable unless explicitly permitted by a match block.
2. **PII Isolation**: User profiles (`/users/{userId}`) and private records (`/waste_scans`, `/waste_reports`, `/chat_messages`) are readable only by the owning UID or a verified admin.
3. **Role Protection**: Users cannot self-assign `role: 'admin'` or create `/admins/{uid}` documents. Admin privileges require either a trusted `/admins/{uid}` document or the bootstrapped runtime admin email with `email_verified == true`.
4. **Immutable Ownership & Timestamps**: `userId`, `uid`, `createdBy`, and `createdAt` must equal the caller UID / `request.time` on creation and cannot be changed on update.
5. **Report Status Workflow**: New illegal dumping reports must start with `status: 'pending'` and empty `adminNotes`. Only admins can update `status` and `adminNotes`.
6. **Public Directories**: `/recycling_centres` and `/disposal_guides` are publicly readable (no PII), and writable strictly by verified admins.
7. **Size & Type Bounds**: Every string, number, and array is bounded to prevent oversized payloads and shadow fields.

## Dirty Dozen Adversarial Payloads (must all return PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1`
2. Authenticated non-owner `u2` reading `/users/u1`
3. User `u1` creating `/users/u1` with `role: 'admin'`
4. User `u1` updating `/users/u1` with shadow field `isVerified: true`
5. User `u1` creating `/admins/u1`
6. Spoofed admin email with `email_verified: false` reading `/users`
7. User `u1` creating `/waste_scans/s1` with `userId: 'u2'`
8. Unfiltered list query on `/waste_scans` by non-admin `u1`
9. User `u1` creating `/waste_reports/r1` with `status: 'resolved'`
10. User `u1` updating `/waste_reports/r1` to change `status` or `adminNotes`
11. Non-admin `u1` creating or deleting `/recycling_centres/c1`
12. Poisoned 1500-char document ID or oversized `description` (>1200 chars) on `/waste_reports`
