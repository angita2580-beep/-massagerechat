# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **PII Isolation**: User email, phone, and legal names live exclusively in `/users/{uid}/private/info`, readable and writable only by the owner (`uid == request.auth.uid`) or a verified Admin.
2. **18+ Consent & Verification Gate**: No profile or verification record may be created without `ageConfirmed18Plus == true` and `consentConfirmed == true`.
3. **Privilege Escalation Prevention**: Non-admin users can never set `verified: true`, `featured: true`, `status: 'published'` (if restricted) or `verificationStatus: 'verified'`, nor create documents in `/admins`.
4. **Immutable Ownership & Timestamps**: `ownerUid`, `authorUid`, `reporterUid`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Query Security**: Public `list` queries on `/profiles`, `/agencies`, and `/reviews` strictly filter on `resource.data.status == 'published'` / `'active'` / `'approved'` unless the caller is the owner or an admin.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Profile Create**: Authenticated user A submits `ownerUid: "user_b"` on `/profiles/{id}`.
2. **Shadow Field Injection on Profile Create**: User submits valid profile plus extra ghost field `isSuperVip: true`.
3. **Privilege Escalation on Profile Create**: Non-admin user submits `verified: true, featured: true`.
4. **Underage / Missing Consent Bypass**: User submits profile with `ageConfirmed18Plus: false`.
5. **PII Leak Read**: User B attempts `get` on `/users/user_a/private/info`.
6. **Admin Spoof via Unverified Email**: Request with `email: "angita2580@gmail.com"` and `email_verified: false` tries to write `/countries/de`.
7. **Timestamp Forgery**: User submits `createdAt: "2020-01-01T00:00:00Z"` instead of server timestamp `request.time`.
8. **ID Poisoning**: User attempts `setDoc` on `/profiles/` with a 500-character ID or invalid characters (`../admin`).
9. **Type / Array Poisoning**: User submits `photos` array with 50 items or non-string element `[123]`.
10. **Review Self-Approval**: User creates a review on `/reviews/{id}` with `status: "approved"` or `authorVerified: true`.
11. **Terminal State / Report Tampering**: Reporter tries to update `/reports/{id}` status to `"dismissed"`.
12. **Unscoped List Scraping**: Unauthenticated client runs `getDocs(collection(db, "verifications"))` or `getDocs(collection(db, "auditLogs"))`.
