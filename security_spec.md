# StyleSpin Security Spec (Stage 1)

## 1. Data Invariants
1. A user profile (`users/{userId}`) contains private PII (`email`, `displayName`) and is readable, creatable, updatable, and deletable **only** by the matching authenticated owner (`request.auth.uid == userId`), with `email_verified == true` for all writes.
2. No user can list `/users` to scrape emails or profiles.
3. A garment (`users/{userId}/garments/{garmentId}`) cannot exist without an existing parent profile document (`users/{userId}`).
4. Every garment must belong strictly to `ownerId == request.auth.uid` (and `request.auth.uid == userId`), have `safetyStatus == 'approved'`, use a valid category enum, keep all string/array sizes strictly bounded, and keep `createdAt` equal to `request.time` on creation and immutable on update.
5. Outfit records (`users/{userId}/outfits/{outfitId}`) are strictly owner-isolated under the same parent-existence gate and strict key allowlists.
6. Seasonal trends (`trends/{trendId}`) are read-only for authenticated users; client writes are completely denied.
7. All unmatched paths are denied by default (`match /{document=**} { allow read, write: if false; }`).

## 2. Dirty Dozen Payloads (Must All Be Denied)
1. **Unauthenticated garment read**: GET `/users/alice/garments/g1` with `auth == null`.
2. **Cross-user PII read**: GET `/users/alice` authenticated as `bob`.
3. **User directory scraping**: LIST `/users` authenticated as `bob`.
4. **Cross-user garment write**: CREATE `/users/alice/garments/g1` authenticated as `bob`.
5. **Owner spoofing**: CREATE `/users/bob/garments/g1` with `ownerId: "alice"` authenticated as `bob`.
6. **Shadow field injection**: CREATE `/users/bob/garments/g1` with extra key `isAdmin: true`.
7. **Unverified email write**: CREATE `/users/bob` with `auth.token.email_verified == false`.
8. **Invalid ID poisoning**: CREATE `/users/bob/garments/invalid$id!` (fails regex).
9. **Oversized image/string DoS**: CREATE `/users/bob/garments/g1` with `title` length 500 or `imageUrl` length 350000.
10. **Safety bypass**: CREATE `/users/bob/garments/g1` with `safetyStatus: "flagged"`.
11. **Timestamp spoofing / immutability breach**: UPDATE `/users/bob/garments/g1` modifying `createdAt` or setting `updatedAt` to a past timestamp.
12. **Client trend tampering**: WRITE `/trends/spring-2026` authenticated as `bob`.
