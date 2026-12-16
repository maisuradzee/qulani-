# QULUP

Production website: https://qulups.ge/

## Hosting and deployment

- Hosting: Cloudflare Workers with Static Assets (Worker name: `qulups`).
- Source repository: `maisuradzee/qulani-`.
- Production branch: `main`.
- Worker entry point: `_worker.js`.
- Static asset directory: repository root, bound as `ASSETS`.
- Canonical hostname: `qulups.ge` (HTTPS).
- Wrangler configuration: `wrangler.jsonc` is the deployment source of truth.
- Branch Preview command: `npx wrangler preview`; Production deployment remains branch-controlled and is not run from Preview branches.

The Worker must run before static assets so it can enforce the canonical host, add the accessibility runtime, and apply the cache policy to versioned assets. The Preview hostname exception is limited to this Worker account's branch Preview URLs and does not expose the stable `workers.dev` hostname as an alternate Production origin.

## Authentication

- Google OAuth, email confirmation and password-reset links return to `https://qulups.ge/`.
- Supabase Auth Site URL remains `https://qulups.ge`.
- Supabase Auth Redirect URLs must continue to include `https://qulups.ge/**`.
- Google OAuth provider's authorized redirect URI remains the Supabase callback URL shown in Supabase Authentication → Providers.

Do not change Supabase Auth settings as a performance shortcut. Preview authentication must be tested without weakening or replacing the Production redirect configuration.

## Secrets

Do not commit Supabase secret/service-role keys to this repository. Only the public browser key belongs in the HTML client.
