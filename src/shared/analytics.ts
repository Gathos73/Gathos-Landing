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
type Preference = "allow" | "decline" | "undecided" | "disabled";
let client: Mixpanel | undefined;
let loading: Promise<void> | undefined;

export function preference(): Preference {
  if (!analyticsConfigured || typeof window === "undefined") return "disabled";
  if (navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
      || document.cookie.split("; ").includes("ga-optout=1")) return "disabled";
  try {
    const value = localStorage.getItem(preferenceKey);
    return value === "allow" || value === "decline" ? value : "undecided";
  } catch { return "disabled"; }
}

function stopTracking() {
  if (client && !client.has_opted_out_tracking()) client.opt_out_tracking({ delete_user: false });
}

export function choosePreference(value: "allow" | "decline") {
  try { localStorage.setItem(preferenceKey, value); } catch { return; }
  if (value === "decline") stopTracking();
  window.dispatchEvent(new Event(preferenceEvent));
}

export function subscribePreference(listener: () => void) {
  function refresh() {
    if (preference() !== "allow") stopTracking();
    listener();
  }
  function onStorage(event: StorageEvent) {
    if (!event.key || event.key === preferenceKey) refresh();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(preferenceEvent, refresh);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(preferenceEvent, refresh);
  };
}

function withClient(run: (sdk: Mixpanel) => void) {
  if (preference() !== "allow") return;
  loading ??= import("mixpanel-browser/dist/mixpanel-core.cjs.js").then(({ default: sdk }) => {
    if (preference() !== "allow") { loading = undefined; return; }
    const config = {
      api_host: host, persistence: "localStorage" as const, cross_subdomain_cookie: false,
      ip: false, autocapture: false, track_pageview: false, record_sessions_percent: 0,
      save_referrer: false, store_google: false, skip_first_touch_marketing: true, track_marketing: false,
      property_blacklist: ["$current_url", "$referrer", "$referring_domain", "$initial_referrer", "$initial_referring_domain", "mp_keyword"],
    };
    sdk.init(token!, config);
    client = sdk;
  });
  void loading.then(() => {
    if (!client || preference() !== "allow") return;
    if (client.has_opted_out_tracking()) client.opt_in_tracking({ track: () => {} });
    run(client);
  }).catch(() => { loading = undefined; });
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

type Events = {
  "Page Viewed": { referred: boolean };
  "Signup CTA Clicked": undefined;
  "Email Signup Completed": undefined;
  "Gallery Expanded": undefined;
  "Plan Selected": { plan: string };
  "Checkout Opened": { plan: string; priority: boolean };
  "Playground Request Accepted": { product: string };
  "Affiliate Tab Viewed": { tab: string };
  "Referral Link Copied": undefined;
};
export function track<E extends keyof Events>(event: E, properties?: Events[E]) {
  if (typeof window === "undefined") return;
  const page = pageName(window.location.pathname);
  if (!page) return;
  const surface = page.startsWith("/dashboard") ? "dashboard" : page === "/affiliate" ? "affiliate" : "landing";
  withClient(sdk => sdk.track(event, { ...properties, page, surface }));
}

// Undefined on public pages preserves the shared browser identity. Null means the server verified a signed-out session.
export function syncIdentity(userId?: string | null) {
  if (userId === undefined) return;
  withClient(sdk => {
    const previous = sdk.get_property("$user_id");
    if (previous && previous !== userId) sdk.reset();
    if (userId && previous !== userId) sdk.identify(userId);
  });
}
