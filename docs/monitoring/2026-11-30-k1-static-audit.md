# QULUP K1 — static and live read-only engineering audit

**Snapshot:** 2026-11-30 22:42 Asia/Tbilisi  
**Repository:** `maisuradzee/qulani-`  
**Current Main:** `25475b4df9bdaee300b67bd8887d24fab46b4eab`  
**Owner-designated frontend baseline:** uploaded `Qulup_challenge_card_visual_parity_v6.html` (“QULUP K1”). The file was inspected locally and was not committed to this public repository.

## Evidence boundary

- **STATIC CHECK** means inspection of the owner-supplied K1 HTML/JS/CSS; it is not browser acceptance.
- **LIVE READ-ONLY** means read-only GitHub/Supabase metadata, schema, policy, advisor and aggregate-log queries.
- **NOT VERIFIED** means the required signed-in browser, production, deployment or external evidence was not available in this run.

Do not confuse the embedded HTML comment “QULUP V88 / V82+ desktop baseline preserved” with the user's K1 designation. K1 remains the user-designated source of truth for future frontend work.

## 1. Baseline and repository drift

The current GitHub Main `index.html` is blob `0caaac63d14382b24402da45173ff869c202d49d`, 611,139 characters / 2,750 lines. It does not contain the K1 V88 marker or the `qulup_business_campaigns` frontend path. The owner-supplied K1 artifact is approximately 8.49 MB / 8,138 lines and is not present in Main.

**Finding — P1 release/source drift:** the latest user-designated baseline is not integrated into the current source repository. No production deployment of K1 is claimed. Do not apply the V90-only patcher in PR #4 to K1 without a fresh source-level review.

## 2. K1 static validation

| Check | Result |
|---|---:|
| HTML IDs | 416 unique; 0 duplicates |
| Script tags | 13 total; 12 non-empty inline scripts |
| JavaScript syntax | 12/12 inline scripts pass `node --check` on Node v22.16.0 |
| CSS media queries | 169 total; 32 unique conditions |
| Forms / inputs | 11 forms; 59 inputs |
| Images | 8; all have an `alt` attribute |
| Labels | 72 explicit `for` labels; all targets exist |
| Buttons | 34 omit an explicit `type`; none are inside a form |
| Limited secret-pattern scan | No Supabase server-side credential, private-key PEM, JWT, GitHub PAT or AWS access-key pattern found |

The secret scan is pattern-based, not a comprehensive security certification. The HTML was not committed. K1 loads Supabase JS from the unpinned jsDelivr major URL `@supabase/supabase-js@2`; pin an exact tested version (and integrity policy) before a controlled release. No browser visual, mobile, keyboard or signed-in end-to-end test was run.

## 3. Partner task and challenge parity

### Partner tasks

The K1 renderer uses the same base card structure/classes as the administrator task renderer: `task-card`, `task-image`, `points-badge`, `task-content` and `blue-btn`. Partner task cards appear in a separate `qBusinessCampaignSection` on the common tasks page, populated from `qulup_business_campaigns`; they are not merged into the canonical `allTasks` array.

The business-specific CTA opens the campaign's external `target_url` (or is disabled if no link exists). The administrator task flow instead uses the standard task detail/submission path, including the task's receipt/requirements logic.

**Acceptance gap — P1 if identical completion behavior is required:** visual card anatomy is shared, but task completion is not functionally identical. The partner-task path does not call the standard `openTask` submission/receipt flow. This may be an intentional B2B campaign distinction; no business or points rule was changed.

### Partner challenges

Partner challenge cards use the same `.q-challenge-card` base class and shared child structure as regular challenges. The `q-business-challenge-card-parity` CSS explicitly applies the same grid/card layout to `#qChallengesList` and `#qBusinessChallengeList`. Business-specific submission and external-link actions remain separate. Static evidence supports visual-structure parity; browser pixel parity is not established.

### Expiration and moderation guards

