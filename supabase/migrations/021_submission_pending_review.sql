-- Review text waits with a doubtful or incomplete ficha.
-- Approving the ficha creates the review under the review rules.

alter table agency_submissions
  add column if not exists pending_review jsonb;
