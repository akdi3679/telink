# HANDOFF — Next Session

> **Read this before doing anything.** It supersedes `handoff.md` (which documents the previous session).

---

## 1. What Telink is

Mobile-first professional network + local utilities. **Tunisia first**, then MA / DZ / FR / Gulf.

**Product:** 3 tabs (Home / Phone / Profile). Progressive onboarding inside Profile. Jobs = post + discover only. SMS = OTP only. Contacts = hybrid hash match. Arabic + French + English.

**Not in product:** third-party auth, external AI, paid services beyond Hetzner + Apple/Play dev accounts + Vonage SMS.

## 2. Stack (locked)

| Layer | Tech |
|---|---|
| Mobile | Flutter 3.35+, Riverpod, go_router, Dio, flutter_secure_storage, flutter_svg |
| Backend | NestJS 10, TS strict, Prisma 5.22, PostgreSQL 16 (Supabase), Redis (Upstash) |
| Auth | Custom JWT + OIDC (self-hosted) + DPoP + Passkeys (WebAuthn) + Step-up |
| Crypto | Argon2id, AES-256-GCM (medical + OIDC keys), HMAC-SHA256 (audit) |
| Avatars | DiceBear `notionists` (v9, in-process) |
| Job catalog | ESCO English occupations (3,043 rows, self-hosted in Postgres) |
| CI | GitHub Actions → release APK → Appetize.io |

## 3. Test counts (current)

| | Count |
|---|---|
| Backend unit | 66 |
| Backend e2e | 129 |
| Mobile widget | 1 |

All green as of the last run.

## 4. What was shipped this session (2026-10-11 → 2026-10-18)

### Phase 3 — Profile completion backend (COMPLETE)

- **P3-S1** — 13 new tables + 5 new Profile columns; `MedicalCryptoService` (AES-256-GCM); `GET /profile/me`; `GET /profile/completion` (12 sections)
- **P3-S2** — 8 list-entity CRUDs (32 routes)
- **P3-S2-fix** — Update DTOs all-optional; completion service single-query; connection pool 1→10
- **P3-S3** — Medical (encrypted + step-up), earnings, 3 preference groups, photo/banner preset fields
- **P3-S4** — Privacy enforcement on `GET /users/:id`; `docs/features/profile.md` created

### Phase 3 — Job titles + avatars (COMPLETE)

- **P3-S5** — `JobTitle` model; 3,043 ESCO occupations loaded; `GET /profile/job-titles` (with `@AllowSignupScope`); `GET /avatar/:style/:seed.svg` self-hosted DiceBear

### Phase 3 — Mobile profile (MOSTLY COMPLETE)

- **M-S1** — Data layer: 15 models, `ProfileItemsRepository`, providers
- **M-S3-A** — Avatar widget (DiceBear + job badge) + inline `JobTitleField` (signup + edit)
- **M-S3-B** — 8 list-entity editors as full pages
- **M-S3-R** — Facebook-style single-page redesign: banner + overlapping avatar + `#nickname` inline + 3-dot menu; nested 4-tab navbar (Posts | Analytics | Personal | Notes); floating buttons (Settings + Tools); horizontal completion bar; personal info view + editor; medical step-up editor; 2FA navigation

### Fixed along the way

- Connection pool: 27-minute e2e → 3-5 minutes
- DPoP tampered-signature test (attacker-key signing)
- Jest ESM flag + DiceBear mocks
- `snake_case` `alt_labels` migration
- Duplicate `jobTitle` in UpdateProfileDto
- Profile class missing `sexe`, `address`, `dateOfBirth` in Dart model

## 5. What remains — order of execution

| # | Task | Est. slices | Notes |
|---|---|---|---|
| **1** | **Task D — Signup hardening** | 2–3 | Brute-force verify, account enumeration, disposable email blocklist, anti-automation PoW, stronger passwords, IP/phone consistency |
| **2** | Settings editors | 1 | Call/SMS, privacy, notifications — page exists, currently "coming soon" placeholders |
| **3** | Earnings editor | 0.5 | Simple form, endpoint exists |
| **4** | Medical per-field visibility UI | 1 | `Profile.medicalVisibility` JSON column exists; UI to control it ships here |
| **5** | Task 3 — Mobile DPoP real | 1 | ECDSA P-256 in Android Keystore; Dio interceptor; enable `DPOP_ENFORCED=true` |
| **6** | Task 4 — Mobile passkeys native | 1–2 | `passkeys` package, Credential Manager |
| **7** | Task 5 — Hardware attestation | 1 | Play Integrity, server-only; blocked on $25 + real device |
| **8** | **OIDC migration** | 3–5 | **Last priority per user decision.** Move token issuance from `/auth/login` to `/oidc/token`. |
| **9** | Phase 4 — Feed | 3 | Posts, comments, reactions, follow |

