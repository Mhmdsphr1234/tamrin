# Deploying the web version (Cloudflare Workers, free plan)

The web version is the same build as the Android app, served as an installable PWA at
**<https://tamrin.lmnop.dpdns.org>**. There is no backend: data stays in the browser.

```
tamrin.lmnop.dpdns.org  ──►  Worker "tamrin"          app shell (dist/ minus images, embedded as a module, ~0.8 MB gzip)
                               │  /exercises/*, /voice/*  ──►  service binding  ──►  "tamrin-img-0" … "tamrin-img-9"
                                                                              (animations, frames and voice clips as binary Data modules, ~2.3 MB each)
```

Why shards: a free-plan Worker script may be at most 3 MB, and the animations and frames are ~20 MB (since 1.3.0; ~6 MB before),
plus ~4 MB of Persian voice clips (`/voice/fa/*`, since 1.4.0, served by the same shards; see [VOICE.md](VOICE.md)). Workers static assets would avoid this,
but their upload needs a separate upload JWT, which does not work with the API-token setup used here; so everything is
uploaded as plain Worker scripts with one API call each. `worker/build-site.mjs` balances the frames over the shards and fails
if one would get too big (then raise `SHARDS` and add `IMG<n>` bindings in `worker/wrangler.jsonc`). 1.3.0 raised it from 4 to 10.

## Deploy

```bash
npm ci && npm run build                 # web build -> dist/
node worker/build-site.mjs              # embed the app shell + split the frames into worker/shards/<n>/
cd worker && npm ci                     # wrangler is pinned in worker/package-lock.json
CLOUDFLARE_ACCOUNT_ID=<account id> CLOUDFLARE_API_TOKEN=<token: Workers Scripts Edit + Workers Routes/Custom Domains> \
  node deploy.mjs                       # deploys tamrin-img-0…9, then tamrin (custom domain tamrin.lmnop.dpdns.org)
```

`workers_dev` is off (workers.dev is filtered in Iran); the site is reachable only on the custom domain.

## Caching and offline

- `index.html`, `sw.js` and the manifest are served with `no-cache` + ETag; hashed `/assets/*` are immutable.
- The service worker precaches the app shell (~1.7 MB). Exercise animations and frames are cached the first time they are shown,
  voice clips the first time a workout uses them; *Settings → Data → Save all exercise images for offline use* fetches all of them
  once (~19 MB, plus ~4 MB of voice clips when the app is in Persian).
- New versions: the app shows **Reload** when a new build is ready.

## Security headers

Every response carries `worker/src/headers.ts`: strict CSP (`script-src 'self'`, no inline scripts/eval,
`connect-src 'self' https://api.github.com`, `frame-ancestors 'none'`), HSTS, `nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: no-referrer`, a restrictive `Permissions-Policy` (only screen wake lock), COOP/CORP `same-origin`.

```bash
curl -sI https://tamrin.lmnop.dpdns.org/ | grep -iE 'content-security|strict-transport|x-frame'
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' https://tamrin.lmnop.dpdns.org/exercises/oed/Pushups.webp
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' https://tamrin.lmnop.dpdns.org/voice/fa/n/r12.ogg
```
