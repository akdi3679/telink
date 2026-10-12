# Profile

> The user's professional fiche — everything the app knows about them.
> Progressive completion inside the Profile tab; never blocks app access.

**Owner:** telink_api/libs/modules/users
**Depends on:** Auth (JWT, StepUp for medical), MedicalCryptoService
**Depended on by:** Feed, Jobs, Map, Messaging, Search (all read public profile fields)

---

## 1. Overview

The Profile is the user's fiche. It has two faces:

- Owner view (GET /profile/me + PATCH /users/me): everything, always.
- Public view (GET /users/:id): the same data filtered through the user's UserPrivacyPrefs.

Completion is progressive. There is no gate — a user with no skills, no education, and no photo can use the whole app. The completion widget shows what they could add next.

In scope for v1:

- Basic profile (name, headline, bio, work, city, country, languages, categories)
- 8 repeating lists: skills, education, experience, hobbies, interests, travels, formations, associated names
- Medical info (encrypted at rest, gated behind step-up verification)
- Earnings (hourly rate + currency)
- 3 preference groups: call/SMS, privacy, notifications
- Completion percentage and per-section status

Not in scope (deferred):

- Photo uploads. Profiles use presets (bundled vector avatars + unique initials gradient). No file upload, no moderation problem. photoPreset and bannerPreset are short strings ("preset:animals:cat-01", "initials:auto").
- Endorsements on skills. endorsedCount exists on the schema but the endorse endpoint ships in a later phase.

## 2. Architecture

Mobile client
  |
  | GET  /profile/me                  (full fiche, one round-trip)
  | GET  /profile/completion          (percent + per-section)
  | GET  /profile/<entity>            (list)      x 8
  | POST /profile/<entity>            (create)    x 8
  | PATCH /profile/<entity>/:id       (update)    x 8
  | DELETE /profile/<entity>/:id      (delete)    x 8
  | GET/PUT /profile/medical          (step-up)   x 2
  | GET/PUT /profile/earnings                     x 2
  | GET/PUT /profile/preferences/call-sms         x 2
  | GET/PUT /profile/preferences/privacy          x 2
  | GET/PUT /profile/preferences/notifications    x 2
  | GET  /users/:id                   (public, privacy-aware)
  | PATCH /users/me                   (base profile fields)
  v
NestJS UsersModule
  |
  +-- ProfileController            (me, completion)
  +-- ProfileItemsController       (8 list entities)
  +-- ProfileSingleController      (medical, earnings, 3 preference groups)
  +-- UsersController              (me, PATCH me, public :id)
  |
  +-- ProfileService               (full fiche + completion passthrough)
  +-- ProfileItemsService          (8 entity groups, one ownership helper)
  +-- ProfileSingleService         (5 one-per-user rows)
  +-- ProfileCompletionService     (single query, computed in memory)
  +-- UsersService                 (base profile CRUD + privacy on :id)
  |
  +-- MedicalCryptoService  -> AES-256-GCM (MEDICAL_MASTER_KEY)
  +-- StepUpGuard           -> from @telink/modules/auth
  v
Postgres (public schema)

Conventions:

- One controller method per HTTP verb. No custom routes.
- All list entities use the same pattern: create/update/delete throws ForbiddenException if the row's userId differs from the JWT's sub.
- Medical: UpdateMedicalDto fields are plaintext. ProfileSingleService encrypts each into the matching *_enc DB column. GET decrypts back.
- Absent one-per-user row -> response returns defaults (never null).

## 3. Data model

### Extended Profile

model Profile {
  userId        String   @id @map("user_id") @db.Uuid
  firstName     String   @map("first_name")
  lastName      String   @map("last_name")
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
  timeOfWeek   Int?      @map("time_of_week")       // 0-168 hours/week
  dateOfBirth  DateTime? @map("date_of_birth") @db.Date
  address      String?
  lat          Decimal?  @db.Decimal(9, 6)
  lng          Decimal?  @db.Decimal(9, 6)

  // photo/banner presets (P3-S3)
  photoPreset  String?   @map("photo_preset")
  bannerPreset String?   @map("banner_preset")

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("profiles")
}

### One-per-user (PK = userId)

- UserMedical — every string field stored encrypted (problemEnc, noteEnc, allergiesEnc, treatmentEnc, bloodEnc, weightEnc, heightEnc, emergencyNameEnc, emergencyPhoneEnc, emergencyRelationEnc). organDonor boolean is plaintext.
- UserEarnings — hourlyRate Decimal(10,2)?, currency Char(3) default "TND".
- UserCallSmsPrefs — callSound, smsSound, instantMessage boolean default true, customRingtone, customSmsTone.
- UserPrivacyPrefs — showPhone, showEmail, showLocation, showOnlineStatus, showVisitorCount (all boolean default true); allowMessagesFrom, allowFollowsFrom (string default "everyone", constrained to everyone | connections | nobody).
- UserNotificationPrefs — pushEnabled, emailEnabled, inAppEnabled, newFollower, newMessage, newComment, jobAlerts, newsDigest (all boolean default true).