- **P2 — expiration mismatch (preventative):** the K1 loader filters campaigns by `status='active'` but does not filter `ends_at`. The database submission and event INSERT policies additionally require `ends_at IS NULL OR ends_at >= CURRENT_DATE`. Current live data has **0** active-but-expired campaigns, so no present-day failed submission was reproduced; a stale active row could still render a CTA that RLS rejects.
- **P2 — moderator guard mismatch:** the K1 review handler accepts `admin` or `moderator`, while the business-submission list is admin-only and the server RPC `qulup_business_review_submission` checks `qulup_business_is_superadmin()` (admin JWT role or `admin_users` membership). The server remains authoritative, so this is not a permission bypass; a moderator-visible action could fail at the RPC boundary. Align the UI guard with the server policy or make a separately reviewed server-side role decision.
- K1 contains no explicit `NEXORA` reference. The artifact alone therefore does not verify the NEXORA/QULUP integration.

## 4. Supabase CoolANProject — live read-only snapshot

The project identity was matched by its exact name and URL reference to the QULUP project **CoolANProject** under the existing `l.maisuradze` account. It reported `ACTIVE_HEALTHY`. No other Supabase project was queried.

- 56 public tables; RLS enabled on 56/56.
- 13 migrations; 0 deployed Edge Functions.
- Health advisor: no lints.
- Current business campaign rows: 1 active task and 1 active challenge; 2 published standard tasks are not partner-created. Business profile count 2; assigned manager count 1; campaign submission count 1 (rejected); campaign event count 10. These are aggregate counts only; no user or submission row content was read.
- Campaign RLS: approved business owners/assigned managers may create draft task/challenge campaigns; active campaigns are publicly readable; business submissions are own-user pending inserts for active, unexpired campaigns. The review RPC locks the pending row, requires QULUP superadmin membership, and records an approved point award in the points ledger in the same transaction.
- Campaign metrics are scoped to the business owner, assigned manager or QULUP admin.

### 24-hour aggregate logs

The Supabase unified log window contained 1,866 Edge API events: 1,815 HTTP 200, 41 HTTP 304, 6 HTTP 204, 2 HTTP 201 and 2 HTTP 409. No HTTP 5xx, 401 or 403 appeared in this Edge API sample. Both 409s were POSTs to `/rest/v1/qulup_business_campaign_events`. The table has a unique index on `(campaign_id, user_id, event_type)`; duplicate view/start tracking is a plausible explanation, but the exact SQLSTATE and event values were not available. Treat this as an analytics/idempotency follow-up, not a confirmed user-facing failure. This log sample does not measure website/Worker uptime.

### Advisor findings

| Advisor | Count | Level |
|---|---:|---|
| RLS enabled but no policy | 3 | INFO |
| Authenticated SECURITY DEFINER functions | 35 | WARN |
| Leaked-password protection | 1 | WARN |
| Multiple permissive RLS policies | 54 | WARN |
| Unused indexes | 58 | INFO |

The three no-policy tables are `qulup_game_questions`, `qulup_game_reward_rules` and `qulup_game_sessions`. Several SECURITY DEFINER functions were inspected individually; selected campaign review/metrics functions set an empty search path and enforce server-side membership checks. Do not bulk-revoke functions or delete policies/indexes based only on advisor counts. The exact purpose of every warning still needs function/policy-level review.

## 5. GitHub / CI / deployment

- Main branch metadata: `protected=false`; repository rulesets: 0; no combined status checks were reported for Main.
- Four open PRs were observed: #1, #3, #4 and #5. PR #4 (V90-only patcher) is 10 commits ahead / 2 behind current Main, diverged; its QULUP parity workflow passed on exact head `20edc8d10c2be42d8b3b66d205549f7cdea06542`. PR #5 (V90 Run12 report) is 2 ahead / 2 behind, diverged, with no workflow run. Both are based on the older Main `3a2657addbd63d14f236a2c75e6f31eb18de2625`; neither is merge-ready.
- No successful QULUP Main deployment or production smoke-test was verified. Production uptime is **unknown**, not assumed healthy from Supabase status.

