# Mixpanel implementation plan

Status: approved by the user on 2026-12-10; implemented locally, pending deployment and Live View verification.

## Confirmed setup

- Full Implementation; Next.js web app with React and `mixpanel-browser` ^2.87.0.
- Direct browser SDK; no CDP. US project ingestion.
- Public project token: `9afba4120b8b6fd938f97ecf37365a33`, configured through `NEXT_PUBLIC_MIXPANEL_TOKEN`.
- Scope: marketing, dashboard, and affiliate routes in this app. No backend deployment is included.
- Measure acquisition, activation, and checkout intent through the user journey.

## Proposed business measures

Gathos offers AI generation products with account signup and paid plans. Use these conversion measures, segmented by product, plan, and app surface:

1. Signup conversion: unique identified signups / eligible tracked landing visitors, weekly.
2. Activation: share of new tracked accounts with a playground request accepted within seven days of signup.
3. Checkout intent: share of tracked signed-in users who open a verified payment checkout within seven days of signup.

The proposed activation milestone is a playground request accepted. This measures acceptance by the backend, not generation completion. Checkout opened measures payment intent, not payment success or revenue. Consent and privacy settings affect the measured population; these are analytics conversion rates, not totals for all visitors.

## Regional consent proposal

- Require opt-in before SDK import, initialization, persistence, identity calls, profiles, or events for EU/EEA, UK, Switzerland, and California visitors.
- Require opt-in if country is unknown, or if a US visitor's subdivision is unknown. A failed region lookup also requires opt-in.
- For other identified regions, allow analytics by default with a persistent opt-out available in privacy settings.
- Explicit decline, Global Privacy Control, Do Not Track, and the existing analytics opt-out cookie override regional defaults everywhere.
- Show an accessible allow/decline banner where opt-in is required and no preference exists. Keep settings available at `/legal?tab=privacy`.
- Resolve region through a same-origin, uncached endpoint. Use Vercel-provided headers on Vercel. For self-hosting, accept only explicitly configured country/subdivision headers that the hosting edge overwrites. Do not use browser language/timezone or request location permission.
- Return only the consent requirement to the browser; do not send IP addresses or location details to Mixpanel.
- Discard interactions before consent; do not queue or replay them after acceptance.
- Recheck region per page load; never persist a regional exemption. Unknown locations remain gated.

This is a proposed implementation policy for confirmation, not a conclusion about applicable law. Additional regional requirements can be added to the policy.

## Event plan

Preserve existing event names to avoid fragmenting any existing reports. New events use snake_case. A migration of existing names would need a separate coordinated report update.

Every event includes `page` (normalized route, no query or hash), `surface` (`landing`, `dashboard`, or `affiliate`), and `platform` (`web`). Keep the existing SDK browser/device context, but suppress full URLs, referrers, IP-based enrichment, and automatic campaign capture. Do not collect form values, prompts, emails, names, tokens, arbitrary link URLs, or payment details. Keep autocapture and session replay off.

| Event | Exact trigger | Additional properties | Implementation location |
|---|---|---|---|
| `Page Viewed` | Eligible route changes, after consent and identity sync; one per navigation | `referred`: boolean; `previous_page`: normalized route when available | `src/shared/analytics-view.tsx` |
| `Signup CTA Clicked` | Existing signup CTA activated | optional `location`: controlled placement label | `src/discovery/CreativeHero.jsx`, `src/discovery/Showcase.jsx` |
| `Email Signup Completed` | Successful email account creation, after resolving and identifying the backend user ID | `sign_up_method`: `email` | Dashboard login form and affiliate registration handler |
| `Gallery Expanded` | Gallery show-more control activated | none | `src/discovery/ImageCollections.jsx` |
| `Plan Selected` | Pricing plan action activated | `plan`: plan code string | `src/components/Pricing.jsx` |
| `Checkout Opened` | Checkout API succeeds and returned payment URL passes validation, before redirect | `plan`: string; `priority`: boolean | `app/(dashboard)/dashboard/checkout/checkout-start.tsx` |
| `Playground Request Accepted` | Submission response contains a generation ID or supported job/poll identifiers | `product`: product code string | `src/dashboard/components/playground-client.tsx` |
| `Affiliate Tab Viewed` | Affiliate tab changed | `tab`: controlled tab name | `src/affiliate/components/affiliate-portal.tsx` |
| `Referral Link Copied` | Clipboard write succeeds | none | `src/affiliate/components/affiliate-portal.tsx` |
| `page_scroll_depth_reached` | First crossing of each 25%, 50%, 75%, 100% milestone on a scrollable marketing page; once per page view | `depth_percent`: number | Shared analytics view |
| `showcase_sample_played` | User starts a video or voice sample | `media_type`: `video` or `audio`; `sample_id`: controlled catalog ID | `src/discovery/Showcase.jsx` |

