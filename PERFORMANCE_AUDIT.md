# QULUP Desktop Performance Audit

Date: 2026-12-16
Target: `https://qulups.ge/`
Repository: `maisuradzee/qulani-`
Baseline: `main` at the time of audit; existing QULUP K1 UI and business logic are protected.

## Static inspection baseline

- `index.html`: 8,458,137 bytes (8.46 MB), 9,182 lines.
- Inline `<style>` blocks: 6,924,254 characters across 75 blocks.
- Inline JavaScript: 604,253 characters across 13 executable blocks.
- Embedded WebP data URIs: 20 instances, approximately 6.8 MB decoded from base64 payloads.
- Two repeated embedded WebP payloads were detected (approximately 223 KB and 17.7 KB each).
- Largest individual embedded images: approximately 1.60 MB and 1.72 MB.
- A large CSS block near the end of the document is approximately 2.29 MB and contains embedded image data.
- Supabase JS is loaded from jsDelivr; the immediately following inline code depends on it, so adding `defer` to that CDN script without restructuring initialization would be unsafe.
- The page contains several large inline application scripts; script execution and long tasks need browser profiling before changing execution order.
- Existing image templates are mixed: some use `loading="lazy"`, others do not. Dynamic rendering paths must be preserved.
- Current `_headers` defines security headers and CSP, but no explicit cache policy for immutable static assets.

## Highest-priority optimization plan

### P0 — Establish repeatable measurements
Run at least three desktop Lighthouse/Chrome Performance recordings against the deployed canonical domain and record median:
- Performance score, FCP, LCP, Speed Index, TBT, CLS.
- Main-thread long tasks and scripting time.
- HTML transfer size, compression ratio, request waterfall and cache headers.
- LCP element and image decode/render costs.

Do not claim a score improvement until the same test profile is repeated after each change.

### P1 — Remove embedded image payloads from the HTML
- Extract the large WebP data URIs into versioned static assets.
- Replace repeated identical payloads with one shared asset.
- Add explicit dimensions/aspect ratios to prevent layout shifts.
- Keep the hero/LCP image eager and high priority; lazy-load below-the-fold images.
- Preserve image contents and visual appearance.

This is the largest known source-level opportunity: embedded image data currently inflates the HTML/CSS document by several megabytes and prevents independent caching of those image resources.

### P2 — Split and reduce CSS safely
- Move CSS into versioned external stylesheets, beginning with the large embedded-image styles.
- Consolidate duplicate/overlapping overrides only after visual regression checks.
- Keep critical above-the-fold styles available immediately.
- Apply `content-visibility: auto` only to confirmed off-screen sections after layout/interaction testing.

### P3 — JavaScript execution and responsiveness
- Profile the existing scripts before moving or deferring them.
- Split admin/business-only code from the public visitor path where safe.
- Lazy-initialize non-visible panels and expensive widgets.
- Avoid duplicate Supabase subscriptions/listeners and ensure teardown on view changes.
- Batch DOM updates and avoid repeated full-list rendering.
- Keep authentication, submissions, rewards, points, business portal, and admin flows unchanged.

### P4 — Delivery and caching
- Confirm the active production hosting/CDN before editing host-specific configuration.
- Enable Brotli (preferred) or gzip for HTML, CSS and JS.
- Use long-lived immutable caching for versioned assets; use revalidation for the HTML entry point.
- Verify HTTP/2 or HTTP/3 and correct content types.
- Preserve the canonical origin `https://qulups.ge/` and Supabase auth redirects.

## Safety constraints

- Do not replace the designated QULUP K1 baseline or alter its business rules.
- Do not change mobile-specific styling as part of this desktop pass.
- Do not change Supabase schema, RLS policies, authentication callbacks, or storage behavior as a performance shortcut.
- Do not add `defer` to the Supabase CDN script until dependent initialization is refactored and tested.
- Do not merge or deploy until visual, accessibility, authentication, task submission, business portal and admin regression checks pass.

## Verification status

This is a static source audit, not a Lighthouse result. No live desktop score, Core Web Vitals field data, production deployment verification, or authenticated browser regression test is asserted by this report. The live hosting provider must be confirmed before changing delivery configuration.


## Follow-up implementation pass — 2026-12-16

### Baseline distinction

The audit above measured the repository main/index.html (8,458,137 bytes). The owner-designated Library source of truth, Qulup_challenge_card_visual_parity_v6.html (QULUP K1), is a separate 8,487,111-byte artifact. The preview candidate below was generated from that exact K1 Library file; it has **not** been committed to this repository or deployed.

### K1 preview candidate v2

- Candidate index.html: 967,285 bytes, an 88.6% reduction against the 8,487,111-byte K1 source.
- 16 content-hashed WebP assets: 2,899,290 bytes total.
- Candidate HTML + all referenced static images: 3,866,575 bytes (package total, not a Lighthouse transfer measurement; not every image is necessarily fetched on first view).
- Removed two superseded hero images after checking the final cascade: one declaration is reset by a later background shorthand, and the other loses to a later !important hero declaration.
- Downsampled fixed-size logo/emblem images; preloaded the active above-the-fold hero background; lazy-loaded the partners mark and sign-in/sign-up modal wordmark; added image dimensions and async decoding hints.
- The candidate Worker retains the current canonical https://qulups.ge redirect and WCAG 2.2 AA runtime, and sets one-year immutable caching only for /assets/k1-<16 hex>.webp. HTML remains revalidated by normal static-asset defaults.

### Verification

- 0 duplicate IDs; 0 remaining inline Base64 image payloads.
- All 16 referenced assets exist.
- 127 CSS blocks parsed with 0 reported parse errors.
- 12 inline application JavaScript blocks pass node --check.
- Application script contents, inline onclick handlers, and form actions are unchanged.
- Worker passes node --check.
- No mobile-specific CSS declarations were changed.

### Not yet verified / release gates

- The repository _worker.js identifies Cloudflare Pages middleware using the ASSETS binding and canonical host qulups.ge; this establishes the repository deployment target, not current live deployment identity.
- The live domain could not be reached from the current execution runtime, and local browser navigation was blocked by its browser policy.
- No Lighthouse run, live Core Web Vitals, screenshot comparison of the running app, authenticated Supabase regression, Production deployment SHA, or real-user performance improvement is claimed.
- CSS and application JavaScript remain inline. Their locations are interleaved with body content and scripts, so splitting or deferring them is held until real-browser cascade, timing, and interaction tests are available.
- Keep this candidate in preview until desktop visual parity, sign-in/sign-up, task submission, rewards, Business Portal, admin, accessibility, and Supabase flows pass.
