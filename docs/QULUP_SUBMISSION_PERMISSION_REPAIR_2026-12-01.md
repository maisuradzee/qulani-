# QULUP submission and notification access repair — 2026-12-01

## Verified production issue

PostgreSQL/PostgREST logs contained SQLSTATE `42501` for SELECT requests against:
- `public.user_notifications`
- `public.submissions`
- `public.qulup_business_campaign_submissions`

The errors were table-privilege failures, not missing RLS policies. The tables had RLS enabled and the intended read policies were scoped to authenticated users (own rows or admin/staff). Anonymous requests had no table-level SELECT privilege, which caused PostgREST to return a permission error before RLS could filter rows.

## Production changes

- Granted table-level SELECT to `anon` for the three affected tables.
- Kept RLS enabled.
- Did not add any anonymous SELECT policy.
- Verified anonymous-role reads return zero rows for both submission tables; the same no-policy rule applies to notifications.
- Added `admin_broadcast_site_notification(text,text)`, which checks `auth.uid()` and `public.current_user_is_admin()` on the server. Execution is revoked from PUBLIC and `anon`; only `authenticated` can invoke it.

## Frontend guard repair in the K1 candidate

The latest local K1 candidate was updated to:
- require a current `qUser.id` before loading business submissions;
- require a signed-in user before approving/rejecting a business submission;
- clear `qAdminStatus` immediately on sign-out and auth/session restoration to prevent stale admin-role requests;
- require a current signed-in user before opening admin submission notifications.

The revised HTML is currently a local review artifact (`QULUP_K1_submission_permissions_fix.html`). It has not been deployed to Netlify or synchronized to the repository entrypoint.

## Verification performed

- RLS remains enabled on all three tables.
- `anon` and `authenticated` have SELECT table privileges.
- Anonymous reads of `submissions` and `qulup_business_campaign_submissions` return 0 rows.
- The admin test context can read the one existing business campaign submission; the `submissions` table currently has no rows.
- Both review RPC functions exist, are SECURITY DEFINER, are executable by `authenticated`, and are not executable by `anon`.
- The new broadcast RPC is executable by `authenticated`, not `anon`.
- The K1 HTML candidate passes Node syntax checking for all 12 inline JavaScript blocks; HTML parse succeeds with 416 unique IDs.

## Remaining acceptance test

A real signed-in browser test is still required for:
1. opening the notifications panel and reading/marking a notification;
2. viewing the admin task submission queue;
3. viewing business campaign submissions and opening a private proof file;
4. approving/rejecting a submission and confirming the resulting points/history;
5. signing out and confirming that admin-only requests stop immediately.

No live Netlify deploy is claimed by this change.
