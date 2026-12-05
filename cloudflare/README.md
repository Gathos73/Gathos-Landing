# Cloudflare dashboard routing

## Unified production cutover — December 5, 2026

The unified Next.js app in this repository now serves marketing, `/dashboard`,
and `/affiliate` from the landing Vercel project. The transitional
`gathos.com/dashboard*` Worker route has been removed. The Worker and standalone
dashboard deployment are retained for rollback, with workers.dev and preview
URLs still disabled. `wrangler.jsonc` intentionally has no routes so a normal
deployment does not reconnect the retired proxy.

The active **Bypass private app cache** rule covers `/dashboard`, `/affiliate`,
their subtrees, `/api/*`, `/preview/*`, and `/_next/data/*` on gathos.com.

To roll back dashboard routing, reattach `gathos.com/dashboard*` to
`gathos-dashboard-router` in Cloudflare, with fail-closed enabled. Keep the cache
bypass. The previous landing deployment is
`CEFMECTPhs8nppMxacXJ67BAr93r` (commit `8e9bb98`); the unified release is
`3GCTAFuqNyWLA2yuegTG4PdiUzUA` (commit `5d1c54f`). Never promote the dev-backed
preview to production without rebuilding with production environment variables.

The setup below documents the earlier proxy deployment and its rollback wiring.

```text
gathos.com/dashboard[/...] -> Cloudflare Worker -> gathos-dashboard.vercel.app/dashboard[/...]
gathos.com/other-paths     -> existing landing origin
```

The Worker is a dependency-free module. It preserves the path, query, method,
streamed body, cookies, authorization and Next.js headers. Redirects return to
the browser; redirects to the upstream alias are rewritten to `gathos.com`.
Response bodies stream through unchanged, including SSE, RSC and downloads.
Only hashed Next.js static bundles retain their upstream browser-cache policy.
Dashboard pages, API responses, RSC and authenticated media are marked no-store.

The dashboard must still be built with `basePath: "/dashboard"`. The Worker
does not strip this prefix. No Vercel rewrites or Microfrontends group is used.
Affiliate remains on its existing host for this first migration.

## Earlier proxy deployment — December 5, 2026

The router was deployed in the account that owns `gathos.com` (pinned in
`wrangler.jsonc`). Its Route is `gathos.com/dashboard*`, with fail-closed enabled;
workers.dev and preview URLs are disabled. The zone's `Bypass dashboard cache`
rule is active for `/dashboard` and `/dashboard/*`.

Dashboard commit `03b5af3` is deployed on Vercel. Live checks confirmed the login
page and hashed bundles return 200, unauthenticated account reads return 401,
admin routes return 404, and the Google login handoff returns 307 with its three
cookies preserved. Dashboard responses report `private, no-store` and Cloudflare
`DYNAMIC`; hashed bundles retain immutable browser caching. The homepage and blog
still return landing HTML. Old dashboard hosts redirect to the canonical prefix
without duplicating it or losing queries. Full user sign-in and checkout were
not exercised. Backend and landing code changes described below remain separate
deployments; legacy-host redirects preserve their existing dashboard links.

## Cloudflare configuration

1. Keep `gathos.com` pointing to the existing landing origin in DNS, with proxy
   status **Proxied** (orange cloud). Do not point the root DNS record at the
   dashboard project. Keep HTTPS enabled.
2. In **Workers & Pages**, create a Worker named `gathos-dashboard-router`.
   Use the JavaScript module code in `dashboard-worker.mjs` and deploy it.
   No variables, secrets, KV, R2, or other bindings are required. The upstream
   alias is defined in the first two lines of the module.
3. In the Worker's **Settings > Domains & Routes**, add a **Route**, not a
   Custom Domain. Select the `gathos.com` zone and use:

   ```text
   gathos.com/dashboard*
   ```

   The trailing `*` is intentional: Cloudflare matches the entire URL including
   the query string. A bare `gathos.com/dashboard` route misses
   `/dashboard?ref=PARTNER`. The Worker checks the path boundary itself and
   passes similarly named paths such as `/dashboard-tools` to the landing origin.
   Do not attach the Worker to `gathos.com/*`; that needlessly invokes it on
   every landing request. Keep the route's failure mode **Fail closed** if the
   UI offers that setting; fail-open can send dashboard requests to landing.
4. Disable the Worker's `workers.dev` and preview URLs. The Wrangler config
   already does this when deployed through the CLI. Keep Workers Caching
   disabled for this router; do not add a Cache API or cache-everything policy.
