import type { DashboardUser } from "../dashboard/lib/types";

export type LifecycleEvents = {
  "Account Created": { signup_method: "email" | "affiliate" };
  "Trial Started": { trial_days?: number; credit_card_required: boolean; trial_start_date?: string; plan: string };
  "API Credentials Created": { auth_method: "api_key"; key_type: "product_api_key"; credentials_created_at: string; scopes_configured: string[] };
  "Subscription Started": { plan: string; effective_date: string; monthly_price_usd?: number };
  "Subscription Upgraded": { from_plan: string; to_plan: string; effective_date: string; monthly_price_usd?: number };
  "Subscription Canceled": { plan_at_cancellation: string; cancellation_date?: string };
  "Async Job Submitted": { job_modality: string; async_request_id: string; usage_source: "dashboard" };
  "Async Job Succeeded": { job_modality: string; output_asset_count?: number; job_latency_seconds?: number };
  "Usage Event Recorded": { job_modality: string; assets_shipped_count?: number; usage_source: "dashboard"; event_time: string };
  "Rate Limit Pressure Detected": { limit_type: "request_rate"; limit_severity: "throttled"; job_modality: string; retry_after_seconds?: number };
};
export type LifecycleEvent = { [E in keyof LifecycleEvents]: { event: E; properties: LifecycleEvents[E] } }[keyof LifecycleEvents];

export type SubscriptionSnapshot = {
  plan: string; id: string | null; source: string | null; status: string | null;
  starts_at: string | null; cancelled_at: string | null; monthly_price_usd?: number;
};
export function subscriptionSnapshot(user: DashboardUser): SubscriptionSnapshot {
  const details = user.plan_details;
  return {
    plan: user.plan, id: user.subscription?.id ?? null,
    source: user.subscription?.source ?? null, status: user.subscription?.status ?? null,
    starts_at: user.subscription?.starts_at ?? null, cancelled_at: user.subscription?.cancelled_at ?? null,
    ...(details && details.currency === "USD" && details.billing_interval === "month" && details.price_minor > 0
      ? { monthly_price_usd: details.price_minor / 100 } : {}),
  };
}

export function paidSubscription(snapshot: SubscriptionSnapshot) {
  return Boolean(snapshot.id && snapshot.source && ["paid", "business"].includes(snapshot.source));
}

export function subscriptionChanges(previous: SubscriptionSnapshot | null, current: SubscriptionSnapshot): LifecycleEvent[] {
  if (!previous || !paidSubscription(current)) return [];
  const events: LifecycleEvent[] = [];
  if ((current.cancelled_at && current.cancelled_at !== previous.cancelled_at)
      || (current.status === "cancelled" && previous.status !== "cancelled")) {
    events.push({ event: "Subscription Canceled", properties: {
      plan_at_cancellation: previous.id === current.id ? previous.plan : current.plan,
      ...(current.cancelled_at ? { cancellation_date: current.cancelled_at } : {}),
    } });
  }
  if (current.status !== "active" || !current.starts_at) return events;
  const price = current.monthly_price_usd === undefined ? {} : { monthly_price_usd: current.monthly_price_usd };
  if (!paidSubscription(previous)) {
    events.push({ event: "Subscription Started", properties: { plan: current.plan, effective_date: current.starts_at, ...price } });
  } else {
    const ranks: Record<string, number> = { starter: 0, pro: 1, creator: 2, pro_plus: 2, business: 3, enterprise: 3 };
    if (ranks[current.plan] > ranks[previous.plan]) events.push({ event: "Subscription Upgraded", properties: {
      from_plan: previous.plan, to_plan: current.plan, effective_date: current.starts_at, ...price,
    } });
  }
  return events;
}

export type CheckoutConfirmation = { status: string; offer_redemption?: boolean; trial_ends_at?: string | null };
export function checkoutEvents(result: CheckoutConfirmation, current: SubscriptionSnapshot): LifecycleEvent[] {
  if (result.offer_redemption || !["confirmed", "trial_active"].includes(result.status)
      || !paidSubscription(current) || current.status !== "active" || !current.starts_at) return [];
  const events: LifecycleEvent[] = [{ event: "Subscription Started", properties: {
    plan: current.plan, effective_date: current.starts_at,
    ...(current.monthly_price_usd === undefined ? {} : { monthly_price_usd: current.monthly_price_usd }),
  } }];
  // trial_active is the provider-confirmed successful trial setup, with no initial charge.
  if (result.status === "trial_active" && result.trial_ends_at) {
    const end = Date.parse(result.trial_ends_at), start = Date.parse(current.starts_at);
    if (Number.isFinite(end) && Number.isFinite(start) && end > start) events.push({ event: "Trial Started", properties: {
      plan: current.plan, credit_card_required: true, trial_start_date: current.starts_at,
      trial_days: Math.round((end - start) / 86_400_000),
    } });
  }
  return events;
}

export function checkoutTransitionEvents(previous: SubscriptionSnapshot | null, current: SubscriptionSnapshot, result: CheckoutConfirmation): LifecycleEvent[] {
  if (result.offer_redemption || !["confirmed", "trial_active"].includes(result.status)) return [];
  const changes = subscriptionChanges(previous, current);
  const alreadySubscribed = previous && previous.id === current.id && paidSubscription(previous);
  const upgrading = changes.some(item => item.event === "Subscription Upgraded");
  const seen = new Set<string>();
  return [...changes, ...checkoutEvents(result, current)].filter(item => {
    if (item.event === "Subscription Started" && (alreadySubscribed || upgrading)) return false;
    if (seen.has(item.event)) return false;
    seen.add(item.event);
    return true;
  });
}

export function jobModality(product: string) {
  return ({ image: "image_generate", image2image: "image_edit", tts: "tts", stt: "stt", video: "video_generate" } as Record<string, string>)[product];
}

export function playgroundCompletion(product: string, hasOutput: boolean, startedAt?: number, outputCount?: number): LifecycleEvent[] {
  const modality = jobModality(product);
  if (!modality || !hasOutput) return [];
  return [
    { event: "Async Job Succeeded", properties: { job_modality: modality, ...(outputCount === undefined ? {} : { output_asset_count: outputCount }),
      ...(startedAt === undefined ? {} : { job_latency_seconds: Math.max(0, (Date.now() - startedAt) / 1000) }) } },
    { event: "Usage Event Recorded", properties: { job_modality: modality, ...(outputCount === undefined ? {} : { assets_shipped_count: outputCount }),
      usage_source: "dashboard", event_time: new Date().toISOString() } },
  ];
}
