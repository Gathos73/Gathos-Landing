# Gathos Mixpanel — frontend tracking

Status: frontend-only scope, with readable event names, approved Name/Email profile enrichment and plan-summary tracking added on 2026-12-10. Backend event tracking and the unshipped analytics migration/dependency have been removed. No live database or deployment was modified.

## Setup and consent

Next.js 16 / React 19 / TypeScript and JavaScript use the existing direct `mixpanel-browser` SDK (^2.87.0). Token `d45662421b4654348d61bc7111047e1d` and `NEXT_PUBLIC_MIXPANEL_REGION=US` are configured locally in ignored `.env.local`. Set both Vercel build-time variables and redeploy to enable this version in production. No backend deployment, schema migration, or backend analytics environment variable is required.

The approved regional consent policy remains unchanged: require opt-in for EU/EEA, UK, Switzerland, California, unknown country, and unknown US subdivision. Other recognized regions permit analytics unless declined. Explicit decline, DNT, GPC and the analytics opt-out cookie take precedence. Unknown location or a failed lookup requires opt-in. Vercel uses its geo headers; a future VPS must configure trusted country/subdivision headers or retain global opt-in. The same-origin consent-policy endpoint only returns a requirement boolean; it is not a backend analytics pipeline.

Do not initialize the SDK, identify users, store analytics metadata, or emit events before permission. No autocapture, session replay, full URLs/referrers, or pre-consent replay. No backend consent synchronization or cross-auth analytics cookie is used.

## Frontend lifecycle events

| Event | Successful trigger | Properties / limits |
|---|---|---|
| `Account Created` | Final email-registration POST succeeds, in dashboard or affiliate signup | `signup_method=email` or `affiliate`. Resolve and identify the stable user ID first when available; if identity lookup fails, emit the confirmed signup anonymously and bridge on later login. No event for reset, login, validation errors, failed registration, or an OAuth return without a new-account signal. |
| `Trial Started` | Payment-success polling returns `trial_active`, then authenticated account data confirms an active paid-source trial; also a newly confirmed trial transition from account refresh | Actual trial dates/duration, `credit_card_required=true`, `plan`. A successful trial setup has no initial charge. Pending/failed/inactive checkouts, free offers and normal non-trial paid purchases do not emit a trial event. |
| `API Credentials Created` | API Keys screen receives a successful create response | `auth_method=api_key`, `key_type=product_api_key`, `credentials_created_at`, configured product grants as `scopes_configured`. No list/reveal/demo event and no credential values. |
| `Subscription Started` | Verified paid subscription becomes active at successful checkout or transitions from free access in account data | `plan`, `effective_date`, fixed monthly USD price when known. Free offer redemptions do not count as payment. |
| `Subscription Upgraded` | Consented prior account snapshot and new verified active subscription show a known higher plan tier | `from_plan`, `to_plan`, `effective_date`, known monthly USD price. Not triggered by checkout/plan clicks or URL parameters. |
| `Subscription Canceled` | A new confirmed cancellation timestamp or cancelled status appears in account data | `plan_at_cancellation`, actual `cancellation_date` when exposed. Missing/expired access is not inferred to be cancellation. No external billing-portal initiation event is fabricated. |
| `Async Job Submitted` | Playground submission returns a valid generation ID or supported job/poll identifiers | `job_modality`, `async_request_id`, `usage_source=dashboard`. Excludes demos and rejected requests. |
| `Async Job Succeeded` | Playground polling/SSE observes success and a usable output | `job_modality`; output count only when returned, observed latency only when the original request timing is known. No event for failure or success without an accessible output. |
| `Usage Event Recorded` | Same confirmed playground output | `job_modality`, `usage_source=dashboard`, `event_time`; asset count only when returned. Does not measure direct API/CLI/agent-skill usage. |
| `Rate Limit Pressure Detected` | Playground submission returns HTTP 429 | `job_modality`, `limit_type=request_rate`, `limit_severity=throttled`, numeric retry delay if provided. |

The old browser `Email Signup Completed` name is replaced by `Account Created`, and `Playground Request Accepted` by `Async Job Submitted`, avoiding duplicate events for the same action. `integration_installed` and `first_asset_activation_completed` are not emitted: installation and the account's global first asset cannot be established from these frontend handlers. No server-originated lifecycle events remain.

## Existing browser behaviour events retained

`Page Viewed`, `Signup CTA Clicked`, `Gallery Expanded`, `Plan Selected`, `Checkout Opened`, `Affiliate Tab Viewed`, `Referral Link Copied`, `Page Scroll Depth Reached`, and `Showcase Sample Played` remain. Acceptance and usable-output events have separate meanings. Scroll depth uses 25/50/75/100% milestones; playback distinguishes audio/video samples.

Common context is normalized `page`, controlled `surface`, `platform=web`, boolean `logged_in`, and stable `user_id` when identified. Page journeys use normalized `previous_page`. Do not send form data, prompts, key values/hints/hashes, provider payloads, sensitive IDs from arbitrary URLs, or speculative attribution/persona/purpose/reason/model fields.

## Identity, snapshots and deduplication

`analytics.ts` owns consent, singleton initialization, stable account identity, resets, beacon delivery and lifecycle deduplication. `analytics-events.ts` contains typed properties and pure confirmation/transition rules; `analytics-lifecycle.ts` connects those rules to screen handlers.

