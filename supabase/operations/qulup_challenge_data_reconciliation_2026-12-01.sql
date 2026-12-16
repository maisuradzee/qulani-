-- QULUP challenge data cleanup and integrity guard — 2026-12-01
-- Hide incomplete and expired challenge records without deleting history.
UPDATE public.qulup_challenges
SET active = false,
    updated_at = now()
WHERE active = true
  AND (
    nullif(btrim(coalesce(title, '')), '') IS NULL
    OR nullif(btrim(coalesce(description, '')), '') IS NULL
    OR (ends_at IS NOT NULL AND ends_at < now())
  );

-- Prevent future empty challenges. NOT VALID preserves legacy rows for admin review,
-- while PostgreSQL enforces the check on every new or updated row.
ALTER TABLE public.qulup_challenges
  ADD CONSTRAINT qulup_challenges_title_description_nonempty
  CHECK (
    nullif(btrim(coalesce(title, '')), '') IS NOT NULL
    AND nullif(btrim(coalesce(description, '')), '') IS NOT NULL
  ) NOT VALID;
