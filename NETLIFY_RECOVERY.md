# Netlify recovery — Qulani

## What was fixed in the repository

- `netlify.toml` sets the publish directory to the repository root (`.`), where `index.html` already exists.
- `_headers` adds a compatibility-first Content Security Policy and baseline security headers.
- The application source file `index.html` was not modified.

## Important: the current error is “Site not found”

A Netlify-branded **“Site not found”** page is different from an ordinary missing-page 404. It generally means the requested Netlify subdomain is not currently assigned to an existing Netlify site. A repository commit cannot create or reclaim a Netlify site name by itself.

## Reattach or recreate the Netlify site

1. Sign in to Netlify using the account that owns the original site.
2. Check the Sites list and search for the existing site or a renamed site. If it exists, open it and check **Domain management** and **Deploys**.
3. If no site exists, choose **Add new project → Import an existing project → GitHub** and select `maisuradzee/qulani-`.
4. Select branch `main`. The repository's `netlify.toml` sets the publish directory to `.`; no build command is required for this static HTML site.
5. Deploy the site. In **Domain management**, assign `qulani.netlify.app` only if Netlify confirms that the name is available to this account. If it is already assigned elsewhere, use the site's currently assigned production domain or choose a new available site name.

## Post-deploy verification

- Open the production URL and confirm the page title is **ქულანი — ჯილდოები შენი აქტიურობისთვის**.
- Confirm the homepage returns HTTP 200 (not the Netlify error page).
- Check response headers for `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- Run Playwright smoke tests, axe-core, and Lighthouse again against the real application page.

## CSP compatibility note

The application currently uses inline scripts and styles and loads Supabase JS from jsDelivr. The initial CSP preserves that existing behavior with `'unsafe-inline'` while restricting script sources and network connections. A stricter nonce/hash-based script policy should be a separate refactor, tested against login, OAuth, uploads, and the admin portal before deployment.