### Many-per-user (id UUID PK, userId FK cascade, index on userId)

| Table | Fields |
|---|---|
| user_skills | name, level?, endorsedCount default 0 |
| user_education | school, degree?, fieldOfStudy?, startDate?, endDate?, description? |
| user_experience | jobTitle, companyName, location?, country?, startDate?, endDate?, currentlyWorking default false, description? |
| user_hobbies | name |
| user_interests | name |
| user_travels | country, year |
| user_formations | name, type?, year?, issuer? |
| user_associated_names | label, value |

All models use @map("snake_case") fields and @@map("snake_case_plural") table names. UUIDs default to gen_random_uuid().

## 4. API

All routes require Authorization: Bearer <accessToken>.

### Profile read

GET /profile/me — full fiche, one call.
Returns { user, profile, hasMedical, earnings, callSmsPrefs, privacyPrefs, notificationPrefs, skills, education, experiences, hobbies, interests, travels, formations, associatedNames }. hasMedical is a boolean — the actual medical values are never returned here (they come from GET /profile/medical).

GET /profile/completion — completion dashboard.
Returns { percent: number, sections: [{ key, label, filled, total, missing }] }. 12 sections, each 0..1, average = percent. See section 5 for what counts.

### Base profile edit

PATCH /users/me — edit firstName, lastName, headline, bio, workTitle, workCompany, city, country, photoUrl, bannerUrl, photoPreset, bannerPreset, languages, categories, timeOfWeek, dateOfBirth, address, lat, lng. All optional.

photoPreset / bannerPreset regex: ^(preset:[a-z0-9_-]{1,40}:[a-z0-9_-]{1,40}|initials:auto)$

### List entities (8 × 4 routes = 32)

For <entity> in { skills, education, experience, hobbies, interests, travels, formations, associated-names }:

- GET    /profile/<entity>        -> array
- POST   /profile/<entity>        -> 201, created row
- PATCH  /profile/<entity>/:id    -> 200, updated row
- DELETE /profile/<entity>/:id    -> 204

404 if row missing. 403 if row belongs to another user.

### One-per-user

- GET /profile/medical — StepUpGuard + @RequireStepUp — returns decrypted plaintext.
- PUT /profile/medical — same guard. Body: plaintext fields (all optional). Server encrypts each before write.
- GET /profile/earnings, PUT /profile/earnings — hourlyRate (number, 2dp), currency (3-letter, uppercased server-side).
- GET /profile/preferences/call-sms, PUT — 5 fields.
- GET /profile/preferences/privacy, PUT — 5 booleans + 2 enum strings.
- GET /profile/preferences/notifications, PUT — 8 booleans.

### Public view

GET /users/:id — privacy-aware.

- Owner or admin (viewer.sub === :id or viewer.role in {admin, super_admin}): full record.
- Anyone else: filtered through the target's UserPrivacyPrefs.
  - showPhone=false -> phone field omitted from the response.
  - showEmail=false -> email field omitted.
  - showLocation=false -> city, country, address, lat, lng all null.
  - No prefs row -> permissive defaults, everything visible.
  - Non-private fields (firstName, lastName, headline, etc.) always visible.

## 5. Completion algorithm

ProfileCompletionService.compute runs ONE user.findUnique with include for every relation, then counts in memory. 12 sections, each equally weighted. Percent = round(sum(sectionRatio) / 12 * 100).

| Section key | Filled when |
|---|---|
| base | 14 fields: firstName, lastName, role, jobTitle, headline, bio, workTitle, workCompany, city, country, photoUrl, bannerUrl, timeOfWeek, dateOfBirth — proportional |
| medical | At least 3 of 6 core fields set: blood, weight, height, emergencyName, emergencyPhone, emergencyRelation |
| earnings | hourlyRate non-null |
| skills, education, experience, hobbies, interests, travels, formations, associated-names | Row count >= 1 for each |
| preferences | Any one of the 3 preference rows exists |

The missing array on each section lists concrete fields/suggestions for the client to render as orange "Add" buttons.

## 6. Security

### Medical encryption

- Algorithm: AES-256-GCM, IV (12 bytes) random per encryption.
- Key: MEDICAL_MASTER_KEY (base64 of 32 bytes), read at boot, held in memory.
- Format: base64( iv || ciphertext || tag ).
- Separate from SIGNING_KEY_MASTER (OIDC keys) on purpose: compromise of one does not expose the other.
- Lost master key = medical data unreadable. Back it up offline (Hetzner Storage Box or similar).

### Step-up gate

- GET /profile/medical and PUT /profile/medical are decorated with @UseGuards(StepUpGuard) @RequireStepUp().
- When STEPUP_ENFORCED=true in the environment, the caller must have an elevated session (biometric + 2-of-3 security questions, 15-minute TTL).
- When STEPUP_ENFORCED=false (default in dev), the guard is a no-op. Production enables enforcement. See docs/features/auth.md section 9.11.

