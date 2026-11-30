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

The current GitHub Main `index.html` is blob `0caaac63d14382b24402da45173ff869c202d49d`, 611,139 characters / 2,750 lines. It does not contain the K1 V88 marker or the `qulup_business_campaigns` frontend path. The owner-supplied K1 artifact is approximately 8.38 MB / 8,138 lines and is not present in Main.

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

