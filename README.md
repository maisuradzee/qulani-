# QULUP

Production website: https://qulups.ge/

## Hosting and deployment
- Hosting: Cloudflare Pages
- Production branch: `main`
- Build command: none (static HTML)
- Build output directory: repository root (`/`)
- Entry page: `index.html`
- Canonical hostname: `qulups.ge` (HTTPS)
- Netlify is not used.

## Authentication
- Google OAuth, email confirmation and password-reset links return to `https://qulups.ge/`.
- Cloudflare Pages middleware permanently redirects alternate hostnames and HTTP requests to the canonical HTTPS domain before serving the app.
- Supabase Auth Site URL should be `https://qulups.ge`.
- Supabase Auth Redirect URLs should include `https://qulups.ge/**`.
- Google OAuth provider's authorized redirect URI should remain the Supabase callback URL shown in Supabase Authentication → Providers.

Do not commit Supabase secret/service-role keys to this repository. Only the public browser key belongs in the HTML client.
