-- Add user-controlled display phone/email to Profile.
-- These are separate from the account phone/email (used for login).
-- Both nullable: existing users have nothing shown on their public profile
-- until they explicitly fill these in. Account credentials never leak.
ALTER TABLE "profiles"
  ADD COLUMN "display_phone" TEXT,
  ADD COLUMN "display_email" TEXT;