-- Seed role catalog: 9 active + 1 legacy inactive
INSERT INTO "role_catalog" ("key", "label", "category", "sort_order", "active") VALUES
  ('student', 'Student', 'personal', 10, true),
  ('employee', 'Employee', 'personal', 20, true),
  ('freelancer', 'Freelancer', 'personal', 30, true),
  ('entrepreneur', 'Entrepreneur', 'personal', 40, true),
  ('investor', 'Investor', 'personal', 50, true),
  ('personal_use', 'Personal use', 'personal', 60, true),
  ('organization', 'Organization', 'entity', 100, true),
  ('company', 'Company', 'entity', 110, true),
  ('government', 'Government', 'entity', 120, true),
  ('employer', 'Employer (legacy)', 'personal', 999, false)
ON CONFLICT ("key") DO NOTHING;

-- Backfill user_roles from existing Profile.role
INSERT INTO "user_roles" ("user_id", "role")
SELECT p."user_id", p."role"
FROM "profiles" p
WHERE p."role" IS NOT NULL AND p."role" != ''
ON CONFLICT DO NOTHING;