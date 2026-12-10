# Gathos Mixpanel — frontend tracking

Status: revised to the user's frontend-only scope on 2026-12-10. Backend event tracking and the unshipped analytics migration/dependency have been removed. No live database or deployment was modified.

## Setup and consent

Next.js 16 / React 19 / TypeScript and JavaScript use the existing direct `mixpanel-browser` SDK (^2.87.0). Token `d45662421b4654348d61bc7111047e1d` and `NEXT_PUBLIC_MIXPANEL_REGION=US` are configured locally in ignored `.env.local`. Set both Vercel build-time variables and redeploy to enable this version in production. No backend deployment, schema migration, or backend analytics environment variable is required.

The approved regional consent policy remains unchanged: require opt-in for EU/EEA, UK, Switzerland, California, unknown country, and unknown US subdivision. Other recognized regions permit analytics unless declined. Explicit decline, DNT, GPC and the analytics opt-out cookie take precedence. Unknown location or a failed lookup requires opt-in. Vercel uses its geo headers; a future VPS must configure trusted country/subdivision headers or retain global opt-in. The same-origin consent-policy endpoint only returns a requirement boolean; it is not a backend analytics pipeline.

Do not initialize the SDK, identify users, store analytics metadata, or emit events before permission. No autocapture, session replay, IP enrichment, full URLs/referrers, or pre-consent replay. No backend consent synchronization or cross-auth analytics cookie is used.

## Frontend lifecycle events

| Event | Successful trigger | Properties / limits |
|---|---|---|
| `account_created` | Final email-registration POST succeeds, in dashboard or affiliate signup | `signup_method=email` or `affiliate`. Resolve and identify the stable user ID first when available; if identity lookup fails, emit the confirmed signup anonymously and bridge on later login. No event for reset, login, validation errors, failed registration, or an OAuth return without a new-account signal. |
| `trial_started` | Payment-success polling returns `trial_active`, then authenticated account data confirms an active paid-source trial; also a newly confirmed trial transition from account refresh | Actual trial dates/duration, `credit_card_required=true`, `plan`. A successful trial setup has no initial charge. Pending/failed/inactive checkouts, free offers and normal non-trial paid purchases do not emit a trial event. |
| `api_credentials_created` | API Keys screen receives a successful create response | `auth_method=api_key`, `key_type=product_api_key`, `credentials_created_at`, configured product grants as `scopes_configured`. No list/reveal/demo event and no credential values. |
| `subscription_started` | Verified paid subscription becomes active at successful checkout or transitions from free access in account data | `plan`, `effective_date`, fixed monthly USD price when known. Free offer redemptions do not count as payment. |
| `subscription_upgraded` | Consented prior account snapshot and new verified active subscription show a known higher plan tier | `from_plan`, `to_plan`, `effective_date`, known monthly USD price. Not triggered by checkout/plan clicks or URL parameters. |
| `subscription_canceled` | A new confirmed cancellation timestamp or cancelled status appears in account data | `plan_at_cancellation`, actual `cancellation_date` when exposed. Missing/expired access is not inferred to be cancellation. No external billing-portal initiation event is fabricated. |
| `async_job_submitted` | Playground submission returns a valid generation ID or supported job/poll identifiers | `job_modality`, `async_request_id`, `usage_source=dashboard`. Excludes demos and rejected requests. |
| `async_job_succeeded` | Playground polling/SSE observes success and a usable output | `job_modality`; output count only when returned, observed latency only when the original request timing is known. No event for failure or success without an accessible output. |
| `usage_event_recorded` | Same confirmed playground output | `job_modality`, `usage_source=dashboard`, `event_time`; asset count only when returned. Does not measure direct API/CLI/agent-skill usage. |
| `rate_limit_pressure_detected` | Playground submission returns HTTP 429 | `job_modality`, `limit_type=request_rate`, `limit_severity=throttled`, numeric retry delay if provided. |

The old browser `Email Signup Completed` name is replaced by `account_created`, and `Playground Request Accepted` by `async_job_submitted`, avoiding duplicate events for the same action. `integration_installed` and `first_asset_activation_completed` are not emitted: installation and the account's global first asset cannot be established from these frontend handlers. No server-originated lifecycle events remain.

## Existing browser behaviour events retained

`Page Viewed`, `Signup CTA Clicked`, `Gallery Expanded`, `Plan Selected`, `Checkout Opened`, `Affiliate Tab Viewed`, `Referral Link Copied`, `page_scroll_depth_reached`, and `showcase_sample_played` remain. Acceptance and usable-output events have separate meanings. Scroll depth uses 25/50/75/100% milestones; playback distinguishes audio/video samples.

Common context is normalized `page`, controlled `surface`, and `platform=web`. Page journeys use normalized `previous_page`. Do not send form data, prompts, names, emails, key values/hints/hashes, provider payloads, sensitive IDs from arbitrary URLs, or speculative attribution/persona/purpose/reason/model fields.

## Identity, snapshots and deduplication

`analytics.ts` owns consent, singleton initialization, stable account identity, resets, beacon delivery and lifecycle deduplication. `analytics-events.ts` contains typed properties and pure confirmation/transition rules; `analytics-lifecycle.ts` connects those rules to screen handlers.

Lifecycle events identify the immutable account ID before tracking and use deterministic insert IDs. A bounded consented browser ledger (250 recent keys per account) plus in-memory fallback prevents duplicate live polls, Strict Mode effects and normal reloads. This is best-effort browser delivery, not a durable server outbox. Consent withdrawal clears lifecycle metadata and invalidates asynchronous work from the previous decision.

Subscription snapshots contain only reporting fields and are user-scoped. The first observed state establishes a baseline; later confirmed changes are tracked. Checkout and plan-review pages preserve the old snapshot before leaving for payment. Account refreshes observe later transitions. Historical changes are not replayed when consent is newly accepted. Unknown plan tiers and unavailable prices/counts/timing are omitted.

## Practical coverage and rollout

A frontend-only implementation sees events only while the relevant browser screen is running. Payment confirmations not returned to the app, API-only generations, offline events and external cancellation changes never exposed by account data are outside this scope. OAuth signup cannot be inferred from login. Browser storage deletion, ad blockers, network failure and the bounded dedup window can affect delivery or duplicate prevention.

Configure the token/US region in Vercel and redeploy. Verify actual consented events and their identity in a separate development project's Mixpanel Live View and Reports before production rollout. The token alone does not grant reporting access. Live ingestion, identity-mode/timezone settings, Lexicon and governance configuration have not been verified here.


## Local validation

103 frontend unit tests passed, including 12 focused analytics tests. Production build, TypeScript and lint passed; lint has four pre-existing warnings. The backend repository has no remaining tracking changes or Mixpanel dependency. Both production HTTP integration tests passed using local fixtures. Live ingestion has not been verified and no deployment was performed.