### Ownership

Every list mutation (PATCH / DELETE) loads the row, then throws ForbiddenException if row.userId !== user.sub. 404 takes priority when the row does not exist at all.

### Privacy on GET /users/:id

- Owner and admin bypass all filters. This is intentional — the user should always see their own full record, and admins need it for support.
- Non-owner, non-admin goes through UserPrivacyPrefs. Absent row = permissive.
- Enforcement is on the server. The client's UI may hide fields too, but that is cosmetic; the server is the source of truth.

### Rate limits

Global @nestjs/throttler: 10/s, 60/min. No per-route overrides on profile endpoints.

## 7. Configuration

| Env var | Purpose | Default |
|---|---|---|
| MEDICAL_MASTER_KEY | AES-256-GCM master for medical fields | (required) |
| STEPUP_ENFORCED | Require step-up for high-risk routes | false (dev) / true (prod) |

Generate the master key once: openssl rand -base64 32 (or PowerShell equivalent in the deploy runbook). Never commit it. Production uses SOPS or Vault per the deploy plan.

## 8. Testing

- pnpm test — unit: profile.service.spec.ts, profile-completion.service.spec.ts, profile-items.service.spec.ts, profile-single.service.spec.ts, plus medical-crypto.service.spec.ts in core.
- pnpm test:e2e — six profile-related e2e suites:
  - test/profile.e2e-spec.ts — GET /profile/me shape, GET /profile/completion shape
  - test/profile-items.e2e-spec.ts — 8 entity groups + cross-user ownership
  - test/profile-single.e2e-spec.ts — medical, earnings, 3 preference groups
  - test/users-privacy.e2e-spec.ts — GET /users/:id privacy filtering
  - test/users.e2e-spec.ts — original users routes still pass
  - (step-up suite also still passes)

E2E cleanup deletes every new row per test suite. No shared state between suites.

## 9. How to modify

Add a field to a list entity (e.g. add issuer to skills):

1. Add column in prisma/schema.prisma (user_skills model).
2. pnpm prisma migrate dev --name add_skill_issuer.
3. Add to CreateSkillDto and UpdateSkillDto in dto/profile/skill.dto.ts (Update is always all-optional).
4. Include it in ProfileItemsService.createSkill / updateSkill (they forward the DTO, so usually no change needed).
5. Add to test/profile-items.e2e-spec.ts CASES array.
6. Run tests.

Add a new one-per-user entity (e.g. UserBankAccount):

1. Schema: new model with userId PK, cascade FK.
2. Migration.
3. New file dto/profile/bank-account.dto.ts (Update fields all optional).
4. Add methods to ProfileSingleService (get + upsert + defaults).
5. Add routes to ProfileSingleController.
6. Add to dto/profile/index.ts barrel.
7. Unit + e2e tests.
8. Update this doc.

Add a field to the completion algorithm:

1. Edit ProfileCompletionService.baseSection (or the matching section helper).
2. If it needs a new relation, add it to the include in compute.
3. Update profile-completion.service.spec.ts (both "empty" and "full" tests).
4. Update section 5 of this doc.

Change the photo preset format:

1. Edit PRESET_REGEX in dto/update-profile.dto.ts.
2. Ship matching client-side parsing in telink_app (bundled asset lookup).
3. Update section 4 of this doc.

Enforce privacy somewhere new:

If you add another public read endpoint (GET /feed/user/:id, etc.):

1. Load the target's UserPrivacyPrefs.
2. Apply the same three checks: showPhone, showEmail, showLocation.
3. Owner + admin bypass.
4. Add e2e coverage.

## 10. Changelog

- 2026-10-12 — P3-S4: privacy enforcement on GET /users/:id. Owner + admin bypass. Non-owner goes through UserPrivacyPrefs (absent row = permissive). Test suite users-privacy.e2e-spec.ts (7 tests). This doc created.
- 2026-10-12 — P3-S3: medical (encrypted, step-up gated), earnings, 3 preference groups, photoPreset / bannerPreset schema fields. New ProfileSingleService + ProfileSingleController. 10 unit + 13 e2e tests.
- 2026-10-12 — P3-S2: 8 list-entity CRUDs (32 routes). ProfileItemsService + ProfileItemsController. Fix: Update DTOs made all-optional. Fix: ProfileCompletionService collapsed from 14 parallel queries to 1 (Supabase pool timeout). Connection pool limit raised from 1 to 10. 10 unit + 33 e2e.
- 2026-10-12 — P3-S1: schema additions (timeOfWeek, dateOfBirth, address, lat, lng on Profile; 13 new tables). MedicalCryptoService (AES-256-GCM with MEDICAL_MASTER_KEY). GET /profile/me. GET /profile/completion (12 sections). 15 unit + 3 e2e tests.