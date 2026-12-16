# QULUP K1 — partner-task submission parity audit

**Snapshot:** 2026-11-30 23:16 Asia/Tbilisi  
**User-designated baseline:** `Qulup_challenge_card_visual_parity_v6.html` (K1)  
**Baseline SHA-256:** `6a32833892c25cc785e8d290dda751903b451a68cb80da3444beeebeb1d9d419`  
**Baseline size:** 8,487,111 bytes  
**Repository Main at audit:** `25475b4df9bdaee300b67bd8887d24fab46b4eab`

The K1 HTML itself is not copied into this public repository. The patcher is pinned to the supplied file hash and writes a separate candidate; it refuses a changed baseline, ambiguous anchors, repeat application, missing reviewed anchors, or an existing output path.

## Confirmed frontend gap

K1's `qLoadBusinessCampaigns` reads active rows from `qulup_business_campaigns` and separates `campaign_type='task'` from `campaign_type='challenge'`.

- Partner task cards use the shared `.task-card` anatomy and retain the external `target_url` detail link and start-event tracking.
- The task renderer has no in-app completion/submission action.
- Partner challenge cards already expose `qOpenBusinessSubmission(campaignId)`.
- The shared submission function accepts a campaign ID without restricting the campaign type. It blocks a second pending/approved submission, accepts a JPEG/PNG/WEBP proof image up to 10 MB or a text description, and inserts a pending row into `qulup_business_campaign_submissions`.

This is a real functional asymmetry: the partner task is discoverable, but its card does not expose the existing in-app evidence-submission path. The same K1 document also contained one visible literal `\\n` text node between two style blocks, which rendered at the bottom of the public shell.

## Targeted candidate change

The K1-only patcher adds a **“შესრულების გაგზავნა”** button to the partner-task card and routes it through the existing `qOpenBusinessSubmission` flow. It preserves the existing external details link and tracking, card structure, challenge flow, campaign schema, review RPC, points ledger, roles and business rules. It also removes the single visible literal `\\n` text node without changing adjacent style rules.

A second-stage candidate v4b adds a loading barrier inside `qLoadBusinessCampaigns()`: it awaits `qLoadMyBusinessSubmissions()` before the campaign query and card rendering. This reduces the page-load race in which the task CTA could appear before the existing pending/approved duplicate check had loaded. The submission-history function catches fetch errors rather than returning a success flag, and the database has no unique `(user_id, campaign_id)` or partial pending/approved constraint. Therefore this is a client-side race mitigation, not a server-side exactly-once guarantee. A non-destructive partial unique index is a separate migration proposal; it was not applied.

The existing database contract was checked read-only:

- The insert RLS policy requires the authenticated user to submit only for themselves, with `pending` status, no review/award fields set, and an active non-expired campaign.
- `qulup_business_review_submission` is `SECURITY DEFINER`, has an empty `search_path`, and explicitly requires `qulup_business_is_superadmin()`.
- The review RPC awards the campaign's points only after an administrator approves the submission.
- No migration, policy, role, balance or points change is included in this patch.

This improves the user-facing completion path while retaining the existing B2B campaign submission and approval model. It does **not** unify business campaigns with the separate standard `tasks/submissions` tables.

## Local reproduction and static checks

| Check | Result |
|---|---:|
| Fail-closed K1-to-v3 patcher tests | 8/8 passed |
| Candidate-v3-to-v4b race-guard patcher tests | 5/5 passed |
| Inline JavaScript syntax checks (Node) | 13/13 passed |
| HTML IDs | 416, all unique |
| Forms | 11 |
| Inputs / textareas / selects | 59 / 7 / 10 |
| Images with alt attributes | 8/8 |
| Explicit label targets resolving to IDs | 72/72 |
| `target="_blank"` links missing `noopener` | 0 |
| Raw CSS media-query occurrences | 170 |
| Candidate size delta | +601 bytes |

**Candidate v3 SHA-256:** `1f713cf032cefb5269455efa0d9f417231222322e89301a71b8e5cca16f95acd`  
**Candidate v4b SHA-256:** `9bc322e9380197d35773b3a36927d8a8a1d207248f6583586daa4d09742be27e`  
**Candidate v4b size:** 8,487,916 bytes (+805 bytes vs K1).

