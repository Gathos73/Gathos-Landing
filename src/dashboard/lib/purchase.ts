import type { DashboardUser } from "./types";

const PLAN_CODE = /^[a-z][a-z0-9_]{1,79}$/;
const CHECKOUT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const CREATOR_COUPON = "GATHOS50";

export function hasCurrentPlan(user: DashboardUser | null, code: string) {
  if (!user || user.plan !== code || user.plan_details?.retired) return false;
  return Boolean(user.access_active || user.entitlement_status === "on_hold");
}

export function creatorCoupon(plan: string | null, priority: boolean, coupon?: string) {
  return plan === "creator" && !priority && coupon === CREATOR_COUPON ? CREATOR_COUPON : undefined;
}

export function planReviewPath(plan: string, priority = false, coupon?: string) {
  const query = priority ? "?priority=1" : creatorCoupon(plan, priority, coupon) ? `?coupon=${CREATOR_COUPON}` : "";
  return `/plans/${encodeURIComponent(plan)}${query}`;
}

export function safeLoginDestination(returnTo: string | string[] | undefined, plan: string | null, checkout: string | null, priority = false, cancelled = false, coupon?: string): string {
  if (typeof returnTo === "string" && /^\/mcp\/connect\?request=[A-Za-z0-9_-]{43}$/.test(returnTo)) return returnTo;
  if (typeof returnTo === "string" && (returnTo === "/desktop-login" || returnTo === "/desktop-login?resume=1")) return returnTo;
  if (typeof returnTo === "string" && /^\/redeem\/[0-9a-f-]{36}\.[0-9a-f]{64}$/.test(returnTo)) return returnTo;
  return purchaseDestination(plan, checkout, priority, cancelled, coupon);
}

export function selectedPlan(value: string | undefined): string | null {
  return typeof value === "string" && PLAN_CODE.test(value) ? value : null;
}

export function selectedCheckout(value: string | undefined): string | null {
  return typeof value === "string" && CHECKOUT_ID.test(value) ? value : null;
}

export function purchaseDestination(plan: string | null, checkout: string | null = null, priority = false, cancelled = false, coupon?: string): string {
  if (checkout) return `/checkout/success?checkout=${encodeURIComponent(checkout)}`;
  return plan ? `/checkout?${purchaseQuery(plan, priority, cancelled, coupon)}` : "/";
}

export function purchaseQuery(plan: string, priority = false, cancelled = false, coupon?: string): string {
  const query = new URLSearchParams({ plan });
  if (priority) query.set("priority", "1");
  if (cancelled) query.set("cancelled", "1");
  const discount = creatorCoupon(plan, priority, coupon);
  if (discount) query.set("coupon", discount);
  return query.toString();
}
