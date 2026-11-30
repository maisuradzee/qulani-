# QULUP engineering monitor — Run12

**Snapshot:** 2026-11-30 21:36 Asia/Tbilisi  
**Repository:** \`maisuradzee/qulani-\`  
**Base Main:** \`3a2657addbd63d14f236a2c75e6f31eb18de2625\`  
**Scope:** read-only production/Supabase inspection plus copy-only V90 candidate validation. No production writes or deployment.

## Executive status

- The identified QULUP Supabase project, **CoolANProject**, reports \`ACTIVE_HEALTHY\` in \`eu-west-1\`, PostgreSQL 17.11.0.003.
- All 56 public tables returned by the project catalog have RLS enabled.
- Thirteen migrations are recorded; the latest is \`20261126143623\`.
- No Supabase Edge Functions are deployed. The current QULUP game path uses authenticated database RPCs.
- The production Worker endpoint could not be resolved by this runtime. Uptime and served revision are **unknown**, not confirmed down.
- GitHub \`main\` is still the older 610,189-character HTML snapshot, last committed 2026-10-20. It has duplicate IDs \`taskNote\` and \`receiptFile\`, 8 script tags and 56 media-query declarations. The V90 candidate remains a separate Library artifact and is not in GitHub \`main\`.
- PR #4 remains Draft/open. Its copy-only card-parity patcher was applied to the exact V90 candidate in a temporary local copy and independently rechecked. No production release was made.

## 1. Repository and release boundary

### Current GitHub baseline

- Main SHA: \`3a2657addbd63d14f236a2c75e6f31eb18de2625\`.
- Main branch metadata: \`protected=false\`.
- Main contains four root files; it has no package manifest, lockfile, Wrangler configuration or committed build/deploy workflow.
- Main HTML blob: \`ac633c2ebc578c2ec57644979327adf3c025014b\`.
- The V90 candidate is not committed to the repository. Its owner-held source SHA-256 is \`5491667eb05e6b79fad78c0f1e1f5d99a42422ef1bf21095191f1936eb0db7d8\` (8,472,374 bytes).

### Open pull requests

| PR | Scope | State |
|---|---|---|
| #1 | Release hardening / V90 / business security audit | Draft, open |
| #2 | Task-create diagnostics and save-state handling | Draft, open |
| #3 | NOEMA engineering baseline | Draft, open |
| #4 | Copy-only partner task/challenge card-parity patcher | Draft, open |

PR #4 exact head: \`20edc8d10c2be42d8b3b66d205549f7cdea06542\`. Its QULUP parity workflow run [46474509812](https://github.com/maisuradzee/qulani-/actions/runs/46474509812) completed successfully; its single job and all steps passed. The workflow exists on the PR branch, not on current Main. PR #4 is deliberately still Draft because a real browser acceptance pass and owner-approved release decision are not available.

## 2. Partner task and challenge parity

### Data-source distinction (read-only aggregate)

- \`public.tasks\`: 1 row; its \`partner_id\` is null.
- \`public.qulup_business_campaigns\`: 2 active rows — one \`task\` and one \`challenge\`.
- \`public.qulup_business_campaign_submissions\`: 1 row, currently \`rejected\`.
- \`public.qulup_business_campaign_events\`: 10 rows (8 view, 1 start, 1 submit).\n- public.qulup_business_profiles: 2 rows; public.qulup_business_subscriptions: 0 rows; public.qulup_business_payments: 1 row. Payment status/provider details were not read; no payment-gateway operation is verified.

Partner-authored campaigns are therefore stored separately from administrator-authored rows in \`tasks\`. The V90 common Tasks/Challenges view loads both sources; visual parity must not be confused with a shared database table or a change to reward/approval rules.

### Copy-only candidate reproduction

The exact PR #4 patcher was applied to the owner-held V90 candidate in a temporary output file. The source file was not modified and neither source nor output was committed.

| Check | Result |
|---|---|
| Source SHA-256 | \`5491667eb05e6b79fad78c0f1e1f5d99a42422ef1bf21095191f1936eb0db7d8\` |
| Patched-copy SHA-256 | \`aba01b28a937d15b04697b602b26438afd57a7c8b89c4897faf3caffc174f852\` |
| Renderer replacements | Exactly 1 |
| HTML IDs | 412 total, 412 unique, 0 duplicates |
| Inline JavaScript | 12/12 pass \`node --check\` |
| Renderer smoke | 2 cases passed: partner task and branded challenge |
| Safety smoke | HTTPS target accepted; \`javascript:\` target rejected; title/description HTML escaped |
| Visual browser acceptance | Not run: Chromium navigation is blocked by the managed runtime policy |

The replacement reuses the existing \`.task-card\`, \`.task-image\` and \`.task-content\` structure, while retaining the existing challenge submission callback, start tracking, reward values and HTTPS-only external link rule. This is a verified local candidate transformation, **not a deployed production fix**.

## 3. Supabase health, schema and security

Only the identified QULUP project **CoolANProject** was queried. No Asix, Ridge or other project was accessed.

### Health and activity

The project reports \`ACTIVE_HEALTHY\`. In the inspected 24-hour log window (2026-11-29 17:36:51Z to 2026-11-30 17:36:51Z):

| Log source | Events |
|---|---:|
| Edge API | 1,508 |
| PgBouncer | 123 |
| Auth | 51 |
| PostgreSQL | 25 |
| Storage | 17 |
| Auth audit | 4 |

The edge log aggregate contains 2 HTTP 409 responses and 0 HTTP 5xx responses. Both 409s target \`POST /rest/v1/qulup_business_campaign_events\`. The event table has a unique index on \`(campaign_id, user_id, event_type)\` for non-null users, while the V90 client uses ordinary inserts. This is consistent with a repeated view/start event colliding with the one-event-per-user uniqueness rule, but the Postgres log window did not expose a matching duplicate-key message; the precise cause is therefore **not confirmed**. No event or business data was changed.

The two 409s should be investigated before changing analytics semantics. A safe follow-up is to inspect the exact PostgREST error code and decide whether duplicate event attempts should be treated as idempotent rather than logged as warnings.

### RLS and advisors

- 56/56 public tables have RLS enabled.
- Health, Security and Performance advisor checks completed.
- Current advisor findings: 35 authenticated-executable SECURITY DEFINER functions; 54 multiple-permissive-policy warnings; 3 RLS-enabled/no-policy INFO findings; 58 unused-index INFO findings; leaked-password protection disabled.
- The three no-policy game tables are consistent with the current RPC-only access design: \`qulup_game_start_quiz\` and \`qulup_game_submit_quiz_answer\` are SECURITY DEFINER with empty \`search_path\`, executable by \`authenticated\` and not \`anon\`; \`qulup_game_update_achievements\` is not executable by either role.
- Business campaign INSERT is limited to an authorized manager/admin and an approved business profile; partner edits are limited to draft/pending-payment states. Submission INSERT is own-user, pending-only and tied to an active campaign. The review RPC locks a pending submission and checks the QULUP superadmin predicate before awarding ledger points.
- Leaked-password protection remains disabled. The existing release audit records that the connected organization is on the Free plan; no plan upgrade or Auth setting change was made.

### Role mismatch to resolve without changing permissions

The V90 client has a small inconsistency:

- \`qLoadBusinessAdminSubmissions()\` loads the moderation list only when \`qAdminStatus === 'admin'\`.
- \`qReviewBusinessCampaign()\` has a client guard that also accepts \`moderator\`.
- The server-side \`qulup_business_review_submission()\` accepts only \`qulup_business_is_superadmin()\`, which checks the admin JWT role or membership in \`admin_users\`; it does not grant moderator review.

The database remains the authority and no privilege was widened. This is a P2 UI/authorization-consistency issue. Keep review admin-only unless the owner explicitly changes the moderator permission model; if moderators are later approved, update the server predicate and client visibility together with tests.

## 4. NEXORA and game integration

The V90 candidate and current Main contain no NEXORA reference. The QULUP project has QULUP game tables and authenticated quiz RPCs, but no deployed Edge Functions and no verified NEXORA integration. NEXORA remains outside this release scope until a separately approved, server-authoritative integration contract exists.

## 5. Responsive UI, accessibility and browser limitations

The V90 candidate static scan reports 164 media-query declarations, 412 unique HTML IDs and 12 syntactically valid inline JavaScript blocks. The copy-only card renderer smoke passed. No browser screenshots, role-based visual E2E, mobile interaction or signed-in live-flow acceptance is claimed: the managed Chromium runtime rejected both local-file and localhost navigation with \`ERR_BLOCKED_BY_ADMINISTRATOR\`.

The current GitHub Main still has two duplicate IDs (\`taskNote\`, \`receiptFile\`) and is not the V90 candidate. The older Main and the candidate must not be treated as interchangeable baselines.

## 6. Severity and release decision

- **P0:** none observed in the inspected Supabase log window. This is not a guarantee that no incident exists outside the window.
- **P1:** Main is unprotected; V90 is not in Main or deployed; Worker uptime/revision is unverified; no successful signed-in browser acceptance; canonical domain/Auth redirects and payment gateway/reconciliation remain unresolved; leaked-password protection is disabled.
- **P2:** moderator/client/server review-role mismatch; two unconfirmed event-table 409 duplicates; overlapping RLS policies and SECURITY DEFINER advisor warnings need object-by-object review; current Main has two duplicate IDs; unused-index notices remain.
- **Release decision:** NO-GO for public full commercial launch. The card-parity patch is a candidate-only fix until owner acceptance, browser verification, preview deployment and production release gates are complete.

## 7. Actions taken and not taken

**Completed:** read-only repository/PR/CI audit; exact QULUP Supabase project read; schema/RLS/advisor/log inspection; copy-only V90 patch reproduction; Node syntax, unique-ID and renderer smoke tests.

**Not performed:** no Supabase SQL writes, migrations, Auth/Storage changes, points/balance/ledger changes, production data edits, secret changes, Worker deploy, domain/DNS change, production build or NEXORA integration.

## 8. Next steps

1. Obtain an authorized browser environment and run signed-in desktop/mobile acceptance for administrator, moderator, partner manager and customer roles.
2. Review the Cloudflare Preview Build's first failing log line and configure the preview from a known-good Wrangler project; do not guess build commands.
3. Keep V90 in a preview branch; promote only after visual acceptance and owner approval.
4. Decide whether moderators may review business campaign submissions; keep the current server-side admin-only rule until then.
5. Inspect the two event-table 409s' exact SQLSTATE and implement idempotent handling only if duplicate-key is confirmed.
6. Resolve payment gateway/reconciliation, canonical domain/Auth redirects, and the plan-dependent leaked-password protection decision.
7. Add Main branch protection and required checks before production source promotion.

**Safety:** this report contains aggregate counts and public engineering metadata only. No personal identifiers, respondent records, access tokens, service-role keys, private proofs or production data rows are included.