## 6. Future optimization — Routing & code-splitting

**Do NOT touch routing while any of the above tasks is in progress.** Wait until Phase 15 or 16.

Current routing: single `go_router` with ~20 eagerly-imported routes. Works at current scale.

Planned optimizations:

1. Convert heavy features (Feed, Map, Jobs) to **deferred routes** (`deferred as feed` + `loadLibrary()` on first navigation).
2. Add `StatefulShellBranch.preload: true` for Profile + Home so first tab tap doesn't show a loader.
3. Move feature providers to route-level scopes (not app-wide) so unused features don't initialize.
4. Add `go_router_builder` if route params grow.

Performance baseline to beat: cold bootstrap ~15–30 s against Supabase pooler; Flutter web debug build slow but release build fine.

## 7. Critical constraints (never violate)

1. **No paid services** except Hetzner (~€15/mo), Apple ($99/yr), Google Play ($25 once), Vonage SMS (~€0.005/OTP)
2. **No third-party auth** — all self-hosted
3. **No external AI** — local models or on-device when needed
4. **3 tabs only** — Home, Phone, Profile
5. **Onboarding progressive** — never blocks app access
6. **Tunisia first** (+216)
7. **Arabic primary with RTL** + French + English
8. **Modular monolith** — Strangler-ready
9. **OWASP MASVS L2** minimum
10. **Jobs = post + discover only**
11. **SMS = OTP only**
12. **Contacts = hybrid hash match**
13. **Maps = MapLibre + OpenFreeMap**
14. **Every feature has tests before "done"**
15. **Update `docs/features/<name>.md` after every change**
16. **Commit format: `[P{N}-S{step}]` or `[P3-M-S{step}]` for mobile or `[P3-D-{step}]` for hardening**

## 8. Environment setup

### Backend

```bash
cd telink_api
pnpm install
pnpm prisma:generate
pnpm start:dev
Key .env vars:

DATABASE_URL — Supabase session pooler with ?pgbouncer=true&connection_limit=10&connect_timeout=30&pool_timeout=30

REDIS_URL — Upstash

MEDICAL_MASTER_KEY — 32-byte base64

SIGNING_KEY_MASTER — 32-byte base64

DPOP_ENFORCED=false (mobile stub still)

STEPUP_ENFORCED=true (in production)

JWT_EXPIRES_IN=15m

WEBAUTHN_RP_ID=localhost, WEBAUTHN_ORIGIN=http://localhost:8080

Mobile (web)

cd telink_app
flutter run -d web-server --web-port=8080 \
  --dart-define=API_URL=http://localhost:3000
  Mobile (Android phone)
  adb reverse tcp:3000 tcp:3000
flutter run -d <device-id> \
  --dart-define=API_URL=http://localhost:3000


  9. Known issues / gotchas
Issue	Fix
Supabase pool timeout on first query	pooler connection_limit=10, connect_timeout=30
pnpm test takes 5-30 min	Windows Defender scanning node_modules; add admin-scope exclusion Add-MpPreference -ExclusionPath "$env:USERPROFILE\Desktop\telinke"
DiceBear v10 vs v9	Pinned v9. v10 removed escape helper that v9 style packages depend on. Shim in avatar.controller.ts supports both.
notionists-neutral is face-only	Use notionists (bust with hair/body)
Jest ESM error on DiceBear	.buffer(true).parse(parseSvgAsText) for SVG e2e tests; DiceBear mocks in test/__mocks__/
dist/apps/api/main missing	Deferred to Phase 16; pnpm start:dev works
worker process failed to exit gracefully	Pre-existing Jest teardown quirk; harmless
10. Doc locations
docs/features/auth.md — full auth documentation (add §12 in this session)

docs/features/profile.md — full profile documentation (rewritten this session)

docs/features/_template.md — template for new feature docs

docs/README.md — docs index (add profile row if not already there)

MEMORY_BIOMETRICS.md — future biometric features reference

11. How to work with this user
Real, working code — not mocks, not placeholders

Tests required — flutter analyze + pnpm test + pnpm test:e2e before "done"

Honest answers — push back on overselling, state tradeoffs

Update docs after every change

Test on real Android phone before claiming success

No third-party services — self-host everything possible

Push back on missing scope — they notice skipped items

Ask before coding — confirm decisions in one message, then execute

12. Recommended first action for next session
Ask the user: "Start Task D (signup hardening) or jump to Settings editors?"

My recommendation: Task D. It closes a real security gap (account enumeration, weak password rules, no anti-automation) and matches the "bank-level across the board" goal. Once Task D ships, everything auth-related is at the same tier.


