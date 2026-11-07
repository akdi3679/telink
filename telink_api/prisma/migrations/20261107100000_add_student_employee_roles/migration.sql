-- Add student and employee to role_catalog.
-- Per docs/features/profile.md §4 the catalog should have 9 active roles:
--   student, employee, freelancer, entrepreneur, investor, personal_use,
--   organization, company, government
-- Only 7 were seeded in 20261031080410_seed_role_catalog — this adds the
-- two missing personal roles. Additive, idempotent, safe to re-run.

INSERT INTO "role_catalog" ("key", "label", "category", "sort_order", "active") VALUES
  ('student',  'Student',  'personal', 10, true),
  ('employee', 'Employee', 'personal', 20, true)
ON CONFLICT ("key") DO NOTHING;