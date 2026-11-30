# QULUP / NOEMA Engineering Monitor — 2026-11-30

## Scope and evidence

This is a read-only baseline audit of the public GitHub repository `maisuradzee/qulani-` on 2026-11-30. It records only facts observed through the connected GitHub repository interface. It is not a live production health check.

- Repository: https://github.com/maisuradzee/qulani-
- Default branch: `main`
- Audited `main/index.html` blob: `ac633c2ebc578c2ec57644979327adf3c025014b`
- HTML size returned by GitHub: 610,189 characters
- Static scan: 237 ID attributes, 8 inline script blocks
- Duplicate IDs found: `taskNote`, `receiptFile`
- `package.json` was not found at repository root (GitHub contents API returned 404).
- README currently contains only a short automatic-deployment test description.

## Current open pull requests

### PR #1 — QULUP release hardening and audit (2026-11-26)
https://github.com/maisuradzee/qulani-/pull/1

- Draft PR; no review submissions were returned by the review endpoint at audit time.
- Its description records V90 release hardening, campaign submission security, Supabase RLS/function review and several outstanding launch blockers.
- The PR description explicitly says V90 is a separate local candidate and is not present in GitHub `main`.
- The release branch's `index.html` has the same blob SHA as `main`; this PR must not be treated as a deployed V90 frontend.
- The PR itself records no-go for public full commercial launch pending payment reconciliation, canonical domain/hosting/Auth redirects, commercial package approval, signed-in browser acceptance, remaining security configuration/review and controlled V90 synchronization.
- It also records that Cloudflare Preview Build's first failing log line and configured build/deploy commands remain unconfirmed. Do not invent build settings or deploy the candidate based only on assumptions.

### PR #2 — Fix QULUP task creation diagnostics and save-state handling
https://github.com/maisuradzee/qulani-/pull/2

- Draft PR; no review submissions were returned by the review endpoint at audit time.
- Its description records stage-specific task-create diagnostics and preservation of form state after failure.
- The PR description says the exact browser/network failure still needs one post-deploy attempt with the new stage-specific message.
- The PR must remain unmerged until its diff, CI and a real signed-in post-deploy task-creation attempt are checked.

## Findings from static HTML scan

1. The current `main/index.html` contains duplicate IDs `taskNote` and `receiptFile`. This is a concrete DOM correctness risk: `getElementById` and label/selector behavior may target only one matching element. Trace every occurrence and determine whether the duplicates are intentional before changing them.
2. The main HTML contains 8 inline script blocks. This scan did not execute them and does not establish browser compatibility or runtime correctness.
3. The static main HTML scan did not find the literal English token `challenge`. This is not proof that the product has no challenge feature; verify actual route names, UI labels, database schema and partner/admin data flows before drawing conclusions.
4. The main HTML includes partner/business-related code, but this static presence check does not verify role-based access, partner task visibility, or parity with admin-created tasks.
5. A live production uptime, auth flow, mobile rendering, Supabase policy state, Worker deployment SHA and task/challenge CRUD were not independently measured in this audit.

## Priority validation plan

- P0: confirm the currently served Worker revision and production availability using an authorized, reproducible health/smoke test.
- P1: reproduce task creation as admin and as partner; confirm upload, INSERT, list refresh, duplicate-submit protection and final visibility on the shared tasks page.
- P1: perform the same role matrix for challenges after identifying their actual implementation and schema.
- P1: compare V82+ desktop baseline and mobile layouts across customer, business-partner and admin roles.
- P1: complete signed-in browser acceptance for registration, Google OAuth, password recovery, role boundaries, proof upload and admin review.
- P1: resolve the release blockers recorded in PR #1 before any public commercial launch.
- P2: trace and safely resolve duplicate DOM IDs with regression tests.
- P2: verify the Cloudflare build configuration from the actual dashboard/logs; do not guess missing build files or commands.

## Safety boundaries

- No production database, Storage bucket, RLS policy, Auth setting, Cloudflare Worker or production data was changed by this audit.
- Do not expose credentials or commit secrets.
- Use only the verified QULUP Supabase project and its existing staging/development workflow. If project identity is uncertain, stop before any write.
- Keep V90 separate from the current live version until signed-in browser acceptance and owner-approved release steps are complete.
- Do not change QULUP business rules, balances, points, entitlements or game rules as part of UI cleanup.

## Monitoring record

Status: **baseline audit recorded; runtime health and production revision not verified**.

Next run must refresh repository, PR, CI and deployment state, then execute at least one reproducible QULUP check. Report measured values separately from unavailable telemetry.