The v3 candidate was generated locally from the exact K1 file. The v4b candidate was generated from the hash-pinned v3 candidate by the second-stage patcher. It is a review candidate, not a deployed or authenticated-user-accepted build. Candidate v4b passed 13/13 inline JavaScript syntax checks and the five new race-guard patcher tests. A new Chromium screenshot smoke attempt for v4b timed out in this sandbox; therefore v4b desktop/mobile visual acceptance is not claimed. The earlier v3 network-isolated smoke showed no horizontal overflow at 1440×1000 and 390×844, but that result does not automatically transfer to v4b. Supabase CDN resolution remains unavailable in this sandbox; no authenticated flow, campaign-card rendering, production uptime or production smoke test was performed.

## Read-only CoolANProject snapshot

The QULUP development project was re-identified by exact project name under the existing QULUP account before any query. It reported `ACTIVE_HEALTHY`.

- Public schema: 56 tables; RLS enabled on 56/56.
- Applied migrations: 13.
- Supabase Edge Functions: 0.
- Business campaigns: one active task and one active challenge; neither active row was expired at the snapshot.
- Business campaign submissions: one rejected task submission; no pending/approved submission and no challenge submission.
- Campaign events: 8 views, 1 start, 1 submit (10 rows total).
- Last 24-hour edge logs: 2,485 events — 2,431 HTTP 200, 42 HTTP 304, 7 HTTP 204, 3 HTTP 409 and 2 HTTP 201. All three 409 responses were POSTs to `/rest/v1/qulup_business_campaign_events`; the exact conflict cause was not established. No 5xx response appeared in this sampled edge-log window.
- Supabase checks: 35 authenticated-executable SECURITY DEFINER warnings, 54 multiple-permissive-policy warnings, and leaked-password protection disabled. These require per-function/per-policy review; this patch changes none of them.

The snapshot contains aggregate counts only; no user IDs, proof paths, campaign titles or personal data are recorded.

## Open findings and limits

- **P1 — partner-task completion affordance:** confirmed missing on K1 Main. Candidate v3/v4b adds the existing campaign submission CTA; PR remains Draft and undeployed pending authenticated browser acceptance.
- **P2 — submission duplicate integrity:** the submissions table has no unique constraint on `(user_id, campaign_id)`; current pending/approved duplicate protection is client-side. Candidate v4b awaits the current user's submission list before rendering, but fetch failure and concurrent submissions remain residual risks. A server-side partial unique index should be proposed only after duplicate audit and migration review.
- **P2 — moderator review mismatch:** the K1 review handler permits `admin` or `moderator`, but the submissions loader is admin-only and the database review RPC requires superadmin. No moderator membership row existed in the read-only snapshot. Do not change the role contract without an explicit product decision.
- **P2 — event conflicts:** three 409 event inserts in the sampled 24-hour log window remain unexplained; do not assume they are harmless duplicates without SQLSTATE/request-level evidence.
- **P2 — expiry visibility:** the frontend loads active campaigns without a client-side `ends_at` filter. The current snapshot had zero active expired campaigns, and RLS blocks expired submissions, but a stale active row could still be displayed.
- **Security follow-up:** review the SECURITY DEFINER and permissive-policy warnings individually; do not bulk-rewrite policies.
- **NEXORA:** the supplied K1 HTML contains no explicit NEXORA reference. The connected game integration is therefore not verified by this artifact or this read-only database snapshot.
- **Availability/deployment:** the Supabase project health was measured; Cloudflare Worker uptime, production deployment SHA and authenticated production flows were not verified. The worker URL was inaccessible to the current web probe.

## Safety and next gate

No production write, schema migration, role change, points change, secret change or deployment occurred. The patcher and tests are public, but the user-supplied K1 file remains outside the public repository.

Before merge/deploy: run the patched candidate in a browser for logged-out, logged-in, pending-submission and already-approved users; verify mobile and desktop card layout; submit one controlled staging proof; confirm admin approval credits the expected points exactly once; confirm rejection credits none; and re-check the event 409s. Until then, keep this PR as a draft.
