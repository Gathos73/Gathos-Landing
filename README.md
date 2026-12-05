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
npm run test:cloudflare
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

## Vercel deployment and safe cutover

API documentation is public at `/docs`, with the agent skills tab at
`/docs/skills`. These routes do not require a dashboard session. Dashboard
documentation links open in a new tab; former dashboard resources/docs/skills
URLs redirect to their public destinations. Existing `/skills` editorial URLs
remain available. The installable agent catalog retains its coming-soon state.

Keep the existing Cloudflare Worker and the old projects running during preview
validation. Building or deploying this app does not change Cloudflare settings.

1. Deploy this repository using the **Next.js** framework. Use the repository
   root for the standalone Gathos-Landing repository, or `landing/` if deploying
   the parent workspace. Remove old Vite `dist` output-directory overrides and
   old serverless function overrides. `vercel.json` selects native Next.js.
2. Configure the variables in `.env.example`. Production uses
   `APP_ORIGIN=https://gathos.com`, `COOKIE_DOMAIN=.gathos.com`, and the current
   backend origins. Copy any server-only dashboard BFF secrets from the existing
   project's environment without exposing them to the browser. On previews,
   leave APP_ORIGIN and COOKIE_DOMAIN unset. Keep public canonical values on
   gathos.com. VITE_SITE_URL/API_BASE_URL/ASSET_BASE_URL/GA_ID are supported as
   transitional aliases; migrate to NEXT_PUBLIC variables.
3. Validate the preview directly: home/blog/SEO pages, dashboard email/social
   login, desktop authorization, checkout/return, account reads, affiliate
   login/referral/payout pages, and CSS across all three sections. Preview hosts
   must be allowed where the backend validates OAuth return destinations/CORS;
   never broaden these checks to arbitrary hosts. Full payments and payouts
   require controlled end-to-end verification with the configured backend.
4. Promote the verified unified deployment to the existing landing project
   serving gathos.com. Leave the Worker active initially: dashboard traffic
   continues reaching the known-good standalone dashboard until cutover.
5. Once the unified production deployment is ready, remove only the
   `gathos.com/dashboard*` Worker route. Keep proxied root DNS pointing to the
   landing Vercel project. The native unified routes then serve `/dashboard`.
   Keep the dashboard cache-bypass rule; add an equivalent bypass for
   `/affiliate` and `/affiliate/*`. Exclude both subtrees, `/preview/*`, and
   `/_next/data/*` from any broad Cache Everything rules. Never cache responses
   with sessions or ignore origin no-store/private headers.
6. Attach dashboard.gathos.com and affiliate.gathos.com to the unified Vercel
   project when retiring their old projects. Host-specific permanent redirects
   preserve paths and query strings and avoid doubling the mount prefix.
   Until then, retain the old deployments' redirects. Keep backend OAuth URLs
   and cookie settings on the same existing gathos.com API domain. Configure
   backend affiliate return URLs to https://gathos.com/affiliate.
7. Verify live login, cookies, checkout callbacks, streaming/downloads, static
   chunks, and marketing canonical tags before retiring old deployments. If
   needed, reattach the existing Worker route to roll dashboard traffic back.

The active Worker source and its original setup instructions are retained in
[cloudflare/](cloudflare/README.md). They are transitional infrastructure and
are deliberately not deployed or removed by this app's build.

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
