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

Vercel production builds set `BROWSER_JWT_PUBLIC_KEY` in `next.config.ts`. A project override takes precedence at build time. For other environments, set the matching RSA public PEM on the server. Keep the private key exclusively on the API.
The Next.js proxy renews access before rendering or forwarding a protected request.
Marketing verifies signed display identity locally. Account data and authorization
still come from the API. Match `COOKIE_PREFIX` across all three services.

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

The playground includes Speech to text via the existing session-authenticated
catalog submission API. Supply a direct public audio URL, choose TXT, SRT, JSON,
or CSV output and optional timestamps, then download the completed transcript.
It requires an active STT key and plan access; requests use the same durable
generation tracking, idempotency, and history as the other playground products.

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
5. Legacy dashboard and affiliate `.com`/`.live` domains are assigned to the
   unified project. Host-specific permanent redirects preserve paths and queries
   and avoid duplicate mount prefixes. The same redirects support the stable
   `gathos-dashboard.vercel.app` and `gathos-affiliate.vercel.app` aliases.
   Keep these aliases assigned to this project when retiring old deployments.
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

The dev backend uses the isolated `gathos_dev` database, `dev_` cookies and
Dodo test mode. Dashboard and affiliate return URLs point to the unified dev
app below. A complete payment/webhook test still requires the Dodo test key to
have the permissions used by the backend; a success email alone does not prove
that webhook processing completed.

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

To deploy the latest committed `dev` branch from your computer:

```sh
ssh gathos-dev
cd /root/gathos-dev/dev-landing
git status --short                    # stop if this checkout has local edits
git fetch origin dev
git switch dev
git merge --ff-only origin/dev
bash deploy/dev-web.sh origin/dev
```

Push or merge the desired frontend changes to `dev` before running these steps.
The script deploys that exact Git revision, not uncommitted files. GitHub Actions
verifies pushes; it does not automatically deploy this server. Production's
`main` branch and Vercel deployment are independent.

The script installs dependencies, runs unit and service-worker tests, builds a
standalone release, copies `public/` and `.next/static/`, switches
`/srv/gathos-dev/web/current` atomically, restarts `gathos-dev-web`, and checks
`/dashboard/login`. A failed health check restores the previous release. Node 24
is isolated under `/opt/gathos-dev/node-runtime`; build downloads use IPv4 because
the server's automatic IPv4/IPv6 connection selection is unreliable.

Verify the release after deploying:

```sh
systemctl is-active gathos-dev-web gathos-dev-backend caddy
readlink -f /srv/gathos-dev/web/current
curl --fail --silent --output /dev/null https://dev.gathos.com/
curl --fail --silent --output /dev/null https://dev.gathos.com/dashboard/login
curl --fail --silent --output /dev/null https://dev.gathos.com/affiliate
curl --fail --silent --output /dev/null https://dev.gathos.com/docs
curl --fail --silent --output /dev/null https://dev.gathos.com/api/public/plans
curl --fail --silent --output /dev/null https://dev-api.gathos.com/api/health
curl --silent --head https://dev.gathos.com/  # X-Robots-Tag: noindex, nofollow
curl --silent https://dev.gathos.com/robots.txt  # Disallow: /
journalctl -u gathos-dev-web -n 50 --no-pager
```

In a browser, check landing navigation, dashboard login, affiliate login, docs,
and that JavaScript/CSS/font requests return 200. Signed-out dashboard and
checkout return pages must send the user to login. Authenticated checkout and
webhook tests use the dev backend and test products only. Google/SSO requires
WorkOS credentials on the dev backend; without them it returns
`auth_not_configured`, independently of frontend deployment.

For the initial migration, Caddy's `dev.gathos.com` block reverse proxies all app
paths to `127.0.0.1:3102`, overwrites `X-Gathos-Edge-IP` with `{client_ip}`, and
retains its robots disallow response and noindex header. The old static-file
fallback and special `/api/*` and `/sitemap.xml` upstreams are replaced by this
app proxy. Validate `/etc/caddy/Caddyfile` with
`caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile` before
`systemctl reload caddy`. Normal frontend releases do not change Caddy or restart
the backend. If backend return URLs need changing, preserve `.env` ownership
and permissions so the `gathos-dev` service can still read it; its health endpoint
is `/api/health`.

Previous releases and the original static files are retained. To roll back a
frontend release, choose the previous directory under
`/srv/gathos-dev/web/releases`, then run as root:

```sh
# Set this to the exact previous release directory before running.
previous_release=/srv/gathos-dev/web/releases/REPLACE_WITH_PREVIOUS_RELEASE
test -f "$previous_release/.next/standalone/server.js"
ln -s "$previous_release" /srv/gathos-dev/web/current.rollback
mv -Tf /srv/gathos-dev/web/current.rollback /srv/gathos-dev/web/current
systemctl restart gathos-dev-web
curl --fail --silent --output /dev/null https://dev.gathos.com/dashboard/login
```

Initial-migration Caddy and backend backups are recorded in
`/root/gathos-dev/backups/unified-web-latest`. Restoring that Caddy backup returns
the site to its original static hosting. The existing
`/root/gathos-dev/build-frontends.sh` builds the separate admin frontend and
then deploys the unified app. The legacy dashboard service, port 3100 listener,
and `dev-dashboard.gathos.com` Caddy block have been removed. No separate
affiliate service was present. Use `/dashboard` and `/affiliate` on
`dev.gathos.com`; no legacy-host redirects are configured. Retired dashboard
files and service/configuration copies remain in a root-only
`/root/gathos-dev/backups/retired-frontends-*` rollback archive. Operational
install/build scripts no longer include the retired deployment, and the frontend
integration check targets dashboard APIs on the unified app's port 3102.

### Mixpanel product analytics

All Mixpanel events are sent from the frontend through the existing shared browser SDK. There is no Python SDK, backend event collector, analytics schema migration, or backend consent synchronization.

Set `NEXT_PUBLIC_MIXPANEL_TOKEN=d45662421b4654348d61bc7111047e1d` and `NEXT_PUBLIC_MIXPANEL_REGION=US` before the Next.js build. Local values are in ignored `.env.local`; configure the same values in the intended Vercel build environment and redeploy. Empty/invalid configuration disables tracking. Runtime-only frontend environment changes require a rebuild.

Regional consent uses `/api/analytics/consent`: opt-in for EU/EEA, UK, Switzerland, California, and unknown geography; recognized other regions allow tracking unless declined. Explicit decline, DNT, GPC and the existing opt-out cookie override tracking. Vercel supplies geo headers. A future VPS needs explicitly configured trusted `ANALYTICS_GEO_COUNTRY_HEADER` and `ANALYTICS_GEO_REGION_HEADER` values overwritten at its edge; without them, require opt-in globally. Allow/decline and later changes are available at `/legal?tab=privacy`.

Frontend conversions cover final successful account creation, confirmed trial checkout, API Keys screen creation, verified subscription transitions and playground submissions/outputs. Normalized page journeys, scroll milestones, sample playback and existing CTA/affiliate events remain. The full event triggers, properties, limits and rollout steps are in `MIXPANEL_TRACKING_PLAN.md`.

Conversions identify the stable account ID where available and use fixed insert IDs plus consented browser storage to deduplicate polling and reloads. Logout/switching resets identity. Decline clears lifecycle metadata. No raw keys, prompts, form data, full URLs/referrers, autocapture or session replay are collected.

Frontend-only tracking does not observe activity after the browser closes, API/CLI-only jobs, or external billing changes that never reach account data. Signup gives free allowances; the seven-day subscription trial is provider-confirmed after successful checkout setup with a payment method. Do not count a checkout opening, URL parameter, free offer, or failed payment as conversion. Existing Google Analytics remains independent.

Validation: `npm run test:analytics`, `npm run test:unit`, `npm run lint`, `npm run typecheck`, `npm run build`, and `npm run test:integration`. Tests mock Mixpanel and send no synthetic events to the supplied project. Live View/Reports and account-side governance checks still require Mixpanel account access.

New event names now use readable Title Case with spaces. Authenticated profiles receive the explicitly approved Name and Email (`$name`, `$email`) after stable-ID identification and permission; events include `user_id`/`logged_in` without duplicating those personal fields. Plan summaries emit Viewed, Continue Clicked and Abandoned events with a visit ID, validated coupon, plan/priority, price and duration. Abandonment means leaving without Continue or 30 minutes of inactivity; exit delivery is best effort. Existing historical event names in Mixpanel are unchanged. See the tracking plan for the exact funnel definitions.

## Approximate location

The user explicitly authorized City, Country and Region tracking. The shared browser SDK uses `ip: true` only after analytics permission, enabling Mixpanel GeoIP enrichment on events and identified People profile updates. Standard event fields are `$city`, `$region` and `mp_country_code`; profiles receive Mixpanel location fields. Values depend on IP lookup availability and may reflect a VPN or network exit location. No browser GPS or custom raw-IP property is collected. Direct browser delivery keeps the visitor network location independent of Vercel/VPS hosting; the existing trusted-edge regional consent policy remains unchanged and fails closed when unknown. Historical events are not backfilled.