Use page transitions and scroll milestones to explore navigation and engagement. Do not add unrestricted click or form autocapture. Do not infer signup from an OAuth return: the external auth backend must provide an authoritative new-account signal before OAuth signup completion can be tracked correctly.

## Identity and delivery

- Use the backend's stable account ID, never email. Identify after authentication and before signup/conversion tracking; restore identity from verified session data.
- Reset on logout and before switching between account IDs. Keep anonymous-to-authenticated bridging through the SDK device ID.
- If a signup succeeds but the identity request fails, preserve the signup outcome in the UI; analytics must not block authentication. Do not send an unidentified signup completion or retry registration for analytics.
- Create only minimal identified profiles if needed for cohort reports; no personal attributes. Group Analytics is outside this initial scope unless requested.
- Send redirect-bound conversion events with SDK-supported immediate beacon delivery. Analytics must never delay or prevent checkout.
- Keep initialization singleton and ensure React Strict Mode does not duplicate page/conversion events. Consent revocation must stop pending sends and clear analytics persistence.

## Configuration and rollout

- Set token and `NEXT_PUBLIC_MIXPANEL_REGION=US` in local configuration and document the build-time deployment settings. Do not hardcode the token in application code.
- Keep `.env.example` safe for new checkouts; use a separate dev token if provided. The supplied token's dev/production role is unconfirmed; do not fabricate a second project.
- Add trusted geo header configuration for self-hosting; default to consent required if unavailable.
- Existing Google Analytics is a separate implementation. Do not silently modify its behavior as part of this Mixpanel integration. Its current independent loading policy should be reviewed if regional consent is intended to cover all analytics.
- Document event triggers, consent, identity, and extension rules in the existing `AGENTS.md` without replacing its contents.

## Validation and external follow-up

- Automated checks: regional policy matrix (regulated, other, unknown, missing subdivision); no SDK initialization before opt-in; explicit opt-out and privacy signal precedence; consent revocation; identity-before-signup ordering; redirect delivery; normalized pages and navigation deduplication.
- Run lint, typecheck, and production build as supported by this checkout.
- In the Mixpanel project, verify Simplified ID Merge and project timezone. Add event/property descriptions in Lexicon; review Data Standards and Event Approval availability/settings. These require Mixpanel account access, not just a project token.
- After implementation, verify a consented event in Live View, confirm profile identity across login/logout/account switching, and query the funnel in Reports for the expected date range. Do not report Live View or governance checks as complete without observing them.
- The product/data owner and governance owner are not yet assigned. Record named owners when supplied; review event definitions before future additions.

## Approved deployment

Production currently runs on Vercel; a future migration to a private VPS is anticipated. Use Vercel geo headers now and explicitly configured trusted proxy headers on a VPS. Unknown geography always requires opt-in.

## Implementation status

Regional consent, existing conversion events, identified email signup, journey properties, marketing scroll milestones, and showcase playback are implemented. Existing event names are preserved. No personal profile attributes or Group Analytics were added. Local token/US configuration is in ignored `.env.local`; Vercel build-time variables still need configuration for rollout. Automated checks do not send events to the supplied project. Live View, Reports, identity merge settings, project timezone, Lexicon, Data Standards, Event Approval, and named governance owners remain external follow-up items requiring account access.


## Local validation results

- 97 unit tests passed, including six focused analytics tests.
- Both production HTTP integration tests passed, including consent endpoint cache/privacy checks.
- Production build and TypeScript passed. Lint passed with four pre-existing warnings.
- Browser check: consent banner rendered correctly, decline survived reload, and privacy settings reflected the declined choice.
- No test events were sent to the supplied Mixpanel project; Live View and Reports remain unverified.
