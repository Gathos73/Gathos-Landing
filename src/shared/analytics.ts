import type { LifecycleEvent, LifecycleEvents } from "./analytics-events";
import type { Mixpanel } from "mixpanel-browser";

const token = process.env.NEXT_PUBLIC_MIXPANEL_TOKEN?.trim();
const hosts: Record<string, string> = {
  US: "https://api-js.mixpanel.com",
  EU: "https://api-eu.mixpanel.com",
  IN: "https://api-in.mixpanel.com",
};
const host = hosts[(process.env.NEXT_PUBLIC_MIXPANEL_REGION || "").toUpperCase()];
export const analyticsConfigured = Boolean(token && host);
const preferenceKey = "gathos:product-analytics";
const preferenceEvent = "gathos:analytics-preference";
type Preference = "allow" | "decline" | "undecided" | "disabled" | "loading";
let regionRequiresConsent: boolean | undefined;
let policyRequest: Promise<void> | undefined;
let consentVersion = 0;
let client: Mixpanel | undefined;
let loading: Promise<void> | undefined;
export type AnalyticsUserProfile = { name?: string | null; email?: string | null };
let lastProfile: string | undefined;
let identifiedUserId: string | undefined;

export function preference(): Preference {
  if (!analyticsConfigured || typeof window === "undefined") return "disabled";
  if (navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
      || document.cookie.split("; ").includes("ga-optout=1")) return "disabled";
  try {
    const value = localStorage.getItem(preferenceKey);
    if (value === "allow" || value === "decline") return value;
    if (regionRequiresConsent === undefined) return "loading";
    return regionRequiresConsent ? "undecided" : "allow";
  } catch { return "disabled"; }
}

function stopTracking() {
  lastProfile = undefined;
  identifiedUserId = undefined;
  if (client && !client.has_opted_out_tracking()) client.opt_out_tracking({ delete_user: false });
}

export function choosePreference(value: "allow" | "decline") {
  try { localStorage.setItem(preferenceKey, value); } catch { return; }
  consentVersion++;
  if (value === "decline") {
    stopTracking();
    lifecycleSent.clear();
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key?.startsWith("gathos:analytics-")) localStorage.removeItem(key);
      }
    } catch { /* Optional event/snapshot persistence. */ }
    try { sessionStorage.removeItem("gathos:analytics-page"); } catch { /* Optional journey context. */ }
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

export function resolveConsentPolicy() {
  if (typeof window === "undefined" || !analyticsConfigured) return Promise.resolve();
  policyRequest ??= fetch("/api/analytics/consent", { cache: "no-store", signal: AbortSignal.timeout(4000) })
    .then(async response => {
      if (!response.ok) throw new Error("Consent policy unavailable");
      const policy = await response.json();
      regionRequiresConsent = policy.requires_consent !== false;
    }).catch(() => { regionRequiresConsent = true; })
    .then(() => { window.dispatchEvent(new Event(preferenceEvent)); });
  return policyRequest;
}

export function subscribePreference(listener: () => void) {
  void resolveConsentPolicy();
  function refresh() {
    if (preference() !== "allow") stopTracking();
    listener();
  }
  function onStorage(event: StorageEvent) {
    if (!event.key || event.key === preferenceKey) { consentVersion++; refresh(); }
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(preferenceEvent, refresh);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(preferenceEvent, refresh);
  };
}

