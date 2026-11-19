# Profile

> The user's professional fiche — everything the app knows about them.
> Progressive completion, never blocking. Single-page mobile layout.

**Owner:** `telink_api/libs/modules/users` (backend) + `telink_app/lib/features/profile/` (mobile)
**Depends on:** Auth (JWT, signup token for job-titles during signup, StepUp for medical)
**Depended on by:** Feed, Jobs, Map, Messaging, Search (all read public profile fields)

---

## 1. Overview

The Profile is the user's fiche. Two faces:

- **Owner view** — everything, always. Reached via `GET /profile/me` and editable via `PATCH /users/me`, `PUT /profile/medical`, and the per-entity CRUDs.
- **Public view** — filtered through the target user's `UserPrivacyPrefs`. Reached via `GET /users/:id`.

Completion is progressive. No gate. A user with no skills and no photo uses the whole app; the completion widget shows what they could add next.

**In scope for v1:**

- Basic profile (name, headline, bio, work, city, country, languages, categories, sexe, date of birth, address, time of week)
- 8 repeating lists: skills, education, experience, hobbies, interests, travels, formations, associated names
- Medical information (AES-256-GCM encrypted at rest, step-up gated, per-field visibility planned)
- Earnings (hourly rate + currency)
- 3 preference groups: call/SMS, privacy, notifications
- Completion percentage + per-section status
- Avatar: DiceBear `notionists` illustration rendered server-side + job-icon badge + blue gradient base (no photo upload)
- Job title picker: inline dropdown searching 3,043 ESCO occupations
- Sexe: private field, never returned by `GET /users/:id`
- Associated names: nicknames / maiden names / transliterations, shown as `#name` next to display name

**Not in scope (deferred):**

- Photo uploads. Avatars are server-rendered DiceBear illustrations. No file upload, no moderation surface.
- Endorsements on skills (`endorsedCount` exists; endpoint ships later).
- Real connection/supporter counts (placeholders shown, real feature later).
- Per-field medical visibility UI — **shipped**. Owner taps globe/lock icons next to blood, allergies, weight, height, and 3 emergency-contact fields to toggle public/private. Problem / treatment / note stay always-private. Blood defaults to public; everything else private.
- Settings editors (Call/SMS, privacy, notifications) — page exists, tap shows "coming soon".
- Earnings editor — same.
- TOTP 2FA setup (Passkeys + security questions work; TOTP shows "coming soon").
- Posts / Analytics / Notes profile tabs — placeholders.

