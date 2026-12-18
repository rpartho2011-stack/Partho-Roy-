# Zyntrova Security Specification (Phase 0: Payload-First TDD)

## 1. Data Invariants
1. **Exclusive Owner Admin Control**: Only the verified owner (`rpartho770@gmail.com` with `email_verified == true`) or a pre-registered `/admins/{uid}` document can create, update, or delete `/apps/{appId}` or `/site_settings/{settingId}`.
2. **No Draft Leakage**: Public visitors (`list` and `get` on `/apps`) can ONLY read documents where `status == 'published'`. Draft apps are strictly restricted to the verified owner.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` on `/apps/{appId}` and `userId`, `appId`, `createdAt` on `/apps/{appId}/reviews/{reviewId}` cannot be changed after creation, and timestamps must equal `request.time`.
4. **Master Gate on Subcollections**: A review at `/apps/{appId}/reviews/{reviewId}` can only be created if the parent `/apps/{appId}` exists and has `status == 'published'`.
5. **PII Isolation**: Zero email addresses, phone numbers, or private user fields are stored in `/apps` or `/reviews`.
6. **Bounded Strings & Arrays**: All strings have explicit `.size()` bounds; `supportedDevices` is bounded to `<= 6` elements with first-element type validation; document IDs match `^[a-zA-Z0-9_\\-]+$`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Non-Owner App Create**: Authenticated user `attacker@example.com` tries to create `/apps/malicious-app`. -> `PERMISSION_DENIED`.
2. **Email Spoofing Attack**: User with `email == 'rinagb85@gmail.com'` and `email_verified == false` attempts to create or update `/apps/app-1`. -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on App**: Admin sends valid app payload plus `"isOfficial": true` ghost field. -> `PERMISSION_DENIED` (`hasOnly` rejection).
4. **Draft Leak List Query**: Public visitor runs unbounded `collection('apps')` without `where('status', '==', 'published')`. -> `PERMISSION_DENIED` (`allow list` requires `resource.data.status == 'published' || isAdmin()`).
5. **ID Poisoning**: User submits review with 200-char invalid ID containing slashes/spaces `../../hack`. -> `PERMISSION_DENIED` (`isValidId` regex & size check).
6. **Admin Self-Escalation**: Authenticated attacker writes `{ active: true }` to `/admins/<their_uid>`. -> `PERMISSION_DENIED` (`allow write: if false`).
7. **Review Identity Spoofing**: Authenticated user `uid_A` creates a review with `userId: 'uid_B'`. -> `PERMISSION_DENIED`.
8. **Review on Draft/Non-existent App**: Authenticated user creates a review under `/apps/non-existent/reviews/rev1`. -> `PERMISSION_DENIED` (Master Gate `get()` check).
9. **Rating Out-of-Range Poisoning**: Authenticated user submits a review with `rating: 99` or `rating: "five"`. -> `PERMISSION_DENIED`.
10. **Timestamp Backdating**: Admin or user submits `createdAt` from client clock instead of `serverTimestamp()` (`request.time`). -> `PERMISSION_DENIED`.
11. **Array Exhaustion**: Admin submits `supportedDevices` with 50 elements or non-string element `[123]`. -> `PERMISSION_DENIED`.
12. **Site Settings Hijack**: Non-owner authenticated user tries to modify `/site_settings/storefront` announcement. -> `PERMISSION_DENIED`.