function withClient(run: (sdk: Mixpanel) => void): Promise<void> {
  if (preference() !== "allow") return Promise.resolve();
  const version = consentVersion;
  const execute = () => {
    if (!client || preference() !== "allow" || version !== consentVersion) return;
    if (client.has_opted_out_tracking()) client.opt_in_tracking({ track: () => {} });
    run(client);
  };
  // Synchronous when warm, particularly for logout and redirect-bound events.
  if (client) {
    try { execute(); } catch { /* Analytics must not break product actions. */ }
    return Promise.resolve();
  }
  loading ??= import("mixpanel-browser/dist/mixpanel-core.cjs.js").then(({ default: sdk }) => {
    if (preference() !== "allow") { loading = undefined; return; }
    const config = {
      api_host: host, persistence: "localStorage" as const, cross_subdomain_cookie: false,
      // User-approved approximate City/Region/Country enrichment; SDK loads only after permission.
      ip: true, autocapture: false, track_pageview: false, record_sessions_percent: 0,
      batch_requests: false,
      save_referrer: false, store_google: false, skip_first_touch_marketing: true, track_marketing: false,
      property_blacklist: ["$current_url", "$referrer", "$referring_domain", "$initial_referrer", "$initial_referring_domain", "mp_keyword"],
    };
    sdk.init(token!, config);
    client = sdk;
  });
  return loading.then(execute).catch(() => { loading = undefined; });
}

const fixedPages = new Set([
  "/", "/legal", "/tools", "/tools/savings-calculator", "/tools/ai-pricing-tracker", "/data-deletion", "/data-deletion/status",
  "/docs", "/docs/skills", "/affiliate", "/dashboard", "/dashboard/login", "/dashboard/api-keys", "/dashboard/voices",
  "/dashboard/voices/new", "/dashboard/profile", "/dashboard/priority-support", "/dashboard/subscription", "/dashboard/playground",
  "/dashboard/generations", "/dashboard/checkout", "/dashboard/checkout/success",
]);
export function pageName(pathname: string) {
  const path = pathname.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  if (fixedPages.has(path)) return path;
  if (/^\/dashboard\/generations\/[^/]+$/.test(path)) return "/dashboard/generations/:id";
  if (/^\/dashboard\/plans\/[^/]+$/.test(path)) return "/dashboard/plans/:plan";
  const match = /^\/(blog|compare|skills|for|alternatives|industry|voice)(\/[^/]+)?$/.exec(path);
  return match ? "/" + match[1] + (match[2] ? "/:article" : "") : null;
}

export type PlanSummaryProperties = {
  plan: string; plan_name: string; priority: boolean; coupon_applied: boolean; coupon_code?: string;
  price_minor: number; discounted_price_minor?: number; currency: string; billing_interval: string;
};
export type PlanSummaryVisitProperties = PlanSummaryProperties & { plan_summary_visit_id: string };
type Events = LifecycleEvents & {
  "Plan Summary Viewed": PlanSummaryVisitProperties;
  "Plan Summary Continue Clicked": PlanSummaryVisitProperties & { duration_seconds: number };
  "Plan Summary Abandoned": PlanSummaryVisitProperties & { duration_seconds: number; exit_reason: "navigation" | "page_exit" | "inactivity" };
  "Page Viewed": { referred: boolean; previous_page?: string };
  "Signup CTA Clicked": undefined;
  "Gallery Expanded": undefined;
  "Plan Selected": { plan: string };
  "Checkout Opened": { plan: string; priority: boolean };
  "Affiliate Tab Viewed": { tab: string };
  "Referral Link Copied": undefined;
  "Page Scroll Depth Reached": { depth_percent: number };
  "Showcase Sample Played": { media_type: "audio" | "video"; sample_id: string };
};
export function track<E extends keyof Events>(event: E, properties?: Events[E]) {
  if (typeof window === "undefined") return;
  const page = pageName(window.location.pathname);
  if (!page) return;
  const surface = page.startsWith("/dashboard") ? "dashboard" : page === "/affiliate" ? "affiliate" : "landing";
  return withClient(sdk => sdk.track(event, { ...properties, page, surface, platform: "web", ...userContext(sdk) }, {
    send_immediately: true,
    ...(event === "Checkout Opened" || event === "Plan Selected" || event === "Signup CTA Clicked" || event === "Account Created" || event.startsWith("Plan Summary ") ? { transport: "sendBeacon" } : {}),
  }));
}

function userContext(sdk: Mixpanel) {
  const id = sdk.get_property("$user_id");
  const identified = typeof id === "string" && id.length > 0;
  return { logged_in: identified, ...(identified ? { user_id: id } : {}) };
}

