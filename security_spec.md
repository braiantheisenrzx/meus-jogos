# Security Specification — Masmorra de Ondas (Phase 0 TDD)

## 1. Data Invariants

1. **Owner-Only Player Profiles (`/players/{userId}`)**:
   - Only the verified authenticated user whose `request.auth.uid == userId` may read, create, or update their own `/players/{userId}` document.
   - Zero PII (`email`, `phone`, `address`) is stored in `/players/{userId}`.
   - `userId` and `createdAt` are strictly immutable after creation.
   - Every string, number, map, and list field is strictly bounded (`maxLength`, numeric range, list size `<= 20`, `<= 60`, or `<= 120` for `discoveredDexIds`).
   - `pokemonUpgrades` (when present) must be a map whose keys are strictly restricted to the 12 valid `StarterId` identifiers (`pikachu`, `charmander`, `bulbasaur`, `squirtle`, `eevee`, `riolu`, `ralts`, `gengar`, `glaceon`, `umbreon`, `scyther`, `dratini`), and every present entry must pass `isValidGuildUpgrades` (exact 5 integer stats bounded by max level).
   - `pokemonScores` (when present) must be a map whose keys are strictly restricted to the 12 valid `StarterId` identifiers, with every present value a non-negative number bounded at `1,000,000,000`.
   - `unlockedSkins` (when present) must be a list of strings strictly bounded to `0..60` items.
   - `selectedSkins` (when present) must be a map whose keys are strictly restricted to the 12 valid `StarterId` identifiers, with every present value matching `isValidSkinId` (`string`, length `1..32`, regex `^[a-z0-9_]+$`).
   - `discoveredDexIds` must be a list of strings strictly bounded to `0..120` items to accommodate multi-generation Bestiary species while preventing Denial-of-Wallet list flooding.
   - `createdAt` and `updatedAt` must strictly equal `request.time`.
2. **Immutable Public Rankings (`/rankings/{entryId}` and `/arena_rankings/{entryId}`)**:
   - Entries for classic Dungeon runs are stored in `/rankings/{entryId}` and Arena da Clareira runs are stored separately in `/arena_rankings/{entryId}`.
   - Both collections share identical hardened validation: entries may only be created by a verified authenticated user with `incoming().userId == request.auth.uid`, valid `entryId`, `isPublic == true`, `createdAt == request.time`, valid `pokemonType` allowlist, 4-digit `starterDexId`, and valid `weekKey` pattern `^[0-9]{4}-W[0-9]{2}$`.
   - Entries are strictly immutable after creation (`update: if false`, `delete: if false`).
   - Public `get` and `list` explicitly validate `existing().isPublic == true` (never blanket `allow list: if true;`).

## 2. The "Dirty Dozen" + Training & Skins Attack Payloads (All Must Yield `PERMISSION_DENIED`)

1. **Identity Spoofing on Player Create**: User A tries to create `/players/userB` with `userId: "userB"`.
2. **Shadow Field Injection on Player Create**: User A adds ghost field `isAdmin: true` to `/players/userA`.
3. **Cross-User Profile Read**: User A attempts `get` on `/players/userB`.
4. **Blanket Profile Listing**: User A attempts `list` on `/players`.
5. **Immutable `createdAt` Tampering**: User A attempts to update `createdAt` on `/players/userA`.
6. **Client Timestamp Forgery**: User A creates a ranking with a backdated `createdAt` instead of `serverTimestamp()`.
7. **Unverified Email Write**: An unverified user (`email_verified: false`) attempts to write to `/rankings/{id}`.
8. **Ranking Author Spoofing**: User A creates `/rankings/r1` with `userId: "userB"`.
9. **Ranking Tampering After Creation**: User A attempts `update` on their own `/rankings/r1` to boost `score` to `9999999`.
10. **Invalid Pokemon Type Poisoning**: User A submits `pokemonType: "godmode"` to `/rankings/r2`.
11. **Denial-of-Wallet Oversized String/Array**: User A submits `displayName` with 500 chars or `unlockedStarters` with 25 items.
12. **ID Poisoning**: User A attempts to create `/rankings/bad$$id..with/junk` violating `^[a-zA-Z0-9_\-]+$`.
13. **Shadow Starter Key Injection in `pokemonUpgrades`**: User A updates `/players/userA` with `pokemonUpgrades: { mewtwo: { vitality: 5, power: 5, agility: 5, magnet: 4, fortune: 4 } }`.
14. **Per-Pokémon Training Value Poisoning**: User A updates `/players/userA` with `pokemonUpgrades: { pikachu: { vitality: 99, power: 5, agility: 5, magnet: 4, fortune: 4 } }`.
15. **Invalid Starter Key / Negative Score Poisoning in `pokemonScores`**: User A updates `/players/userA` with `pokemonScores: { mewtwo: 99999, pikachu: -500 }`.
16. **Denial-of-Wallet Oversized `unlockedSkins` Array**: User A updates `/players/userA` with `unlockedSkins` containing 65 entries (exceeding max 60).
17. **Invalid Skin ID Pattern / Shadow Key in `selectedSkins`**: User A updates `/players/userA` with `selectedSkins: { pikachu: "../evil$$skin", mewtwo: "mega_gengar" }`.
18. **Denial-of-Wallet Oversized `discoveredDexIds` Array**: User A updates `/players/userA` with `discoveredDexIds` containing 125 entries (exceeding max 120).
