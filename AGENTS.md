<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Analytics Tracking — Mixpanel

Mixpanel is the product analytics tool for this Next.js/React web app. Use the existing direct `mixpanel-browser` SDK (^2.87.0); no CDP. Do not add analytics libraries or additional SDK instances. Existing Google Analytics is separate; do not silently change it.

## Before adding or modifying tracking

Read `MIXPANEL_TRACKING_PLAN.md` and `src/shared/analytics.ts`. Confirm SDK, consent policy, authoritative success trigger, and identity ordering. Reuse existing events rather than duplicate their meaning.

## Tech stack and initialization

- Platform: Next.js (Pages Router marketing, App Router dashboard/affiliate), React, TypeScript/JavaScript.
- Method: direct client SDK through `src/shared/analytics.ts`, imported only after tracking is permitted.
- Token: `NEXT_PUBLIC_MIXPANEL_TOKEN` in deployment build-time environment; local value in ignored `.env.local`. Region: `NEXT_PUBLIC_MIXPANEL_REGION=US`.
- Regional policy: `src/shared/analytics-policy.ts` and `/api/analytics/consent`. Vercel uses its geo headers; VPS uses explicitly configured trusted proxy headers. Unknown location requires consent.
- Opt-in required for EU/EEA, UK, CH, California and unknown locations. Elsewhere automatic tracking is permitted by the approved plan. Explicit decline, DNT, GPC, and `ga-optout=1` override tracking everywhere.
- UI: `src/shared/analytics-view.tsx`; privacy settings at `/legal?tab=privacy`. Never initialize, persist analytics IDs, or send events before permission. Never replay pre-consent interactions.
- No autocapture, session replay, full URL/referrer capture, or IP-based enrichment.

## Identity

Use `syncIdentity` and `trackEmailSignup` from the shared module. Stable backend account ID only, never email. Identify after account creation/authentication and before conversion events. Dashboard session restore uses `AppAnalytics`; affiliate IDs are the same backend user IDs. Reset on logout and before account switching. Undefined public-page identity preserves anonymous bridging; null denotes a verified signed-out session.

- Dashboard signup: `app/(dashboard)/dashboard/login/login-form.tsx`; authoritative `/api/auth/me` lookup after registration.
- Affiliate signup: `src/affiliate/components/affiliate-portal.tsx`; authoritative `/auth/me` account lookup after registration.
- Logout: dashboard `src/dashboard/components/profile-card.tsx` and affiliate portal.
- Do not infer OAuth signup from a redirect: the external backend must report a new-account signal.
- Analytics failures must never fail registration, authentication, generation, or checkout.

## Tracking plan

Existing event names remain unchanged for report compatibility. New events/properties use snake_case and fixed names; numeric/boolean values keep their types. All events include normalized `page`, controlled `surface`, and `platform=web`.

| Event | Successful trigger | Properties beyond common context | File |
|---|---|---|---|
| `Page Viewed` | Eligible navigation after consent and identity sync | `referred`, optional normalized `previous_page` | `src/shared/analytics-view.tsx` |
| `Signup CTA Clicked` | Signup CTA activated | none | `src/discovery/CreativeHero.jsx`, `src/discovery/Showcase.jsx` |
| `Email Signup Completed` | Email registration succeeds and authenticated ID is resolved | `sign_up_method=email` | Dashboard login form, affiliate portal |
| `Gallery Expanded` | Show more activated | none | `src/discovery/ImageCollections.jsx` |
| `Plan Selected` | Plan CTA activated | `plan` | `src/components/Pricing.jsx` |
| `Checkout Opened` | Verified checkout URL received, before redirect | `plan`, `priority` | `app/(dashboard)/dashboard/checkout/checkout-start.tsx` |
| `Playground Request Accepted` | Backend returns supported generation/job identifiers | `product` | `src/dashboard/components/playground-client.tsx` |
| `Affiliate Tab Viewed` | Tab changes | `tab` | Affiliate portal |
| `Referral Link Copied` | Clipboard write succeeds | none | Affiliate portal |
| `page_scroll_depth_reached` | Marketing page first crosses 25/50/75/100% in a view | numeric `depth_percent` | Shared analytics view |
| `showcase_sample_played` | Sample starts playing | `media_type`, controlled `sample_id` | `src/discovery/Showcase.jsx` |

## Adding events and verification

1. Review the approved tracking plan and define one precise meaning, trigger, and minimal properties.
2. Extend the typed shared event map; call shared `track` close to the successful action. Identify first for authenticated conversions.
3. Never send prompts, form contents, emails, names, keys, IDs from arbitrary URLs, payment details, or dynamic event names. Omit inapplicable properties.
4. Preserve immediate beacon delivery for redirect-bound events and reset behavior on logout.
5. Update this table and the tracking plan. Run `npm run test:analytics`, typecheck, lint, and appropriate build/integration checks.
6. Verify in Mixpanel Live View and Reports after deployment. A project token alone does not grant reporting/admin access. Do not claim these checks or governance settings passed without observing them.

Named data/governance owners, Live View verification, project timezone/identity merge review, and Lexicon/Data Standards/Event Approval setup remain pending account access. Checkout opened is intent, not revenue; playground accepted is not generation completion.