function applyIdentity(sdk: Mixpanel, userId: string | null) {
  const previous = sdk.get_property("$user_id");
  if (previous && previous !== userId) {
    sdk.reset();
    identifiedUserId = undefined;
    lastProfile = undefined;
  }
  // Persisted IDs still need identify() once per SDK boot to flush People profile updates.
  if (userId && (previous !== userId || identifiedUserId !== userId)) {
    sdk.identify(userId);
    identifiedUserId = userId;
  }
  if (!userId) identifiedUserId = undefined;
}

// Undefined on public pages preserves the shared browser identity. Null means the server verified a signed-out session.
export function syncIdentity(userId?: string | null, profile?: AnalyticsUserProfile) {
  if (userId === null) lastProfile = undefined;
  if (userId === undefined) return;
  return withClient(sdk => {
    applyIdentity(sdk, userId);
    if (userId && profile) {
      const name = typeof profile.name === "string" ? profile.name.trim() : "";
      const email = typeof profile.email === "string" ? profile.email.trim() : "";
      const fields = { ...(name ? { $name: name } : {}), ...(email ? { $email: email } : {}) };
      const signature = JSON.stringify([userId, fields]);
      if (Object.keys(fields).length && signature !== lastProfile) {
        sdk.people.set(fields);
        lastProfile = signature;
      }
    }
  });
}

// Capture permission before asynchronous identity/confirmation reads; never replay a revoked action.
export function captureTrackingConsent() {
  return preference() === "allow" ? consentVersion : null;
}

export async function trackEmailSignup(resolveUserId: () => Promise<string | ({ userId: string } & AnalyticsUserProfile) | undefined>, signupMethod: "email" | "affiliate" = "email") {
  const version = captureTrackingConsent();
  if (version === null) return;
  let user: string | ({ userId: string } & AnalyticsUserProfile) | undefined;
  try { user = await resolveUserId(); } catch { /* Registration already succeeded. */ }
  if (captureTrackingConsent() !== version) return;
  const userId = typeof user === "string" ? user : user?.userId;
  if (userId) {
    await syncIdentity(userId, typeof user === "object" ? user : undefined);
    await trackLifecycle(userId, { event: "Account Created", properties: { signup_method: signupMethod } }, userId);
  }
  else await track("Account Created", { signup_method: signupMethod });
}

// Fixed insert IDs plus a bounded browser ledger deduplicate polling, remounts and reloads.
export function trackLifecycle(userId: string, item: LifecycleEvent, identity: string) {
  if (typeof window === "undefined" || preference() !== "allow") return;
  const page = pageName(window.location.pathname);
  if (!page) return;
  const key = `${item.event.toLowerCase().replaceAll(" ", "_")}:${identity}`;
  const storageKey = `gathos:analytics-events:${userId}`;
  return withClient(sdk => {
    let sent: string[] = [];
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved)) sent = saved.filter((value): value is string => typeof value === "string");
    } catch { /* In-memory fallback still prevents duplicate live polls. */ }
    const memoryKey = `${userId}:${key}`;
    if (sent.includes(key) || lifecycleSent.has(memoryKey)) return;
    applyIdentity(sdk, userId);
    sdk.track(item.event, { ...item.properties, page,
      surface: page.startsWith("/dashboard") ? "dashboard" : page === "/affiliate" ? "affiliate" : "landing",
      platform: "web", ...userContext(sdk), $insert_id: `${userId}:${key}`,
    }, { send_immediately: true, transport: "sendBeacon" });
    lifecycleSent.add(memoryKey);
    if (lifecycleSent.size > 500) lifecycleSent.delete(lifecycleSent.values().next().value!);
    try { localStorage.setItem(storageKey, JSON.stringify([...sent, key].slice(-250))); } catch { /* Optional dedup persistence. */ }
  });
}
const lifecycleSent = new Set<string>();