## 6. Severity and next steps

- **P0:** none observed in the sampled Edge API logs; this is not a guarantee that no critical issue exists.
- **P1:** K1 is not integrated into repository Main; production deployment is unverified. Partner task cards share visual structure but not the standard task submission workflow if strict functional parity is intended. Main is unprotected.
- **P2:** moderator UI/server guard mismatch; active-campaign expiry filtering mismatch (no currently expired active rows); two event-insert 409s; unpinned Supabase JS CDN dependency; SECURITY DEFINER / overlapping-policy advisor review.
- Next: keep K1 as the canonical frontend baseline; build a browser acceptance matrix for admin, partner, moderator and user at desktop/mobile sizes; resolve whether partner tasks should retain outbound-link semantics or use the common submission/receipt flow; align moderator authorization; add an expiry state/filter; make campaign-event tracking idempotent; pin the CDN dependency; review security findings individually.
- No production DB write, migration, Auth/Storage change, points/balance change, role change, credential change or QULUP deployment was performed.



## 7. Run135 re-read — 2026-11-30 23:16 Asia/Tbilisi

This section supersedes only the live-read portions of the earlier snapshot; the K1 static counts above remain the earlier measured baseline.

### Supabase identity and current read-only state

The project was re-matched by exact name and the existing linked account context: **CoolANProject**, the QULUP development project. No other Supabase project was queried or modified. The latest read returned `ACTIVE_HEALTHY`, region `eu-west-1`, database version `17.6`, 56 public tables with RLS enabled on 56/56, 1 view, 13 migrations and 0 deployed Edge Functions. The current advisor/issue endpoint returned zero issue objects; that is not a substitute for policy-level review.

Aggregate data only (no user identifiers or submission text were read):

- `tasks`: 2 rows, both published and with `partner_id IS NULL`; `submissions`: 0 rows.
- `qulup_business_campaigns`: 1 active task campaign and 1 active challenge campaign; 0 active-but-expired rows.
- `qulup_business_campaign_submissions`: 1 rejected submission, `awarded_points=0`, no `awarded_at`.
- `qulup_business_campaign_events`: 10 rows (8 views, 1 task start, 1 task submit).
- `admin_users`: 2; `moderator_users`: 0; business profiles: 2; assigned business managers: 1.

### Campaign submission and points integrity

The `business-proofs` Storage bucket is private, has a 10 MiB limit and permits JPEG/PNG/WebP/PDF. Owners can upload/read under their own user-id folder; cross-user proof read/delete policies are superadmin-only. K1's upload path uses the user-id folder, a generated UUID and a 10 MiB client-side limit. A database trigger records the submission event after insert.

The `qulup_business_review_submission` RPC is `SECURITY DEFINER` with an empty search path and requires `qulup_business_is_superadmin()`. It locks a pending submission; approval derives the award from the campaign's configured `reward_points` and writes the points ledger in the same transaction; rejection does not award points. The current rejected row has zero awarded points. No points or balances were changed.

### Confirmed P2 authorization/UI mismatch — no role change made

K1's `qLoadBusinessAdminSubmissions` loads the review queue only when `qAdminStatus === 'admin'`, while `qReviewBusinessCampaign` accepts both `admin` and `moderator`. The database review RPC and cross-user proof-file access are superadmin-only. The campaign-submission SELECT policy uses the broader `qulup_business_is_admin()` helper, which includes moderator via `qulup_business_is_staff()`; the review RPC does not. Thus moderator visibility/action behavior is inconsistent across UI, row metadata and proof storage. There are currently zero moderator rows, so no active moderator impact was observed.

The `tasks` table has 2 SELECT, 3 INSERT, 3 UPDATE and 4 DELETE policies. The overlapping admin policies use several helpers (`current_user_is_admin`, `is_admin`, `qulani_is_admin`, and `qulup_business_is_admin`); the first three check `admin_users`, while the latter includes moderator staff. This is a **P2 policy-maintenance/authorization ambiguity**, not a confirmed exploit. Do not consolidate or broaden/restrict policies without an explicit role decision and per-policy tests.

