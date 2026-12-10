import { captureTrackingConsent, preference, subscribePreference, syncIdentity, trackLifecycle } from "./analytics";
import { checkoutEvents, checkoutTransitionEvents, jobModality, playgroundCompletion, subscriptionChanges, subscriptionSnapshot,
  type CheckoutConfirmation, type LifecycleEvent, type SubscriptionSnapshot } from "./analytics-events";
import type { ApiKeyRecord, DashboardUser } from "../dashboard/lib/types";

function readSnapshot(userId: string): SubscriptionSnapshot | null {
  try {
    const value = JSON.parse(localStorage.getItem(`gathos:analytics-subscription:${userId}`) || "null");
    return value && typeof value.plan === "string" && "id" in value ? value : null;
  } catch { return null; }
}

export function observeSubscription(user: DashboardUser) {
  if (preference() !== "allow") return;
  void syncIdentity(user.userId, user);
  const previous = readSnapshot(user.userId), current = subscriptionSnapshot(user);
  const changes = subscriptionChanges(previous, current);
  for (const item of changes) {
    const key = item.event === "Subscription Canceled" ? `${current.id}:${current.cancelled_at || current.status}` : current.id!;
    void trackLifecycle(user.userId, item, key);
  }
  if (changes.some(item => item.event === "Subscription Started" || item.event === "Subscription Upgraded") && user.subscription_trial_ends_at) {
    for (const item of checkoutEvents({ status: "trial_active", trial_ends_at: user.subscription_trial_ends_at }, current)) {
      if (item.event === "Trial Started") void trackLifecycle(user.userId, item, current.id!);
    }
  }
  try { localStorage.setItem(`gathos:analytics-subscription:${user.userId}`, JSON.stringify(current)); } catch { /* Optional transition context. */ }
}

// Baseline a consented account immediately; react to later permission changes without replaying old states.
export function watchSubscription(user: DashboardUser) {
  observeSubscription(user);
  return subscribePreference(() => observeSubscription(user));
}

export async function trackCheckoutConfirmation(checkout: string, result: CheckoutConfirmation, resolveUser: () => Promise<DashboardUser | undefined>) {
  const permission = captureTrackingConsent();
  if (permission === null || result.offer_redemption || !["confirmed", "trial_active"].includes(result.status)) return;
  try {
    const user = await resolveUser();
    if (!user || captureTrackingConsent() !== permission) return;
    void syncIdentity(user.userId, user);
    const current = subscriptionSnapshot(user), previous = readSnapshot(user.userId);
    for (const item of checkoutTransitionEvents(previous, current, result)) {
      void trackLifecycle(user.userId, item, current.id || checkout);
    }
    observeSubscription(user);
  } catch { /* Payment confirmation remains successful if analytics fails. */ }
}

export function trackApiKeyCreated(user: DashboardUser, key: ApiKeyRecord) {
  void trackLifecycle(user.userId, { event: "API Credentials Created", properties: {
    auth_method: "api_key", key_type: "product_api_key", credentials_created_at: key.created_at,
    scopes_configured: key.product_codes?.length ? key.product_codes : [key.type],
  } }, key.id);
}

export function trackPlaygroundSubmitted(userId: string, product: string, id: string, requestId: string) {
  const modality = jobModality(product);
  if (!modality) return;
  void trackLifecycle(userId, { event: "Async Job Submitted", properties: {
    job_modality: modality, async_request_id: requestId, usage_source: "dashboard",
  } }, id);
}

export function trackPlaygroundCompleted(userId: string, product: string, id: string, hasOutput: boolean, startedAt?: number, outputCount?: number) {
  for (const item of playgroundCompletion(product, hasOutput, startedAt, outputCount)) void trackLifecycle(userId, item, id);
}

export function trackPlaygroundThrottled(userId: string, product: string, retryAfter?: number) {
  const modality = jobModality(product);
  if (!modality) return;
  const item: LifecycleEvent = { event: "Rate Limit Pressure Detected", properties: {
    job_modality: modality, limit_type: "request_rate", limit_severity: "throttled",
    ...(retryAfter === undefined ? {} : { retry_after_seconds: retryAfter }),
  } };
  void trackLifecycle(userId, item, crypto.randomUUID());
}
