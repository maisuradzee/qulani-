# QULUP admin challenge manager — 2026-12-01

## Production state confirmed

The authenticated admin context can read all 12 rows in `public.qulup_challenges`, including the 2 active challenge records:
- `გაერთეთ!` — 50 points, end date 2026-12-08
- `ესტუმრე ქულაპს ყოველდღიურად` — 500 points + 20 Q-lari, end date 2026-12-11

The existing UI derived the admin management list from the shared public challenge loader. It had no independent fetch/status/filter/refresh surface, so the management list was vulnerable to timing and public-loader failures even when the admin page itself was available.

## Frontend candidate

`QULUP_K1_admin_challenge_management.html` is a local HTML candidate based on the current K1 challenge-aligned version. It adds:
- a dedicated admin challenge list with its own Supabase SELECT query;
- default "active challenges" view, plus all/inactive filters;
- visible active/total counts and a manual refresh action;
- per-challenge Edit and Delete actions;
- edit fields for start date, end date and active/inactive state;
- form reset back to "new challenge" mode;
- status/date/reward summaries per row;
- error/loading/empty states so the admin sees when a query fails instead of a missing list.

## Safe delete protection

The frontend calls `admin_delete_qulup_challenge(uuid)`. This SECURITY DEFINER function checks `auth.uid()` plus either `current_user_is_admin()` or `qulup_is_admin()`, so it supports the two existing QULUP admin registries. EXECUTE is granted only to `authenticated`, not `anon`. It rejects deletion if progress, submissions, top-performances or reward-ledger rows reference the challenge. In that case the admin must deactivate it instead, preserving user/financial history.

## Verification

- 13/13 inline JavaScript blocks pass Node syntax checking.
- 425 HTML IDs scanned; zero duplicates.
- Supabase admin-role test: 2 active challenges and 12 total challenge rows visible.
- RPC grants: authenticated can execute; anon cannot.
- No challenge was deleted during verification.
- Local artifact has not yet been deployed to Netlify; final visual/browser test as the admin user is outstanding.
