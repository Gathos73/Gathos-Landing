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
- No autocapture, session replay, full URL/referrer capture, or pre-consent replay. Settings live at `/legal?tab=privacy`.
- Identify with stable backend user ID only, never email. Reset on logout and account switching. Anonymous signup tracking can bridge when the authenticated identity arrives later.
- No analytics consent synchronization to the backend or cross-auth analytics cookies.

## Event plan

Read `MIXPANEL_TRACKING_PLAN.md` for precise triggers and limitations. Event types/builders are in `analytics-events.ts`; lifecycle orchestration is in `analytics-lifecycle.ts`; consent, identity and delivery are in `analytics.ts`.

| Event | Trigger / owner |
|---|---|
| `Account Created` | Final successful email/affiliate registration POST; never password reset, login, failed registration or an OAuth redirect without a new-account signal |
| `Trial Started` | Provider-confirmed trial activation on successful checkout or a newly verified trial subscription transition; never pending/failed checkout, free signup or a URL parameter |
| `API Credentials Created` | Successful API Keys screen create response; never reveal, list or demo |
| `Subscription Started` | Confirmed active paid subscription at checkout or an observed transition from free access |
| `Subscription Upgraded` | Confirmed known higher plan transition, with a consented previous snapshot; never plan selection or checkout opening |
| `Subscription Canceled` | Newly observed confirmed cancelled status/timestamp; do not infer cancellation from expired/missing access |
| `Async Job Submitted` | Playground receives valid generation/job identifiers |
| `Async Job Succeeded` | Playground observes successful completion with usable output |
| `Usage Event Recorded` | Same confirmed playground output; dashboard usage only |
| `Rate Limit Pressure Detected` | Actual HTTP 429 from playground submission |
| `Plan Summary Viewed` | Consented plan-review visit, with validated plan, coupon and priority context |
| `Plan Summary Continue Clicked` | The summary Continue link is activated; captures current selection |
| `Plan Summary Abandoned` | Leaving without Continue or 30 minutes of inactivity; exit delivery is best effort |
| `Page Viewed` | Eligible navigation after permission and identity sync |
| `Signup CTA Clicked` | Signup CTA activation |
| `Gallery Expanded` | Show-more action |
| `Plan Selected` | Pricing plan CTA |
| `Checkout Opened` | Verified checkout URL received before redirect |
| `Affiliate Tab Viewed` | Tab changes |
| `Referral Link Copied` | Clipboard write succeeds |
| `Page Scroll Depth Reached` | First crossing of each 25/50/75/100% milestone per marketing page view |
| `Showcase Sample Played` | Audio/video sample starts playing |

The old `Playground Request Accepted` and `Email Signup Completed` names are replaced by `Async Job Submitted` and `Account Created`, respectively, so the same action is not counted twice.

## Data quality and delivery

Use Title Case with spaces for event names and snake_case for properties and proper numeric/boolean/list types. Send only allowlisted reporting properties; never prompts, form contents, raw keys, key hints/hashes, payment details, arbitrary URLs, or raw responses. Omit unknown values. Signup's free allowances are not the seven-day subscription trial; trial checkout requires a payment method.

`trackLifecycle` identifies the user before conversion tracking, assigns a stable insert ID, and deduplicates with bounded browser storage and an in-memory fallback. Store only consented subscription snapshots and reporting IDs. Decline clears lifecycle metadata; no earlier activity is replayed. Keep redirect-bound beacon delivery. Analytics must not block product success or fail auth/payment/key creation.

Backend-only API/CLI activity and events occurring while the browser is closed are intentionally not captured. Installation completion and global first-asset activation have no reliable frontend source and are not tracked. First subscription load is a baseline; do not replay historical changes. Exclude demos. Keep account identity and event keys scoped by user.

## Validation

Run `npm run test:analytics`, relevant unit/HTTP integration checks, lint, TypeScript and production build. Test SDK delivery with mocks; do not send synthetic data to the supplied project. Live View/Reports, identity-mode/timezone, Lexicon, and governance settings require account access; never claim they passed from a build alone.

## User profile details and plan-summary visits

The user explicitly authorized Name and Email tracking. `syncIdentity(userId, profile)` identifies the stable backend account ID and sets standard Mixpanel People `$name`/`$email` fields only after permission. Never use name/email as distinct ID, create anonymous profiles, or copy them into every event. Only verified server/session responses supply profile details; no unverified form inputs or additional custom profile fields. The separately authorized standard approximate location enrichment is documented below. Profile updates are deduplicated in memory and repeat when verified fields change. Identify once per SDK boot even if `$user_id` is persisted, so People updates flush correctly. Dashboard account refreshes, marketing SSR, affiliate sessions, verified signup and checkout feed the shared helper. Anonymous marketing HTML has no profile data; authenticated marketing responses are private/no-store.

Events include `user_id` when identified and boolean `logged_in`. User names/emails are joined through the Mixpanel profile. New event names are readable Title Case with spaces (API and CTA remain acronyms); property names stay snake_case. Historical events are not rewritten. Lifecycle dedup keys retain normalized legacy identifiers so renaming does not replay conversions.

`plan-summary-session.ts` owns per-visit outcome rules; `use-plan-summary-analytics.ts` handles consent, Strict Mode, navigation, pagehide, bfcache restore, and 30-minute inactivity. Each summary visit has a UUID shared by Viewed/Continue/Abandoned events. Include validated `coupon_code` only when the current displayed offer applies; otherwise set `coupon_applied=false` and omit coupon/discount fields. Never read raw query strings into analytics. Priority changes update the current context. Continue suppresses abandonment for that visit. Consent revocation discards the visit without recording a conversion or abandonment. Keep demos excluded and never delay navigation for analytics. Exit events are best effort; use Viewed → Continue funnels to infer missed exits.

## Approximate location

The user explicitly authorized City, Country and Region tracking. The shared browser SDK uses `ip: true` only after analytics permission, enabling Mixpanel GeoIP enrichment on events and identified People profile updates. Standard event fields are `$city`, `$region` and `mp_country_code`; profiles receive Mixpanel location fields. Values depend on IP lookup availability and may reflect a VPN or network exit location. No browser GPS or custom raw-IP property is collected. Direct browser delivery keeps the visitor network location independent of Vercel/VPS hosting; the existing trusted-edge regional consent policy remains unchanged and fails closed when unknown. Historical events are not backfilled.
