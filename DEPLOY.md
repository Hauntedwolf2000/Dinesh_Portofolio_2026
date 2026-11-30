# Deploying to Cloudflare Workers

**Live site:** https://din0ksm2000.pages.dev

The portfolio runs as the `dinesh-portfolio` Worker, which has no public URL of its
own (`workers_dev: false`). A one-file Cloudflare Pages project, `din0ksm2000`
(in `cloudflare/pages-front/`), serves the free `din0ksm2000.pages.dev` address and
forwards every request to the Worker through a service binding.

The site runs on Cloudflare Workers through the OpenNext adapter (`@opennextjs/cloudflare`).
Content edited in the admin panel is saved to this GitHub repo, so the site reads its data
from GitHub at request time.

## 1. One-time setup

1. Sign in to Cloudflare from this folder:
   ```
   npx wrangler login
   ```
2. Create a `data` branch for admin edits, so saves and visitor analytics don't
   trigger a rebuild on `main`:
   ```
   git push origin main:data
   ```
3. Add these in **Cloudflare dashboard → Workers & Pages → dinesh-portfolio → Settings →
   Variables and Secrets** (type **Secret** for each), or with `npx wrangler secret put NAME`:

   | Name | Value |
   |---|---|
   | `ADMIN_EMAIL` | The only email allowed into `/admin` |
   | `JWT_SECRET` | 48+ random characters: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
   | `RESEND_API_KEY` | From https://resend.com/api-keys |
   | `RESEND_FROM` | Optional. e.g. `Portfolio <otp@yourdomain.com>` after verifying the domain in Resend |
   | `GITHUB_TOKEN` | Fine-grained token, **only** this repo, **Contents: Read and write** |
   | `GITHUB_REPO` | `Hauntedwolf2000/Dinesh_Portofolio_2026` |
   | `GITHUB_BRANCH` | `data` |
   | `NEXT_PUBLIC_OWNER_NAME`, `NEXT_PUBLIC_OWNER_EMAIL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GITHUB_URL`, `NEXT_PUBLIC_LINKEDIN_URL` | Public profile info (also set these in `.env.local` before building, since `NEXT_PUBLIC_*` values are baked in at build time) |

   **Resend's test sender** (`onboarding@resend.dev`, used when `RESEND_FROM` is empty)
   only delivers to the email address you signed up to Resend with. Either use that
   address as `ADMIN_EMAIL`, or verify your own domain in Resend and set `RESEND_FROM`.

## 2. Deploy

```
npm run deploy
```

To test the production build locally in the Workers runtime first:

```
npm run preview
```

Local secrets for `npm run preview` go in `.dev.vars`, and for `npm run dev` in
`.env.local` (both git-ignored; see `.dev.vars.example`).

## Limits to know

- Cloudflare rejects static files over 25 MB. Large files are listed in
  `public/.assetsignore` and linked from GitHub instead.
- Admin uploads: images up to 8 MB, PDFs/videos up to 20 MB.

## Security notes

- Admin login is passwordless: a 6-digit code is emailed to `ADMIN_EMAIL`. The code is
  stored only as a keyed hash in a short-lived, HttpOnly, SameSite=Strict cookie.
- Sessions last 8 hours. To sign out every session immediately, change `JWT_SECRET`.
- Rate limits use Cloudflare's Rate Limiting binding (see `wrangler.jsonc`).
- Visitor IPs are stored only as salted hashes, because the repo is public.