## 2. Architecture
Mobile client (telink_app)
|
| Profile tab — single page (no top-level tabs)
| ├─ Header (banner, avatar + job badge, name + #nickname, meta, 3-dot menu)
| ├─ HorizontalCompletionBar
| ├─ Nested 4-tab navbar: Posts | Analytics | Personal | Notes
| │ └─ Personal tab shows all sections: Experience, Education,
| │ Skills, Formations, Hobbies, Interests, Travels
| └─ Floating buttons top-right: Settings (full page), Tools (bottom sheet)
|
| Personal info — view page (read-only), editor via AppBar edit icon
| ├─ Contact: email, phone, city, country, address
| ├─ Personal: sexe, date of birth, associated names
| ├─ Medical: unlocked via step-up → editable
| └─ Associated names: inline editor (add/delete saves immediately)
|
| List entity editors (8): skills, education, experience, hobbies,
| interests, travels, formations, associated names
| — all full-page, one per entity
|
v
NestJS backend (telink_api/libs/modules/users)
|
+-- UsersController (GET /users/me, PATCH /users/me, GET /users/:id)
+-- ProfileController (GET /profile/me, GET /profile/completion)
+-- ProfileItemsController (8 list entity CRUDs)
+-- ProfileSingleController (medical, earnings, 3 preference groups)
+-- JobTitlesController (GET /profile/job-titles — @AllowSignupScope)
+-- AvatarController (GET /avatar/:style/:seed.svg — public, no auth)
|
+-- UsersService (base profile CRUD + privacy filtering on :id)
+-- ProfileService (full fiche + completion passthrough)
+-- ProfileItemsService (8 entity groups, one ownership helper)
+-- ProfileSingleService (5 one-per-user rows)
+-- ProfileCompletionService (single query, computed in memory)
+-- JobTitlesService (ESCO substring search)
+-- MedicalCryptoService (AES-256-GCM, MEDICAL_MASTER_KEY)
+-- StepUpGuard (from @telink/modules/auth)
+-- DiceBear v9 (createAvatar + notionists, in-process)
|
v
Postgres (public schema) + Redis (step-up elevation) + ESCO catalog (job_titles table)

**Conventions:**

- One controller method per HTTP verb.
- All list entities use the same pattern: `create/update/delete` throws `ForbiddenException` if the row's `userId` differs from the JWT's `sub`.
- Medical: `UpdateMedicalDto` fields are plaintext. `ProfileSingleService` encrypts each into the matching `*_enc` DB column. `GET` decrypts back.
- Absent one-per-user row → response returns **defaults** (never `null`).
- `GET /users/:id` strips `sexe` and the raw `medicalVisibility` JSON for non-owners. Public medical **values** are exposed under `profile.medical` (see §6).
- `GET /avatar/*` is public (no auth) — it's a rendered illustration derived from a userId, not a data leak (no PII in the seed beyond an opaque uuid).

## 3. Data model

### Extended `Profile`

```prisma
model Profile {
  userId        String   @id @map("user_id") @db.Uuid
  firstName     String   @map("first_name")
  lastName      String   @map("last_name")
  username      String?  @unique  // 3-30 chars, lowercase letters/digits/underscore
  usernameChangedAt DateTime?  @map("username_changed_at")  // 60-day cooldown between changes
  role          String
  jobTitle      String   @map("job_title")
  headline      String?
  bio           String?
  workTitle     String?  @map("work_title")
  workCompany   String?  @map("work_company")
  city          String?
  country       String?
  photoUrl      String?  @map("photo_url")
  bannerUrl     String?  @map("banner_url")
  languages     String[] @default([])
  categories    String[] @default([])

  // P3 additions
  timeOfWeek        Int?      @map("time_of_week")
  dateOfBirth       DateTime? @map("date_of_birth") @db.Date
  address           String?
  lat               Decimal?  @db.Decimal(9, 6)
  lng               Decimal?  @db.Decimal(9, 6)
  photoPreset       String?   @map("photo_preset")
  bannerPreset      String?   @map("banner_preset")
  sexe              String?   // male | female | other | prefer_not_to_say
  medicalVisibility Json      @default("{}") @map("medical_visibility")

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("profiles")
}
sexe — private, never exposed via GET /users/:id. Used for future features (feed dedup, map filters), not display.
medicalVisibility — per-field map (public | private). 8 keys: blood, organDonor, allergies, emergencyName, emergencyPhone, emergencyRelation, weight, height. Defaults applied at read time: blood=public, rest=private. Written via PUT /profile/medical (visibility sub-object). Field itself is never exposed publicly; only the values the owner marks public surface under profile.medical in GET /users/:id. 


One-per-user (PK = userId)
UserMedical — every string field stored encrypted (problemEnc, noteEnc, allergiesEnc, treatmentEnc, bloodEnc, weightEnc, heightEnc, emergencyNameEnc, emergencyPhoneEnc, emergencyRelationEnc). organDonor boolean is plaintext.

UserEarnings — hourlyRate Decimal(10,2)?, currency Char(3) default "TND".

UserCallSmsPrefs — callSound, smsSound, instantMessage boolean default true, customRingtone, customSmsTone.

UserPrivacyPrefs — showPhone, showEmail, showLocation, showOnlineStatus, showVisitorCount (all boolean default true); allowMessagesFrom, allowFollowsFrom (string default "everyone", constrained to everyone | connections | nobody).

UserNotificationPrefs — pushEnabled, emailEnabled, inAppEnabled, newFollower, newMessage, newComment, jobAlerts, newsDigest (all boolean default true).

Many-per-user (id UUID PK, userId FK cascade, index on userId)
Table Fields
user_skills name, level?, endorsedCount default 0
user_education  school, degree?, fieldOfStudy?, startDate?, endDate?, description?
user_experience jobTitle, companyName, location?, country?, startDate?, endDate?, currentlyWorking default false, description?
user_hobbies  name
user_interests  name
user_travels  country, year
user_formations name, type?, year?, issuer?
user_associated_names label, value
Job title catalog
JobTitle — 3,043 ESCO English occupations.



id          String   @id @default(uuid())
source      String   default "esco"
code        String?  (ISCO-08 code)
preferred   String
altLabels   String[] @map("alt_labels")
description String?
iscoGroup   String?  @map("isco_group")
searchText  String   @map("search_text")  // lowercase preferred + alt, for LIKE
createdAt   DateTime @default(now())

@@index([preferred])
@@map("job_titles")

Loaded once from telink_api/data/esco_occupations_en.csv via pnpm ts-node scripts/load-esco.ts.


### User services (P3-M-S5b)

model UserService {
  id          String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String   @map("user_id") @db.Uuid
  title       String
  description String?
  location    String?
  timeFrom    String?  @map("time_from")
  timeTo      String?  @map("time_to")
  limitations String[] @default([])     // points that are NOT included
  isFree      Boolean  @default(false) @map("is_free")
  price       Decimal? @db.Decimal(10, 2)
  currency    String?  @db.Char(3)
  serviceType String   @default("other") @map("service_type") // volunteer | paid | other
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("user_services")
}
4. API
All routes require Authorization: Bearer <accessToken> except /avatar/* (public) and /profile/job-titles (accepts signup-scoped JWT via @AllowSignupScope).

Profile read
GET /profile/me — full fiche in one round-trip. Returns { user, profile, hasMedical, earnings, callSmsPrefs, privacyPrefs, notificationPrefs, skills, education, experiences, hobbies, interests, travels, formations, associatedNames }. hasMedical is a boolean; actual values are never returned here.

GET /profile/completion — completion dashboard. Returns { percent, sections: [{ key, label, filled, total, missing }] }. 12 sections, each 0..1.

Base profile edit
PATCH /users/me — accepts firstName, lastName, username, headline, bio, jobTitle, workTitle, workCompany, city, country, photoUrl, bannerUrl, photoPreset, bannerPreset, languages, categories, timeOfWeek, dateOfBirth, address, lat, lng, sexe. All optional (PATCH semantics). username: null unsets; empty string rejected; 409 on collision (case-sensitive: lowercase only); reserved names (admin, support, telink, api, help, root, system) rejected. Cooldown: first change is immediate, subsequent changes at most once per 60 days (409 CONFLICT with date if too soon; no-op changes skip cooldown). Auto-generated at signup from firstName_lastName slug (numeric suffix on collision; reserved-name or non-ASCII → user_<random6>). usernameChangedAt is set on each actual change and stripped from stranger GET /users/:id.

List entities (8 × 4 routes = 32)
For <entity> in {skills, education, experience, hobbies, interests, travels, formations, associated-names}:

GET /profile/<entity> → array

POST /profile/<entity> → 201


DELETE /profile/<entity>/:id → 204

404 if row missing. 403 if row belongs to another user.

One-per-user
GET/PUT /profile/medical — @UseGuards(StepUpGuard) @RequireStepUp(). GET returns decrypted plaintext plus a visibility object (8 keys, defaults applied: blood=public, rest=private). PUT body plaintext; server encrypts each field. PUT accepts an optional visibility sub-object (public | private per field); the server merges it into Profile.medicalVisibility.

GET/PUT /profile/earnings — hourlyRate (number), currency (uppercased).

GET/PUT /profile/preferences/call-sms — 5 fields.

GET/PUT /profile/preferences/privacy — 5 booleans + 2 enum strings.

GET/PUT /profile/preferences/notifications — 8 booleans.

Public view
GET /users/username/:name/available — { available: true | false }. Returns false for taken names, invalid format, and reserved words. Auth required. Used by mobile for live availability check.

GET /profile/roles — returns `{ catalog, current, locked }`. Catalog = 9 active roles (6 personal: student, employee, freelancer, entrepreneur, investor, personal_use; 3 entity: organization, company, government) from `role_catalog` table. `locked` = true when user holds any entity role.

PATCH /profile/roles — body `{ roles: string[] }`. Personal roles change freely. Once any entity role is held the account is locked forever (409). Empty array → 400. Invalid key → 400.

Mobile: Account type page (Settings → Account type) uses `GET /profile/roles` + `PATCH /profile/roles`. Shows 9-role catalog with category tags (Personal / Entity). Entity role selection triggers a lock banner; all checkboxes disabled afterward. Sexe reduced to Not set / Male / Female (Other & prefer_not_to_say removed). Availability added as a text field in the editor; renders as a small green-dot pill under the headline on the profile header.

GET /users/:id — privacy-aware.

Owner or admin → full record.

Others → filtered through UserPrivacyPrefs:

showPhone=false → phone omitted

showEmail=false → email omitted

showLocation=false → city, country, address, lat, lng set to null

sexe and medicalVisibility are always stripped (never public). Public medical values (per owner's medicalVisibility) surface under profile.medical.

Absent prefs row → permissive defaults

Job titles
GET /profile/job-titles?q=taxi&limit=20 — search the ESCO catalog.

Guarded by JwtAuthGuard + @AllowSignupScope() — accepts both scope=access (normal session) and scope=signup (during signup before the user has an access token).

Returns [{ id, code, preferred, altLabels, iscoGroup }].

Empty result for query < 2 chars or no matches.

Avatar
GET /avatar/:style/:seed.svg — public, no auth. Renders a DiceBear illustration.

:style — notionists (default) or notionists-neutral (fallback; renders face-only so we don't use it).

:seed — typically the userId.

Returns image/svg+xml with Cache-Control: public, max-age=31536000, immutable.

Runs in-process via @dicebear/core v9 + @dicebear/collection v9 (createAvatar shim for v10 Avatar class compatibility).
Services (P3-M-S5b)
For services a user offers (plumbing, guitar lessons, etc.):

GET /profile/services → array of UserService

POST /profile/services → 201 created

PATCH /profile/services/:id → 200 updated

DELETE /profile/services/:id → 204

Body fields (create): title (required), serviceType (required, one of volunteer|paid|other), description?, location?, timeFrom?, timeTo?, limitations?: string[], isFree?: boolean, price?: number, currency?: 3-letter ISO.

GET /profile/me includes services: UserService[]. Services are shown on the profile header as a collapsible card list (Services (N) toggle) and on the Personal tab as a horizontal card row with + Add.

5. Completion algorithm
ProfileCompletionService.compute runs one user.findUnique with include for every relation, then counts in memory. 13 sections, equally weighted. Percent = round(sum(sectionRatio) / 13 × 100).

Section Filled when
base  14 fields: firstName, lastName, role, jobTitle, headline, bio, workTitle, workCompany, city, country, photoUrl, bannerUrl, timeOfWeek, dateOfBirth — proportional
medical At least 3 of 6 core fields set: blood, weight, height, emergencyName, emergencyPhone, emergencyRelation
earnings  hourlyRate non-null
skills, education, experience, hobbies, interests, travels, formations, associated-names, services  Row count ≥ 1 for each
preferences Any one of the 3 preference rows exists
missing array on each section lists concrete suggestions for the client.

6. Security
Medical encryption
AES-256-GCM, IV (12 bytes) random per encryption.

Key: MEDICAL_MASTER_KEY (base64 of 32 bytes), read at boot, held in memory.

Format: base64( iv || ciphertext || tag ).

Separate from SIGNING_KEY_MASTER (OIDC keys) — compromise of one does not expose the other.

Lost master key = medical data unreadable. Back up offline.

Step-up gate
GET /profile/medical and PUT /profile/medical require an elevated session (biometric + 2-of-3 security questions, 15-minute TTL).

When STEPUP_ENFORCED=false (default in dev), the guard is a no-op. Production enables enforcement.

See docs/features/auth.md §9.11.

Ownership
Every list mutation loads the row, then throws ForbiddenException if row.userId !== user.sub. 404 takes priority when the row does not exist.

Privacy on GET /users/:id
Owner + admin bypass all filters.

Non-owner → UserPrivacyPrefs filter.

sexe and medicalVisibility are always stripped for non-owners. Public medical values are surfaced under profile.medical based on Profile.medicalVisibility.

Enforcement is server-side. Client UI hiding is cosmetic; server is source of truth.

Job titles endpoint
Private (requires JWT).

@AllowSignupScope() permits scope='signup' tokens (short-lived, 10-min, no session, not revocable) so signup can search the catalog before the user has a session.

Signup tokens bypass DPoP check (they have no session to bind a key to).

Avatar endpoint
Public. No PII in response beyond rendered SVG.

Deterministic per seed.

Cached 1 year (immutable).

Rate limits
Global @nestjs/throttler: 10/s, 60/min per IP. No per-route overrides on profile endpoints.

7. Configuration
Env var Purpose Default
MEDICAL_MASTER_KEY  AES-256-GCM master for medical fields (required)
STEPUP_ENFORCED Require step-up for high-risk routes  false (dev) / true (prod)
DPOP_ENFORCED Require DPoP proof on non-exempt routes false
DiceBear and ESCO run in-process. No external service calls at request time.

8. Testing
pnpm test — 66 unit tests across 8 suites: profile.service.spec.ts, profile-completion.service.spec.ts, profile-items.service.spec.ts, profile-single.service.spec.ts, users.service.spec.ts, medical-crypto.service.spec.ts, crypto.service.spec.ts, auth.service.spec.ts.

pnpm test:e2e — 129 e2e tests across 16 suites. Profile-related suites:

test/profile.e2e-spec.ts — GET /profile/me + GET /profile/completion

test/profile-items.e2e-spec.ts — 8 entity groups + cross-user ownership

test/profile-single.e2e-spec.ts — medical (with step-up enforced + relaxed), earnings, 3 preference groups

test/users-privacy.e2e-spec.ts — GET /users/:id privacy filtering

test/job-titles.e2e-spec.ts — job search + avatar (with Jest ESM mock for DiceBear)

test/users.e2e-spec.ts — original users routes still pass

E2E cleanup deletes every new row per suite. test/setup-env.ts sets MEDICAL_MASTER_KEY (32 zero bytes, base64) and disables DPoP/StepUp enforcement by default.

9. How to modify
Add a field to a list entity — schema + migration + DTO + e2e CASES array.

Add a new one-per-user entity — schema + migration + DTO + ProfileSingleService methods + controller routes + barrel export + tests + doc update.

Add a field to the completion algorithm — edit ProfileCompletionService.baseSection (or matching helper); add to include if it needs a new relation; update spec (empty + full cases); update §5 of this doc.

Change the photo preset format — edit PRESET_REGEX in dto/update-profile.dto.ts; ship matching client parser.

Enforce privacy somewhere new — load the target's UserPrivacyPrefs, apply the same three checks, owner + admin bypass.

Change avatar style — change dicebearCollection.notionists reference in avatar.controller.ts to another DiceBear style package. Note: notionists-neutral is face-only (no body/hair); notionists is the bust variant.

10. Changelog
- **2026-10-30** — P3-M-S5g: Username auto-gen + 60-day cooldown. `signupComplete` generates a username from `firstName_lastName` slug (lowercase, diacritics stripped, non-alphanum → `_`, truncated to 30). Collisions get `_1`..`_999` suffix, reserved-name or non-ASCII → `user_<random6>`. New column `Profile.usernameChangedAt DateTime?` — set on each real change, `null` after auto-gen. `PATCH /users/me` blocks changes within 60 days (409 with `Username can be changed again on YYYY-MM-DD`). No-op changes (same value) skip cooldown, no write. `usernameChangedAt` stripped from stranger `GET /users/:id`; visible to owner via `GET /users/me`. Migration `add_username_changed_at`. Unit 73/73. e2e username 19/19.
- **2026-10-29** — P3-M-S5e-mobile: Username UI. `Profile` Dart model gained nullable `username` field (parsed from `GET /profile/me` and `GET /users/:id`). Editor (`PersonalInfoEditPage`) has a username field between Last name and Headline: `@` prefix, lowercase-only input formatter, 500ms debounced availability check against `GET /users/username/:name/available`, live helper states (Checking / ✓ Available / ✗ Not available / format hint). Save is blocked when username is confirmed unavailable. Only sends `username` in the PATCH if it differs from the current value — prevents accidentally unsetting. Profile header shows `@username` under the display name in primary color when set. Personal info read view shows a `@username` row above Date of birth. Verified end-to-end on web: set → persists, header updates, other-user view shows handle; unset via empty field → header hides handle.
- **2026-10-28** — P3-M-S5e-backend: Username field. Profile.username String? @unique (3–30 chars, `^[a-z0-9_]+$`, case-sensitive lowercase). `PATCH /users/me` accepts `username` (`null` unsets; empty string → 400; collision → 409 `CONFLICT`; reserved names blocked: admin, support, telink, api, help, root, system). New endpoint `GET /users/username/:name/available` → `{ available: boolean }` for live mobile check. `username` flows through `GET /users/:id`, `GET /profile/me`, `GET /auth/me` automatically once set on Profile. Migration `add_username`. New e2e suite `username.e2e-spec.ts` (14 tests). Unit tests 70/70.
- **2026-10-26** — P3-M-S5c-mobile: Medical per-field visibility UI. Globe/lock toggle icons next to 8 medical fields on `PersonalInfoEditPage` (blood, allergies, weight, height, emergency name/phone/relation, organ donor). Icons show current state (primary = public, muted = private) with tooltips. `Medical` Dart model gained `visibility: Map<String, String>`. Loaded from `GET /profile/medical` (defaults applied server-side), saved via `PUT /profile/medical` `visibility` sub-object. Hint text at top of medical area explains the model. Problem / treatment / note remain always-private (not in the visibility DTO). Personal info page subtitle updated to reflect owner control. Verified end-to-end on web: toggle → save → reopen → persists; cross-user view shows only public fields; all-private omits `profile.medical` entirely. flutter analyze clean.
- **2026-10-26** — P3-M-S5c-backend: Medical per-field visibility (public/private). `PUT /profile/medical` accepts optional `visibility` sub-object (8 keys: blood, organDonor, allergies, emergencyName, emergencyPhone, emergencyRelation, weight, height). Values stored in existing `Profile.medicalVisibility` JSON column (defaults: blood=public, rest=private). `GET /profile/medical` returns the visibility object with defaults applied. `GET /users/:id` now surfaces public medical fields under `profile.medical` for non-owners (owner + admin still see full record). `UsersService` gained `MedicalCryptoService` dependency. New e2e suite `medical-visibility.e2e-spec.ts` (6 tests). Unit tests 66/66, e2e medical-visibility 6/6, profile-single 13/13.
- **2026-10-25** — P3-M-S5b-mobile: Services mobile. `UserService` Dart model + `servicesProvider` + `ServicesListPage` + `ServiceEditorPage` (title, description, location, timeFrom/timeTo, limitations chips, isFree toggle, price + currency when paid, serviceType dropdown). Profile header shows collapsible `Services (N)` toggle under the connections line. Personal tab gains Services section with `+ Add` and horizontal cards. Fixed `Earnings.fromJson`/`UserService.fromJson` to accept both `num` and `String` for price fields.

2026-10-25 — P3-M-S5b: User services. New UserService model + 4 CRUD routes + services included in GET /profile/me. Mobile editor with title/description/location/timeFrom/timeTo/limitations/isFree/price/currency/serviceType. Profile header shows collapsible Services (N) toggle. Personal tab gains Services section. Also fixed: Earnings.fromJson and UserService.fromJson defensively accept both num and String for price (Prisma Decimal serializes as string over HTTP).

2026-10-18 — Mobile redesign: single-page profile with nested 4-tab navbar (Posts | Analytics | Personal | Notes), floating buttons (Settings + Tools), horizontal completion bar, Facebook-style header with #nickname inline and 3-dot menu (Edit profile only). Avatar: DiceBear notionists (bust with hair/body) on blue gradient, no rings, small job badge. Personal info: view page + editor (single edit entry point via AppBar icon), inline associated names editor, medical card read-only on view page. 2FA page navigates to Passkeys / Security questions / TOTP placeholder. JobTitleField: inline overlay dropdown (no page), tolerant fallback ("Use '<text>'"), duplicate-search suppressed.

2026-10-13 — P3-S5: JobTitle model + 3,043 ESCO occupations loaded; GET /profile/job-titles (with @AllowSignupScope); GET /avatar/:style/:seed.svg self-hosted DiceBear. Profile gained sexe + medicalVisibility. UsersService.getPublic strips both for non-owners. UpdateProfileDto gained jobTitle and sexe (fixed duplicate jobTitle entry).

2026-10-12 — P3-S4: privacy enforcement on GET /users/:id. P3-S3: medical (step-up gated, encrypted), earnings, 3 preference groups, photoPreset + bannerPreset schema fields.

2026-10-12 — P3-S2-fix: Update DTOs all-optional. ProfileCompletionService collapsed from 14 parallel queries to 1 (Supabase pool timeout). Connection pool raised from 1 to 10.

2026-10-11 — P3-S1: schema additions (timeOfWeek, dateOfBirth, address, lat, lng on Profile; 13 new tables). MedicalCryptoService (AES-256-GCM). GET /profile/me. GET /profile/completion (12 sections).

## 10. Changelog

- **2026-11-18** — **[M2] display phone/email separate from account credentials.** (see commit  for full detail)
