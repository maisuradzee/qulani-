# NOEMA / QULUP engineering monitor — 30 November 2026, run 11

## Executive status

This is a source-level and repository-level audit. It is **not** a production uptime certificate or a signed-in end-to-end acceptance report.

- Confirmed QULUP GitHub repository: [maisuradzee/qulani-](https://github.com/maisuradzee/qulani-).
- Audited Main: `3a2657addbd63d14f236a2c75e6f31eb18de2625`.
- The repository's Main is an older frontend snapshot; the V90 desktop release candidate remains a separate Library artifact and is not on GitHub Main.
- A concrete partner task/challenge card markup mismatch was reproduced statically in the V90 candidate. A copy-only patcher and regression tests were added on a new branch.
- Production Worker uptime, live database state and visual/browser E2E remain unverified.

## Repository, PR and CI state

### Main branch

- `main` SHA: `3a2657addbd63d14f236a2c75e6f31eb18de2625`.
- `main/index.html` blob: `ac633c2ebc578c2ec57644979327adf3c025014b`; 610,189 characters.
- GitHub branch metadata reports `protected=false`; repository rulesets list is empty.
- No GitHub Actions workflow runs were returned for this repository before the parity workflow was added.
- No open GitHub Issues were returned.

### Existing pull requests

| PR | State | Head | Review/check state | Decision |
|---|---|---|---|---|
| #1 — release hardening | Draft/open | `d735c11f7f369e0df48251303331c2b22a45b73c` | No submitted reviews; no GitHub status checks or Actions runs | Hold |
| #2 — task-create diagnostics | Draft/open | `08c84af3e95ff17b3628be3f85535464abdb23e0` | No submitted reviews; no GitHub status checks or Actions runs | Hold pending signed-in browser attempt |
| #3 — engineering baseline audit | Draft/open | `1e99a4b6fe5e41595f74e212e41e5eec9ec9666a` | No submitted reviews; Cloudflare Preview Build failed | Hold |

All three PRs were reported mergeable by GitHub at the read time, but they are drafts and have no required checks or approvals. Mergeability alone is not release evidence.

PR #3's Cloudflare bot reported a failed preview for commit `1e99a4b` (build ID `c59cb206-7c49-4194-9d22-1ce0945a859c`). The authenticated Cloudflare build log and configured build/deploy commands were not available, so the first failing log line and root cause remain unknown. Do not invent a Wrangler config or deploy command.

## Frontend source evidence

### Main versus V90 candidate

The Main HTML static scan found:

- 237 ID attributes;
- duplicate IDs: `taskNote` and `receiptFile`;
- 7 non-empty inline JavaScript blocks;
- no `qulup_business_campaigns` or branded-challenge implementation in that Main file.

The Library V90 candidate was independently materialized and checked:

- filename: `QULUP_V90_Desktop_Release_Candidate(3).html`;
- bytes: 8,472,374;
- SHA-256: `5491667eb05e6b79fad78c0f1e1f5d99a42422ef1bf21095191f1936eb0db7d8`;
- 412 IDs, zero duplicates;
- 12 non-empty inline JavaScript blocks; all 12 passed `node --check`;
- no Service Role literal, `sb_secret_` token or private-key PEM block was found;
- the source contains the verified QULUP Supabase project reference `qnqncedovahezxfnlueh`;
- no NEXORA integration reference was found. The existing integration handoff correctly keeps the local NEXORA prototypes separate from production QULUP points/ledger.

These checks are static. They do not establish a successful browser session, role permissions or production deployment.

### Responsive and accessibility-oriented static scan

- 164 CSS media queries were found, including narrow breakpoints from 360px upward and desktop/tablet breakpoints; this proves responsive rules exist, not that every viewport renders correctly.
- All 8 static `img` elements have an `alt` attribute.
- All 59 static `input` elements have IDs; 72 labels have explicit `for` attributes and none points to a missing ID.
- 34 static buttons omit an explicit `type`, but the parsed static markup places them outside forms; no implicit in-form submit was found in this scan.
- 235 inline event-handler attributes exist. A strict Content Security Policy must account for these or they must be refactored; do not deploy a blocking `script-src` policy without testing the existing inline handlers.
- No `eval()`, `new Function()` or `document.write()` call was found in the static source scan.

### Confirmed partner task/challenge presentation mismatch

In V90, the common campaign loader reads active `qulup_business_campaigns` rows and separates `campaign_type='task'` from `campaign_type='challenge'`. Both types pass through the same `renderCard` function.

The existing renderer returns an outer `.task-card`, but its internal structure differs from the ordinary task renderer:

- ordinary task cards use `.task-image`, `.points-badge`, `.task-content` and `.blue-btn`;
- partner campaign cards place the image directly inside `.task-card`, omit the shared image/content wrappers and use `.btn` / `.btn-outline` actions.

This is a verified DOM-structure mismatch and a plausible cause of the reported visual inconsistency. Pixel-level rendering was not verified in a browser.

### Safe parity patch prepared

The new patcher replaces exactly one partner campaign renderer and uses the same structural card classes as ordinary tasks. It applies to both partner tasks and branded challenges because both use that renderer.

The patch preserves:

- the existing active-campaign query and task/challenge filters;
- the HTTPS-only target URL guard;
- `qTrackBusinessCampaignStart`;
- `qOpenBusinessSubmission`;
- reward display values and end-date display;
- all balance, points-ledger, authorization and database behavior.

The patcher is copy-only: it refuses to overwrite the input file, can enforce an expected source SHA-256, and fails closed if the renderer is missing or ambiguous.

Actual V90 candidate patch test:

- input SHA-256: `5491667eb05e6b79fad78c0f1e1f5d99a42422ef1bf21095191f1936eb0db7d8`;
- output SHA-256: `aba01b28a937d15b04697b602b26438afd57a7c8b89c4897faf3caffc174f852`;
- exactly one renderer replaced;
- 412 IDs remain unique;
- all 12 non-empty inline scripts still pass `node --check`;
- a Node renderer smoke test passed for partner task, branded challenge, allowed HTTPS link and rejection of a `javascript:` target.

The patched candidate is not deployed and is not a replacement for the current Main file. A headless Chromium load timed out in this environment, so no visual screenshot or browser E2E pass is claimed.

## Role and flow static audit

The V90 source contains the following intended flow boundaries:

- Public campaign listing is limited to `status='active'`; the loader splits `campaign_type='task'` into the shared Tasks page and `campaign_type='challenge'` into the Challenges page.
- The embedded business portal receives the parent QULUP session/context through `qGetBusinessContext`. Its static `qBusinessInit` gate requires a user, client and one of `admin`, `moderator` or `business_manager`; it then checks for a current Supabase session before loading the workspace.
- Partner campaign create/edit uses `saveCampaignFromModal`, writes new campaigns as `draft`, keeps task reward points and challenge prize descriptions as separate fields, and does not directly credit user balances.
- Administrator-only code creates business profiles, assigns/removes managers, changes campaign status and reviews submissions. The public campaign loader refreshes after status changes.
- Challenge submission requires a signed-in QULUP user and uses the dedicated submission flow.

These are static code-path observations only. They do not prove that live RLS policies enforce the same boundaries, that a business manager is restricted to exactly one assigned company, or that the production database contains the expected migrations. Those checks remain blocked by the unavailable read-only Supabase connection.

Additional static evidence from the V90 flow:

- Partner challenge proof submission accepts JPG/PNG/WEBP up to 10 MiB, stores the object under the authenticated user's UUID prefix, and removes the uploaded object if the submission INSERT fails.
- Review actions are gated to `admin` / `moderator` in the client and call the server-side `qulup_business_review_submission` RPC for approval/rejection. No direct client-side write to a points-ledger or balance table was found in the campaign-review path.
- The campaign editor saves new/edited partner campaigns as `draft`; it does not activate them or credit points.
- The PR #1 SQL handoff describes atomic submit-event logging and duplicate-submission controls, but those database guarantees remain unverified live until the existing CoolANProject RLS/functions can be read.

This is static source evidence only; the server-side RPC and Storage policies were not executed or inspected against the live project.

## Task creation and campaign workflow

PR #2 adds stage-specific diagnostics for the administrator task-create flow and correctly distinguishes a successful INSERT from a later list-refresh failure. It remains a draft pending one real signed-in post-deploy attempt.

Static review also shows that the task image is uploaded before the `tasks` INSERT. If the upload succeeds and the INSERT then fails, the current catch path does not visibly remove the unlinked upload. This is a potential orphan-file cleanup gap; it is not yet reproduced against Storage and should be addressed with an isolated upload/delete test before changing the handler.

The V90 campaign flow has separate business campaign submission/review behavior. The PR #1 handoff describes database-side owner checks, participant-cap locking, duplicate-submission prevention and atomic submit-event logging. Those are claims in the repository's handoff, not a live re-verification in this run.

## Supabase and production monitoring

The repository handoff identifies the QULUP project as **CoolANProject** with reference `qnqncedovahezxfnlueh`, under the existing `l.maisuradze` account. No other Supabase project was selected.

The read-only Supabase management connection returned an internal error during this run. Therefore this run did not independently read live project health, tables, migration history, RLS policies, Edge Functions, logs or advisors. No SQL, migration, Storage, Auth or production-data write was attempted.

The public Worker URL supplied earlier could not be fetched from this runtime: web retrieval was inaccessible and the container encountered DNS resolution failure. This is a monitoring-path limitation, not proof of a production outage. Uptime and served deployment SHA remain unknown.

## QULUP status and severity

- **Uptime/health:** not measured; production Worker response and served SHA unavailable.
- **P0 confirmed:** none.
- **P1:** V90 is not synchronized to GitHub Main; the partner task/challenge card structure mismatch exists in the V90 candidate; Cloudflare preview build failure remains unexplained; signed-in role/browser acceptance and payment/hosting/Auth release blockers remain open.
- **P2:** duplicate `taskNote` and `receiptFile` IDs remain in the older Main HTML; potential orphan upload if a task INSERT fails after successful image upload.
- **Core flows:** static source inspection only; registration, OAuth, password recovery, admin/partner/customer task flows, challenge submissions and proof upload were not exercised against live accounts.
- **Desktop/mobile:** responsive CSS rules and static labels are present; visual responsive acceptance is not complete.
- **NEXORA:** not integrated into this V90 candidate. Keep demo balances local-only; do not credit QULUP points from client-reported wins.

## Changes in this branch

- `scripts/patch_qulup_v90_campaign_card_parity.py`
- `tests/fixtures/qulup_v90_campaign_renderer_before.html`
- `tests/test_qulup_v90_campaign_card_parity.py`
- `.github/workflows/qulup-parity-check.yml`
- this monitoring report

Local regression suite: 5/5 tests passed. The full candidate was patched locally and rechecked; no production or Supabase writes were performed.

## Required next steps

1. Obtain the first failing Cloudflare build log line plus the configured build/deploy command and output mode from the authenticated dashboard.
2. Use the V90 source hash as the release input; keep it separate from Main until signed-in browser acceptance is complete.
3. Run customer, partner and administrator flows at desktop and mobile widths, including partner task/challenge listing, proof submission, duplicate prevention, review and history.
4. Test failed upload/INSERT cleanup and verify no orphaned object remains.
5. Re-read CoolANProject health, migration history, tables, RLS and advisors when the authorized read-only connection is available.
6. Obtain owner/admin review and configure PR-only Main protection plus required checks before merging release work.
7. Keep NEXORA production integration deferred until server-authoritative sessions and atomic/idempotent ledger transactions are implemented and reviewed.

No production deploy, database migration, policy change, balance change, destructive operation or secret change was performed.
