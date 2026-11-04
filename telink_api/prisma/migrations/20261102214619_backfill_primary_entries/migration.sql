-- Backfill primary entries for users who signed up before the primary-creation code
-- creates empty primary Experience for job/entity roles (jobTitle from Profile.jobTitle),
-- and empty primary Education for student role.

INSERT INTO "user_experience" ("id", "user_id", "job_title", "company_name", "role", "is_primary", "created_at", "updated_at")
SELECT
  gen_random_uuid(), u."id",
  COALESCE(p."job_title", ''), '', ur."role", true, NOW(), NOW()
FROM "users" u
JOIN "profiles" p ON p."user_id" = u."id"
JOIN "user_roles" ur ON ur."user_id" = u."id"
WHERE ur."role" IN ('employee', 'freelancer', 'entrepreneur', 'investor', 'organization', 'company', 'government')
  AND NOT EXISTS (SELECT 1 FROM "user_experience" WHERE "user_id" = u."id" AND "is_primary" = true)
  AND NOT EXISTS (SELECT 1 FROM "user_education" WHERE "user_id" = u."id" AND "is_primary" = true);

INSERT INTO "user_education" ("id", "user_id", "school", "is_primary", "created_at", "updated_at")
SELECT
  gen_random_uuid(), u."id", '', true, NOW(), NOW()
FROM "users" u
JOIN "user_roles" ur ON ur."user_id" = u."id"
WHERE ur."role" = 'student'
  AND NOT EXISTS (SELECT 1 FROM "user_experience" WHERE "user_id" = u."id" AND "is_primary" = true)
  AND NOT EXISTS (SELECT 1 FROM "user_education" WHERE "user_id" = u."id" AND "is_primary" = true);
