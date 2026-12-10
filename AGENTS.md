<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Analytics Tracking — Mixpanel

This Next.js/React app uses the existing direct `mixpanel-browser` SDK (^2.87.0), without a CDP. Tracking is frontend-only by the user's explicit instruction. Do not add backend Mixpanel tracking, a Python SDK, analytics tables/migrations, a backend collector or a backend consent endpoint. The read-only Next.js `/api/analytics/consent` endpoint only determines regional policy; it never sends analytics events.

## Initialization, permission and identity

- Shared SDK: `src/shared/analytics.ts`; initialize once, client-side, only when tracking is permitted. Feature code calls the shared wrappers, never the SDK directly.
- Token: `NEXT_PUBLIC_MIXPANEL_TOKEN` in ignored `.env.local` and the build environment. Current user-supplied project token is `d45662421b4654348d61bc7111047e1d`, region `NEXT_PUBLIC_MIXPANEL_REGION=US`. It supersedes the earlier token.
- Consent: `src/shared/analytics-policy.ts`, `analytics-view.tsx`, `/api/analytics/consent`. EU/EEA, UK, CH, California and unknown geography require opt-in. Recognized other regions allow analytics unless declined. Explicit decline, DNT, GPC and `ga-optout=1` override tracking everywhere.
- Vercel uses its trusted geo headers. A VPS needs explicitly configured country/subdivision headers overwritten by its trusted edge; otherwise require consent globally.
- No autocapture, session replay, full URL/referrer capture, IP enrichment, or pre-consent replay. Settings live at `/legal?tab=privacy`.
- Identify with stable backend user ID only, never email. Reset on logout and account switching. Anonymous signup tracking can bridge when the authenticated identity arrives later.
- No analytics consent synchronization to the backend or cross-auth analytics cookies.

## Event plan

Read `MIXPANEL_TRACKING_PLAN.md` for precise triggers and limitations. Event types/builders are in `analytics-events.ts`; lifecycle orchestration is in `analytics-lifecycle.ts`; consent, identity and delivery are in `analytics.ts`.

| Event | Trigger / owner |
|---|---|
| `account_created` | Final successful email/affiliate registration POST; never password reset, login, failed registration or an OAuth redirect without a new-account signal |
| `trial_started` | Provider-confirmed trial activation on successful checkout or a newly verified trial subscription transition; never pending/failed checkout, free signup or a URL parameter |
| `api_credentials_created` | Successful API Keys screen create response; never reveal, list or demo |
| `subscription_started` | Confirmed active paid subscription at checkout or an observed transition from free access |
| `subscription_upgraded` | Confirmed known higher plan transition, with a consented previous snapshot; never plan selection or checkout opening |
| `subscription_canceled` | Newly observed confirmed cancelled status/timestamp; do not infer cancellation from expired/missing access |
| `async_job_submitted` | Playground receives valid generation/job identifiers |
| `async_job_succeeded` | Playground observes successful completion with usable output |
| `usage_event_recorded` | Same confirmed playground output; dashboard usage only |
| `rate_limit_pressure_detected` | Actual HTTP 429 from playground submission |
| `Page Viewed` | Eligible navigation after permission and identity sync |
| `Signup CTA Clicked` | Signup CTA activation |
| `Gallery Expanded` | Show-more action |
| `Plan Selected` | Pricing plan CTA |
| `Checkout Opened` | Verified checkout URL received before redirect |
| `Affiliate Tab Viewed` | Tab changes |
| `Referral Link Copied` | Clipboard write succeeds |
| `page_scroll_depth_reached` | First crossing of each 25/50/75/100% milestone per marketing page view |
| `showcase_sample_played` | Audio/video sample starts playing |

The old `Playground Request Accepted` and `Email Signup Completed` names are replaced by `async_job_submitted` and `account_created`, respectively, so the same action is not counted twice.

## Data quality and delivery

Use fixed snake_case names for new events/properties and proper numeric/boolean/list types. Send only allowlisted reporting properties; never prompts, form contents, names, emails, raw keys, key hints/hashes, payment details, arbitrary URLs, or raw responses. Omit unknown values. Signup's free allowances are not the seven-day subscription trial; trial checkout requires a payment method.

`trackLifecycle` identifies the user before conversion tracking, assigns a stable insert ID, and deduplicates with bounded browser storage and an in-memory fallback. Store only consented subscription snapshots and reporting IDs. Decline clears lifecycle metadata; no earlier activity is replayed. Keep redirect-bound beacon delivery. Analytics must not block product success or fail auth/payment/key creation.

Backend-only API/CLI activity and events occurring while the browser is closed are intentionally not captured. Installation completion and global first-asset activation have no reliable frontend source and are not tracked. First subscription load is a baseline; do not replay historical changes. Exclude demos. Keep account identity and event keys scoped by user.

## Validation

Run `npm run test:analytics`, relevant unit/HTTP integration checks, lint, TypeScript and production build. Test SDK delivery with mocks; do not send synthetic data to the supplied project. Live View/Reports, identity-mode/timezone, Lexicon, and governance settings require account access; never claim they passed from a build alone.