Lifecycle events identify the immutable account ID before tracking and use deterministic insert IDs. A bounded consented browser ledger (250 recent keys per account) plus in-memory fallback prevents duplicate live polls, Strict Mode effects and normal reloads. This is best-effort browser delivery, not a durable server outbox. Consent withdrawal clears lifecycle metadata and invalidates asynchronous work from the previous decision.

Subscription snapshots contain only reporting fields and are user-scoped. The first observed state establishes a baseline; later confirmed changes are tracked. Checkout and plan-review pages preserve the old snapshot before leaving for payment. Account refreshes observe later transitions. Historical changes are not replayed when consent is newly accepted. Unknown plan tiers and unavailable prices/counts/timing are omitted.

## Practical coverage and rollout

A frontend-only implementation sees events only while the relevant browser screen is running. Payment confirmations not returned to the app, API-only generations, offline events and external cancellation changes never exposed by account data are outside this scope. OAuth signup cannot be inferred from login. Browser storage deletion, ad blockers, network failure and the bounded dedup window can affect delivery or duplicate prevention.

Configure the token/US region in Vercel and redeploy. Verify actual consented events and their identity in a separate development project's Mixpanel Live View and Reports before production rollout. The token alone does not grant reporting access. Earlier marked synthetic smoke events were verified in Mixpanel. The new profile, location and plan-summary browser flows, identity-mode/timezone settings, Lexicon and governance configuration have not been verified live.


## Local validation

112 frontend unit tests passed, including 21 focused analytics tests. Production build, TypeScript and lint passed; lint has four pre-existing warnings. The backend repository has no remaining tracking changes or Mixpanel dependency. Both production HTTP integration tests passed using local fixtures. Earlier synthetic ingestion was verified; these new browser flows have not been verified live and no deployment was performed.


## Readable names and user details

All newly emitted event names use Title Case with spaces: Account Created, API Credentials Created, Trial Started, Subscription Started/Upgraded/Canceled, Async Job Submitted/Succeeded, Usage Event Recorded, Rate Limit Pressure Detected, Page Scroll Depth Reached and Showcase Sample Played. Existing readable marketing names remain. Property names remain snake_case. Existing events already stored in Mixpanel, including the earlier synthetic smoke-test events, keep their original names. No historical data rewrite or test-event submission was performed for this change. Lifecycle deduplication retains canonical legacy keys across the rename.

The user explicitly authorized Name and Email on authenticated Mixpanel profiles. Verified backend/session data supplies `$name` and `$email` through `people.set()` after stable-ID identification and analytics permission. No anonymous profiles are created, and name/email are not duplicated into each event payload. Login/signup, account refresh, affiliate sessions, plan/checkout pages and signed-in marketing views feed the shared identity/profile helper. Marketing's authenticated profile props use private/no-store responses; cached guest pages contain no user details. Returning users call identify once on SDK boot so pending People updates are flushed. Logout/account switching and consent withdrawal clear the appropriate local identity/profile cache.

## Plan summary funnel

- **Plan Summary Viewed**: one per consented plan-summary visit.
- **Plan Summary Continue Clicked**: captures the actual Continue action and current selected offer.
- **Plan Summary Abandoned**: visit leaves without Continue (`navigation` or `page_exit`) or reaches 30 minutes of inactivity (`inactivity`).

Each event includes `plan_summary_visit_id`, plan code/name, priority selection, regular price in minor units, currency and billing interval. `coupon_applied` reflects the current validated UI offer; `coupon_code` and discounted price are included only when it applies. This describes the summary offer, not a claim that the billing provider redeemed the coupon. Continue and Abandoned include elapsed `duration_seconds`; Abandoned also includes `exit_reason`. Stable `user_id`/logged-in status and joined profile Name/Email establish who visited. Guests retain the SDK's anonymous browser ID.

Changing priority updates subsequent event context without a duplicate view. Continue prevents later abandonment for the same visit. React Strict Mode's synthetic cleanup is canceled; actual SPA unmount, pagehide and idle timeout finalize outcomes once. Returning from bfcache or interacting after inactivity starts a new visit. Consent withdrawal records no inferred outcome. Demos and invalid/unavailable plan pages do not emit these conversion events.

A tab switch alone is not abandonment. Browser termination, crashes, ad blockers, network failures and delayed hidden-tab timers can prevent exit delivery; a Viewed → Continue funnel with a 30-minute conversion window is the complementary abandonment measure. Visits are page/session instances, so a refresh or later revisit has a new ID. No backend analytics or durable server session tracking is added.

## Approximate location

The user explicitly authorized City, Country and Region tracking. The shared browser SDK uses `ip: true` only after analytics permission, enabling Mixpanel GeoIP enrichment on events and identified People profile updates. Standard event fields are `$city`, `$region` and `mp_country_code`; profiles receive Mixpanel location fields. Values depend on IP lookup availability and may reflect a VPN or network exit location. No browser GPS or custom raw-IP property is collected. Direct browser delivery keeps the visitor network location independent of Vercel/VPS hosting; the existing trusted-edge regional consent policy remains unchanged and fails closed when unknown. Historical events are not backfilled.