**Decision blocker:** confirm whether moderators are intended to review business submissions. The current review RPC and proof-storage policy say superadmin only; no change was made to roles, policies or points logic. If superadmin-only is intended, align the UI review action to that existing rule. If moderator review is intended, that requires a separately reviewed server/storage authorization change, not a frontend-only bypass.

### Telemetry and live application availability

The Run135 log query endpoint returned `Unknown table logs`; no fresh 24-hour log counts or HTTP status distribution could be obtained. The 1,866-event Edge API sample recorded in the earlier section is a **historical Run134 sample**, not current Run135 telemetry. It must not be presented as current health.

The last-known Workers.dev URL `qulani.l-maisuradze385.workers.dev` did not resolve from the current execution environment. This is not proof of a production outage; current Worker uptime, deployment SHA and production smoke-test remain **unknown / NOT VERIFIED**. The GitHub Main `index.html` remains the older 611,139-character file; the owner-designated K1 HTML is not in Main. No K1 deployment was attempted.

### PR and candidate status

- [PR #8 — K1 partner task submission CTA](https://github.com/maisuradzee/qulani-/pull/8) is Draft, mergeable, exact head `6c5dc4fb57f448304a581da937a9a3cbea4d1b56`. Its focused patcher CI run [46496468702](https://github.com/maisuradzee/qulani-/actions/runs/46496468702) passed **8/8** tests. It is a patcher/test candidate, not a deployed application fix.
- The local K1 candidate v3 was static-checked and browser-smoked at 1440×1000 and 390×844 with no horizontal overflow. External Supabase CDN resolution failed in the browser environment, so authenticated card rendering and submission were not tested. The candidate was not committed or deployed.
- PR #7 remains a Draft documentation-only audit. PRs #1, #3, #4 and #5 remain open; PR #4 is still V90-specific and was not applied to K1.
- No production deployment, database write, migration, role change, Storage change, points/balance change or credential change was performed.

### Run135 severity update

- **P0:** none demonstrated; telemetry and signed-in production flows were not available.
- **P1:** K1 remains outside Main and production deployment is unverified; no current Worker uptime or production smoke-test.
- **P2:** moderator UI/RPC/storage mismatch; overlapping `tasks` RLS policies; campaign expiry is filtered by RLS but not by the K1 loader (0 currently expired active rows); event telemetry could not be re-read; external Supabase JS CDN remains unpinned.
- Next: keep PR #8 Draft until authenticated admin/partner/user acceptance and challenge/task visual/function parity are verified; obtain a supported log query or dashboard export; decide moderator review semantics before any role-related patch; test expiry states and idempotent campaign events; do not deploy K1 until source/deployment identity is confirmed.


## 7. Run136 — K1 regression and live read-only recheck

**Snapshot:** 2026-11-30 23:44 Asia/Tbilisi  
**Current Main:** `a0e41869107896b4c5fef05a1259475c02e7bd58`  
**K1 artifact:** 8,487,111 bytes; 8,138 lines; SHA-256 `6a32833892c25cc785e8d290dda751903b451a68cb80da3444beeebeb1d9d419`. This exact hash matches the fail-closed input gate in PR #8. The owner-supplied HTML remains outside the public repository.

### K1 static regression

The exact K1 file was re-read in this run:

- 416 unique IDs; 0 duplicates.
- 13 script tags; 12 non-empty inline scripts; Node v22.16.0 `node --check`: 12/12 pass.
- 169 CSS media-query occurrences.
- 11 forms; 59 inputs; 7 textareas; 10 selects.
- 72 explicit label targets; 72/72 resolve to an ID.
- 8 images; 8/8 have an `alt` attribute.
- No button without an explicit type was found inside a form.
- Supabase JS is loaded from the floating jsDelivr major URL `@supabase/supabase-js@2`; pinning an exact tested version remains a release-hardening task.

The partner-task renderer still uses the shared `.task-card` anatomy and retains its external target link plus start-event tracking, but the unpatched K1 task card has no in-app submission action. The partner-challenge card already exposes `qOpenBusinessSubmission(campaignId)`. PR #8 adds a partner-task CTA through that existing submission flow while preserving the external link/tracking and challenge flow; it does not merge the separate `tasks/submissions` data model into business campaigns.

PR #8 exact head `6c5dc4fb57f448304a581da937a9a3cbea4d1b56` has one successful `QULUP K1 patcher tests` workflow (run 46496468702). Its 8 fail-closed unit tests passed. This is patcher/unit evidence only: the candidate is not deployed, and no authenticated browser acceptance was performed. The earlier network-isolated browser attempt could not resolve the Supabase CDN and raised the expected library-unavailable toast plus `qUser is not defined`; it did not verify campaign rendering or writes.

### CoolANProject — read-only database snapshot

The exact QULUP project was re-identified under the existing `l.maisuradze` connection: `CoolANProject`, project ref `qnqncedovahezxfnlueh`, region `eu-west-1`, PostgreSQL 17.11, status `ACTIVE_HEALTHY`. No other Supabase project was queried or modified.

- 56 public tables; RLS enabled on 56/56.
- 13 applied migrations; 0 Edge Functions.
- Relevant rows: `tasks` 2, `submissions` 0, `qulup_challenges` 11, `challenges` 4, `qulup_challenge_submissions` 0, `qulup_business_campaigns` 2, `qulup_business_campaign_submissions` 1, `qulup_business_campaign_events` 10, `qulup_business_profiles` 2, `qulup_business_managers` 1, `moderator_users` 0.
- The two business campaigns are one active task and one active challenge; neither is expired at the snapshot. Business profiles: one approved, one rejected. The single campaign submission is rejected; no pending/approved campaign submission is present.
- The partial unique index `qbc_one_live_submission_per_user_campaign` enforces one pending/approved submission per user/campaign. The insert policy requires the authenticated user to submit for themselves with pending status, no review/award fields set, and an active non-expired campaign. A BEFORE INSERT guard and AFTER INSERT event trigger are present.
- `qulup_business_review_submission` is SECURITY DEFINER with an empty search path, locks the pending row and requires `qulup_business_is_superadmin()`; that helper checks JWT admin role or `admin_users` membership and does not grant moderator membership. The K1 client review control still permits `qAdminStatus === 'moderator'`. This is a **P2 UI/server authorization mismatch**: a moderator can be shown an action the RPC rejects. `moderator_users` currently has zero rows. No permission was broadened or changed.

### Exact 24-hour Edge API status sample

For 2026-11-29 19:44 UTC through 2026-11-30 19:44 UTC:

| HTTP status | Events |
|---|---:|
| 200 | 2,444 |
| 201 | 2 |
| 204 | 7 |
| 304 | 42 |
| 409 | 3 |
| 5xx | 0 |

All three 409 responses were POSTs to `/rest/v1/qulup_business_campaign_events`. Their exact SQLSTATE/event payload was not established; duplicate/idempotent analytics writes remain a hypothesis, not a confirmed failure. The log window is not an uptime measurement.

### Advisor and deployment boundary

- Security advisor: 3 RLS-enabled/no-policy tables (INFO), 35 authenticated-callable SECURITY DEFINER functions (WARN), and leaked-password protection disabled (WARN).
- Performance advisor: 54 multiple-permissive-policy findings (WARN) and 58 unused-index findings (INFO).
- The three no-policy tables are `qulup_game_questions`, `qulup_game_reward_rules` and `qulup_game_sessions`. These and the SECURITY DEFINER functions require per-object intent review; no bulk policy/function/index change is justified.
- The current Main commit has no combined status checks reported by the connector. The previous audit's unprotected-Main finding remains the last known governance state; branch-protection/ruleset metadata was not re-read in this snapshot.
- The `qulani.netlify.app` external probe failed DNS resolution in this runtime and the web reader could not access the URL. Production uptime, Netlify deployment SHA and production smoke-test are therefore **unknown / not verified**, not healthy by assumption.

No production DB write, migration, Auth/Storage change, role, points/balance, credential or deployment change was performed.

### Updated severity

- **P0:** none observed in the sampled Edge API status codes; this does not prove absence of all critical faults.
- **P1:** K1 is still not integrated/deployed from the user-designated source; production availability and deployment SHA remain unverified.
- **P2:** moderator UI/server guard mismatch; 3 event-endpoint 409s with cause not proven; floating Supabase JS CDN version; security/performance advisor findings requiring individual review.

**Next:** complete authenticated staging acceptance for PR #8 using admin, partner, moderator and ordinary-user accounts; verify partner task and challenge cards at desktop/mobile sizes; decide the intended moderator review authority before changing either UI or RPC; verify Netlify deployment and production smoke test through an authorized deployment account. Keep the K1 patch candidate separate until those gates pass.


## 8. Reproducible issue records and acceptance gates

### QULUP-PARITY-001 — partner task submission parity

- **Severity:** P1 for the intended shared task-completion flow; not a data-loss/security finding.
- **Baseline:** exact K1 SHA above.
- **Reproduction:** (1) create one task through the QULUP admin task path; (2) create one `campaign_type='task'` record through the partner business campaign path; (3) sign in as an ordinary user and open the shared task page; (4) compare card structure, outbound target, start tracking, submission/receipt affordance and completion state. Repeat with a partner challenge, whose K1 card already exposes `qOpenBusinessSubmission(campaignId)`.
- **Observed from K1 source:** partner task card has the shared card layout and outbound target/start tracking, but no in-app completion CTA; partner challenge card already calls the existing business-campaign submission flow. The two data sources remain `tasks/submissions` and `qulup_business_campaigns/qulup_business_campaign_submissions`; no claim is made that they are unified.
- **Candidate:** PR #8 adds the task CTA using the existing submission path. It is a separate generated candidate, not the K1 file, Main, staging or production.
- **Tests:** patcher unit tests 8/8 pass; K1 inline JS syntax 12/12 pass. Authenticated user/partner/admin browser E2E and a controlled staging submission/review test are not yet run.
- **Deployment:** none verified; deploy SHA and smoke test unknown.

### QULUP-AUTHZ-002 — moderator review UI/server mismatch

- **Severity:** P2; current `moderator_users` row count is zero, so no active moderator account was observed in this snapshot.
- **Reproduction:** (1) use a test identity with a `moderator_users` row but without an `admin_users` row and without JWT `role='admin'`; (2) open the campaign-submission review UI; (3) inspect the rendered approve/reject controls; (4) invoke the existing review action and record the RPC response. Do this only in isolated staging with synthetic data.
- **Expected:** the UI should not expose an action that the server rejects, or the server permission contract should explicitly include moderators after an approved policy decision.
- **Observed from source/schema:** K1 client guard allows `qAdminStatus === 'moderator'`; `qulup_business_review_submission` delegates to `qulup_business_is_superadmin()`, which accepts JWT admin role or `admin_users` membership, not moderator membership. The RPC locks the pending submission and performs the review/point-ledger write transactionally.
- **Root cause:** client and database role predicates are not equivalent.
- **Change:** none. Do not broaden the RPC or silently remove moderator authority until the intended product permission is established; keep the UI/RPC mismatch visible and test both paths.
- **Tests:** read-only function/policy inspection only; no moderator identity, RPC write or point award was attempted.

### QULUP-TELEMETRY-003 — event endpoint HTTP 409

- **Severity:** P2 investigation; not yet a confirmed user-facing defect.
- **Reproduction status:** the 24-hour aggregate shows 3 POST 409 responses to `qulup_business_campaign_events`, but exact SQLSTATE, event payload and request identity were not available. No deterministic reproduction was attempted because the event contents are not yet proven to be idempotent duplicates.
- **Hypothesis:** the unique `(campaign_id, user_id, event_type)` index may reject repeated view/start events. This remains a hypothesis, not a confirmed root cause.
- **Next:** inspect only redacted aggregate SQLSTATE/event-type metadata in staging, then add idempotent conflict handling if the product contract confirms repeated tracking events should be no-ops. Do not drop the unique index.



## 8. Run136 telemetry and advisor re-read — 2026-11-30 23:44 Asia/Tbilisi

A later scheduled read-only run obtained a fresh 24-hour Edge API sample after the Run135 log-query endpoint had failed. This replaces the "telemetry unavailable" statement above for the later Run136 window only:

- HTTP 200: 2,444
- HTTP 201: 2
- HTTP 204: 7
- HTTP 304: 42
- HTTP 409: 3
- HTTP 5xx: 0 observed

All three 409 events were POSTs to `qulup_business_campaign_events`; the precise conflict/duplicate cause was not established. Do not treat 0 observed 5xx in this sample as a guarantee of continuous uptime.

The Run136 Security Advisor read reported 35 authenticated SECURITY DEFINER warnings, 54 multiple-permissive-policy warnings, 58 unused-index warnings, 3 RLS/no-policy INFO items and a leaked-password-protection warning. These counts are advisor findings, not proof that every listed object is exploitable. The direct Run135 policy inspection independently confirmed overlapping permissive policies on `public.tasks` (2 SELECT, 3 INSERT, 3 UPDATE, 4 DELETE) using several admin helper functions. No bulk policy/index changes were made.

The Run136 audit did not re-read repository branch protection; the last known Main protection state remains historical and unverified in this snapshot. Production uptime and Netlify deployment SHA remain unknown. No production database or deployment writes were performed.


## 9. NEXORA/QULUP integration read-only check — Run135

K1 contains no `NEXORA`/ `nexora` references in its HTML/JavaScript. In the exact QULUP development project, the generic game schema exists, but `qulup_games` contains only one active entry: `qulup-level`. Aggregate game-table counts are 61 sessions, 49 results, 1 progress row, 0 reward rules and 0 reward grants. The public schema has generic quiz/achievement RPCs, but no NEXORA-named tables/functions; there are 0 deployed Edge Functions.

**P2 integration-evidence gap:** this does not prove that no external NEXORA service exists, but the current K1 frontend and CoolANProject registry do not demonstrate a NEXORA game registration, reward-rule mapping or end-to-end QULUP points/progress flow. Do not create a game row, reward rule or ledger entry without the authoritative NEXORA game identifier, signed event contract, idempotency key semantics and approved points mapping. Next acceptance test: NEXORA session → signed/validated QULUP event → exactly-once progress/reward grant → points ledger → player-visible balance/history, with replay and duplicate-event tests.


## 10. Task/challenge parity deep static audit — Run137

The latest owner-designated K1 file was inspected for the public task/challenge render paths. This is a static source audit; authenticated browser acceptance remains blocked by the Supabase CDN resolution issue.

### Tasks — confirmed functional mismatch

- Standard administrator tasks are loaded into the shared task feed and rendered by `taskCard()`; the card uses the standard task detail/submission path (`openTask()` / `submitTask()`).
- Partner tasks are loaded separately from `qulup_business_campaigns` by `qLoadBusinessCampaigns()` and rendered in a separate `qBusinessCampaignSection` by `renderBusinessTaskCard()`.
- The partner task card uses the same broad `task-card` CSS family, but its CTA only opens `target_url` (or is disabled when no URL exists). It does not expose the business-campaign proof-submission flow.
- The same K1 file contains `qOpenBusinessSubmission()` and `qSubmitBusinessCampaign()`, which can submit a campaign proof and preserve admin approval before reward. These functions are wired to partner challenge cards, not partner task cards.

**P1 functional gap:** a partner task can be visible but K1 provides no in-app completion/proof submission action. The campaign submission backend exists, but the task card does not expose it. The task is also in a separate section rather than the same normalized shared-task feed. No points, approval or RLS logic was changed.

### Challenges — separate source models and render paths

- Administrator-created challenges are managed from `qulup_challenges` through admin-only K1 functions (`qLoadAdminChallenges()`, `qSaveAdminChallenge()` and related controls).
- The exact CoolANProject has 11 active rows in `qulup_challenges`; the table has active, target and reward fields. Read-only inspection found two SELECT/ALL policy entries; no row content or creator PII was read.
- Partner challenges are loaded from `qulup_business_campaigns` and rendered by `renderChallengeCard()` inside the separate `qBusinessChallengeSection`.
- K1 contains no public loader for `qulup_challenges`; the occurrences are confined to admin-management code. The public challenge area also contains a top-performances list, which is not a renderer for those 11 admin challenge rows.
- The project currently has one active partner challenge campaign; the admin challenge table has 11 active rows.

**P1 visibility/integration gap:** K1 does not demonstrate that administrator-created `qulup_challenges` are published to the same public challenge surface as partner campaign challenges. Partner and admin challenges have different source models and renderers. This is a source-level finding; live user-visible absence still needs authenticated browser confirmation.

### Safe next implementation boundary

Before changing code, preserve distinct challenge semantics and reward rules. A safe candidate should introduce a shared presentation adapter only after defining explicit mappings for title, description, cover image, period, reward units and CTA. Admin challenge participation and partner proof submission must remain separate actions. For partner tasks, expose the existing campaign submission flow only if campaign-type policy confirms that task campaigns accept proof submissions; preserve pending/approved duplicate checks and admin approval. Add regression cases for admin task, partner task, admin challenge and partner challenge across user/admin/partner roles and desktop/mobile.

No production data, points logic, permissions or schema were changed.

## 11. Candidate v4b and submission-state race mitigation — Run137

The Draft [PR #8](https://github.com/maisuradzee/qulani-/pull/8) now includes a second-stage, hash-pinned patcher from reviewed candidate v3 to candidate v4b. It awaits the current user's business-campaign submission list before the campaign query and card rendering, so pending/approved submissions are available before the partner-task submit CTA appears.

- Candidate v4b SHA-256: 9bc322e9380197d35773b3a36927d8a8a1d207248f6583586daa4d09742be27e
- K1-to-v3 patcher tests: 8/8; v3-to-v4b race-guard tests: 5/5; inline JavaScript syntax: 13/13
- The current PR #8 head is 273f1f16069d95c1d6ccebf270769eabc1a36eb1. The earlier CI run 46507429804 passed but executed only the original patcher test file. The workflow was updated to run both suites, and exact-head run 46507574017 passed all 13 tests.
- The candidate v4b Chromium screenshot smoke timed out; no v4b desktop/mobile visual acceptance is claimed. Earlier v3 smoke results do not transfer automatically.
- The submissions table has no unique (user_id, campaign_id) or partial pending/approved index. The new await is client-side race mitigation only; it does not guarantee exactly-once behavior under fetch failure or concurrent requests. No database migration was applied.
- No authenticated browser flow, production deployment or live smoke test was performed.


## 12. Run137 Supabase telemetry snapshot

A fresh read-only 24-hour Edge log aggregate from the exact QULUP CoolANProject returned 2,921 events: 2,862 HTTP 200, 2×201, 7×204, 47×304 and 3×409; no 5xx status was present in this sample. All three 409s were POSTs to `/rest/v1/qulup_business_campaign_events`. Their cause is still unproven; do not label them duplicate-event conflicts without request/DB evidence. The Supabase project health readback was `ACTIVE_HEALTHY`, but this is not the Workers.dev application's uptime or deployment identity. Worker uptime/deploy SHA remain unverified.