5. Under the `gathos.com` zone's **Caching > Cache Rules**, add a **Bypass cache**
   rule with this expression:

   ```text
   (http.host eq "gathos.com" and (http.request.uri.path eq "/dashboard" or starts_with(http.request.uri.path, "/dashboard/")))
   ```

   Ensure later rules do not override it. Keep any Transform Rules from removing
   session cookies, `Origin`, `RSC`, or `Next-*` request headers. If dashboard URLs
   were previously cached, purge those URLs when activating the rule. Hash-named
   bundles can still be cached by the browser even with this Cloudflare bypass.

These steps affect the routing layer only. The upstream production Vercel alias
must remain reachable and must not redirect back to `gathos.com`, which would
loop. If Vercel deployment protection blocks it, allow the production alias
before activating the route. API-key, session and affiliate authentication
remain in the existing apps/backend.

## CLI alternative

From the landing repository:

```sh
npm run test:cloudflare
npx wrangler@4 login
npx wrangler@4 deploy --config cloudflare/wrangler.jsonc
```

The config pins the account that owns `gathos.com`, along with the Worker name,
route and zone name. Account IDs are public identifiers, not credentials; Wrangler
login must still have access to that account. `deploy` publishes
the Worker and attaches the live route; use it only after the dashboard upstream
is ready. Deploying landing to Vercel does not deploy this Worker.

## Application settings and rollout

Deploy the dashboard with `APP_ORIGIN=https://gathos.com`,
`NEXT_PUBLIC_SITE_URL=https://gathos.com`, and
`NEXT_PUBLIC_API_URL=https://api.gathos.com`. Keep its server-only `BACKEND_URL`,
cookie scope, session secrets and BFF signing settings aligned with backend.
If `NEXT_PUBLIC_DASHBOARD_URL` is configured, set it to
`https://gathos.com/dashboard`. `APP_ORIGIN` never includes a path.

Deploy backend's auth retry changes with
`DASHBOARD_URL=https://gathos.com/dashboard`, `COOKIE_DOMAIN=.gathos.com`, and
`https://gathos.com` in credentialed CORS origins. Keep registered OAuth callbacks
on the API hostname.

Once `https://gathos-dashboard.vercel.app/dashboard/login` works, activate the
Cloudflare route and cache rule. Then deploy landing with
`VITE_DASHBOARD_URL=https://gathos.com/dashboard`; set its optional server-only
`DASHBOARD_URL` override to the same value. Its service worker excludes dashboard
requests. Leave `api.gathos.com` pointing to the existing backend.

Check `/dashboard?ref=PARTNER`, direct nested loads, password/provider login,
logout, plans, checkout return/cancellation, offers, desktop login, voice previews,
generation streams and downloads. Check pages/API responses retain no-store,
multiple `Set-Cookie` headers reach the browser, and no response exposes a
`vercel.app` redirect. Confirm `/`, `/blog`, and `/dashboard-tools` still reach
landing. Real OAuth/payment and edge cache behavior require deployed validation.

After validation, redirect old dashboard hostnames to the corresponding public
path, preserving queries and avoiding duplicate `/dashboard` prefixes. Never
redirect the upstream project alias. For a rollback, restore the prior app builds
and URL settings along with removing the Worker route; removing the route alone
does not make the subdirectory work through landing.

## Usage and cost

As checked on December 5, 2026, Workers Free allows 100,000 requests/day across
the account and 10 ms CPU/invocation. Workers Paid starts at $5/account/month,
includes 10 million requests and 30 million CPU-ms/month, then charges $0.30 per
million requests and $0.02 per million CPU-ms. These allowances are shared with
other Workers. Proxied Next.js assets and API/polling requests count as Worker
requests; they are not the free Workers Static Assets product.

The Worker removes the landing project's external rewrite hop and its Vercel
proxy timeout. Vercel still charges normally for serving the dashboard's assets
and functions. Actual savings versus standard Vercel rewrites depend on traffic;
this setup does not use the managed Microfrontends product. Monitor Workers
request/CPU usage and Vercel usage after rollout. Avoid a spending cap or a free
tier quota that would unexpectedly stop the production router.

Official references:

- [Workers routes and query matching](https://developers.cloudflare.com/workers/configuration/routing/routes/)
- [Fetch, redirects and cache modes](https://developers.cloudflare.com/workers/runtime-apis/fetch/)
- [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- [Cache Rule settings](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/)
