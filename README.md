# Gathos web

One Next.js app in `landing/`, with one install, build and Vercel deployment.
It contains marketing at `/`, the dashboard at `/dashboard`, and the affiliate
portal at `/affiliate`. The existing Python backend remains a separate service.
The sibling `dashboard/` and `affiliate/` projects remain available for rollback;
this app does not import files or dependencies from either checkout.

## Development and validation

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:5173. For local backend development, set `BACKEND_URL`,
`CONTENT_API_URL`, and `NEXT_PUBLIC_API_URL` to its origin. Public marketing calls
use the public API origin with credentialed CORS. Pricing uses a read-only same-origin `/api/public/plans` endpoint that forwards
no browser credentials. Other public marketing calls use the API origin.
Dashboard and affiliate calls use their own same-origin BFF routes. No database, SMTP, storage, or OAuth secrets
belong in public environment variables.

```sh
npm run lint
npm run test:unit
npm run test:service-worker
npm run build
npm run test:integration
npm start
```

The HTTP integration test starts the production app and a fixture backend on
local ports. It checks all 78 original article URLs, metadata, 404/503 statuses,
previews, sitemap, legacy redirects, authentication boundaries, and affiliate
cookie forwarding without sending emails or creating real payments/accounts.
`npm start` serves the production build on port 5173. The same production server can be self-hosted; Vercel uses its native Next.js
deployment.

Marketing uses server-rendered Next Pages Router routes to preserve custom HTTP
statuses and content previews. Dashboard and affiliate use App Router route
groups with separate root layouts and styles. They are part of the same build.
Dashboard navigation applies `/dashboard` through shared wrappers rather than
a global Next `basePath`. Its BFF remains at `/dashboard/api/*`; the affiliate
BFF is at `/affiliate/api/affiliate/*`.

## SEO and content

The backend content database remains authoritative. Initial HTML contains the
article body, canonical URL, social metadata and JSON-LD. Public lists retain
pagination canonicals; renamed slugs redirect permanently. Missing pages return
404, backend failures return uncached 503 with Retry-After, and previews return
noindex/no-store. Public successful responses may be cached for 60 seconds.
`/sitemap.xml` proxies the existing backend sitemap. Marketing URL paths remain
unchanged. Dashboard and affiliate are noindex and bypass shared caching.
Vercel previews receive noindex headers and keep canonical links on gathos.com.

The legacy service worker is retired by `/sw.js` and the app's cleanup component
so it cannot cache Next page data or private account responses. Raw local media
source packs now live in ignored `local-assets/V2/`, outside public hosting.
Runtime media keeps the existing CDN object paths on https://assets.vividai.in.

The original catalog sources remain available for explicit export only:
`npm run export:editorial -- /path/to/catalog.json`. Vite is a development-only
tool for this export; it does not serve or build the deployed web app. Normal
builds never overwrite editorial content in the backend.

## Vercel deployment

API documentation is public at `/docs`, with the agent skills tab at
`/docs/skills`. These routes do not require a dashboard session. Dashboard
documentation links open in a new tab; former dashboard resources/docs/skills
URLs redirect to their public destinations. Existing `/skills` editorial URLs
remain available. The installable agent catalog retains its coming-soon state.

The unified Next.js app serves marketing, `/dashboard`, and `/affiliate` from
one Vercel project. The former dashboard proxy route is detached; no Cloudflare
Worker deployment is used. Its retired source and configuration remain in Git
history at commit `9622889` if needed for incident recovery.

1. Deploy using the **Next.js** framework. Use the repository root for the
   standalone Gathos-Landing repository, or `landing/` in the parent workspace.
   `vercel.json` selects native Next.js; do not restore Vite `dist` overrides.
2. Configure `.env.example` for the deployment environment. Production uses
   `APP_ORIGIN=https://gathos.com`, `COOKIE_DOMAIN=.gathos.com`, and production
   backend origins. Keep secrets server-only. Preview variables must be scoped
   to the intended branch, with its own backend and matching cookie prefix.
   Never promote a dev-backed preview without rebuilding with production values.
3. Validate preview routes, login, checkout returns, account reads, affiliate
   screens, and public SEO before publishing. Keep backend OAuth allowlists
   restricted to configured hosts. Test payments against the dev backend.
4. Keep Cloudflare DNS proxied to the landing Vercel project. Retain the
   **Bypass private app cache** rule for `/dashboard`, `/affiliate`, their
   subtrees, `/api/*`, `/preview/*`, and `/_next/data/*`. Respect origin private
   and no-store headers. This cache rule is independent of Workers.
