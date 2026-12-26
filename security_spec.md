# InEnglish Security Specification (Phase 1)

## 1. Data Invariants
1. **Strict PII Isolation**: Email addresses live exclusively in `/userAccounts/{userId}`. `/publicProfiles/{userId}` must never contain `email`, phone numbers, or private account fields.
2. **Owner-Only Access**: In Phase 1, both `/publicProfiles/{userId}` and `/userAccounts/{userId}` are readable and writable only by the authenticated, email-verified user whose `request.auth.uid == userId`.
3. **No Blanket List Queries**: Neither collection allows `list` queries in Phase 1 (eliminates scraping/enumeration).
4. **Strict Key Allowlists**: Both `create` and `update` reject undeclared shadow fields using `keys().hasAll(...)`, `keys().hasOnly(...)`, and `diff().affectedKeys().hasOnly(...)`.
5. **Immutable Ownership & Timestamps**: `userId` and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Bounded Strings & Arrays**: Every string validates `.size()` bounds; `interests` is bounded to `<= 10` items with first-element string validation when non-empty.
7. **Atomic Pair Initialization**: Creating a profile requires the sibling `/userAccounts/{userId}` document to exist after the batch (`existsAfter`), and vice versa, guaranteeing synchronized onboarding records.
8. **Zero Self-Assigned Privileges**: No client-writable `role`, `isAdmin`, or `isVerified` fields exist.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Profile Hijack**: `userB` writes to `/publicProfiles/userA` -> `PERMISSION_DENIED`.
2. **PII Leak Attempt**: `userB` reads `/userAccounts/userA` -> `PERMISSION_DENIED`.
3. **Collection Scraping**: `userA` runs `list` on `/userAccounts` or `/publicProfiles` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: `userA` creates `/publicProfiles/userA` with extra field `isVerified: true` -> `PERMISSION_DENIED`.
5. **Email Spoofing / Unverified Auth**: Unverified user (`email_verified: false`) writes `/userAccounts/userA` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Write to `/publicProfiles/` with a 500-char or symbol-laden ID -> `PERMISSION_DENIED`.
7. **Value Poisoning (Bio Overflow)**: Update `bio` with a 5,000-character string -> `PERMISSION_DENIED`.
8. **Invalid Enum Injection**: Set `englishLevel: "Z9"` or `interfaceLanguage: "xx"` -> `PERMISSION_DENIED`.
9. **Unbounded Array Attack**: Set `interests` with 25 entries -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Update `userId` or `createdAt` on an existing document -> `PERMISSION_DENIED`.
11. **Client-Spoofed Timestamp**: Create or update with client-supplied `updatedAt` != `request.time` -> `PERMISSION_DENIED`.
12. **Client-Inflated Progress Counter**: Update `readingArticlesRead: 999` on `/userAccounts/userA` -> `PERMISSION_DENIED`.
