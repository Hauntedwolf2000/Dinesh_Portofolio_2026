# din0ksm2000.pages.dev front door

A one-file Cloudflare Pages project that serves the portfolio at
https://din0ksm2000.pages.dev by forwarding requests to the `dinesh-portfolio`
Worker through a service binding.

Redeploy (only needed if this folder changes):

    npx wrangler pages deploy --branch main

The portfolio itself is deployed from the repo root with `npm run deploy`.