5. Keep legacy subdomain URLs working through their existing deployments or
   host-specific redirects on the unified project. Preserve paths and queries.
   Backend production OAuth callbacks remain on api.gathos.com.
6. Verify live routes, sessions, static assets, and canonical metadata after
   deployment. Use Vercel deployment rollback for frontend release recovery.

Preview verification requires separate attention to OAuth: the current backend
accepts OAuth return URLs only on its configured Gathos hosts, and its OAuth
callback remains on api.gathos.com. A vercel.app preview cannot share that
callback's cookies. Email sessions can use host-only preview cookies; full social
login and payment returns require a staging backend/domain configuration before
they can be treated as verified. Do not change production OAuth allowlists,
callback URLs or billing settings merely to make preview tests pass.

For Vercel previews, each BFF checks the browser's exact APP_ORIGIN before
forwarding. Only validated requests use NEXT_PUBLIC_SITE_URL's canonical origin
for the server-to-server backend hop. Missing or foreign browser origins remain
rejected for mutations. This does not change the production backend allowlist.

## Checkout return verification

The built app has local fixture tests for confirmed, trial-active, pending,
failed, inactive and missing checkouts. Browser checks cover pending-to-confirmed
polling, backend ownership validation, and cancelled returns without automatic
checkout creation. Signed-out cancellation returns retain `cancelled=1` and
priority selection through login. These tests make no Dodo requests and do not
claim to verify a payment-provider webhook.

A read-only check on December 5, 2026 found dev-api.gathos.com healthy, with
checkout/status endpoints, an isolated `gathos_dev` database and `dev_` cookies.
Its deployed backend was revision `1837063` from November 29. The active service
had no DODO_API_KEY or explicit DODO_ENVIRONMENT; its code defaults to live mode.
Do not use it for sandbox checkout until Dodo test credentials, test catalog
products, and test webhook signing/configuration are supplied. Its configured
DASHBOARD_URL is https://dev-dashboard.gathos.com, so return URLs must also be
aligned with the chosen unified test deployment before testing the full loop.
Production configuration and the Cloudflare Worker were not changed.

## Dev server deployment

`dev.gathos.com` runs the unified app through Caddy and
`gathos-dev-web.service` on loopback port 3102. It uses the committed `dev`
branch; local uncommitted files are never deployed. No domain redirects are
needed. Production Vercel and the separate dev admin remain independent.

The root-only `/etc/gathos-dev-web.env` supplies `APP_ORIGIN=https://dev.gathos.com`,
`NEXT_PUBLIC_SITE_URL=https://dev.gathos.com`,
`NEXT_PUBLIC_DASHBOARD_URL=https://dev.gathos.com/dashboard`,
`NEXT_PUBLIC_AFFILIATE_URL=https://dev.gathos.com/affiliate`,
`NEXT_PUBLIC_REFERRAL_BASE_URL=https://dev.gathos.com`,
`NEXT_PUBLIC_API_URL=https://dev-api.gathos.com`,
`BACKEND_URL=http://127.0.0.1:8100`, `CONTENT_API_URL=http://127.0.0.1:8100`,
`COOKIE_PREFIX=dev_`, and the existing dev backend session/forwarding secrets.
Keep analytics IDs empty and keep Caddy's noindex header and robots disallow.
The dev backend's `DASHBOARD_URL` and `AFFILIATE_URL` must point to the same
unified paths so OAuth and payment return links reach this deployment.

Install an isolated Node 24 runtime once with
`npm install --prefix /opt/gathos-dev/node-runtime node@24`. This leaves the
system Node and other dev services unchanged.

To update from the existing server Git checkout:

```sh
git fetch origin dev
bash deploy/dev-web.sh origin/dev
```

For the initial migration, run the script from a checkout containing `deploy/`.
It builds a standalone release, runs unit and service-worker tests, switches the
`/srv/gathos-dev/web/current` symlink, and checks the running service. It restores
the previous symlink if that health check fails. Caddy's `dev.gathos.com` block
must reverse proxy to `127.0.0.1:3102`, overwrite `X-Gathos-Edge-IP` with
`{client_ip}`, retain its robots disallow response and noindex header, and serve
all other paths through Next.js. Validate Caddy before reloading it.

Previous releases and the original static files are retained. To roll back a
later frontend release, repoint `current` to the previous release and restart
`gathos-dev-web`; to undo the initial migration, restore the saved Caddyfile.
