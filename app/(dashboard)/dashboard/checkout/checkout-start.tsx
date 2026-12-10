"use client";

import { track } from "@/shared/analytics";
import { dashboardPath } from "@/dashboard/lib/paths";

import { planReviewPath, purchaseQuery } from "@/dashboard/lib/purchase";
import Link from "@/dashboard/components/link";
import { useEffect, useRef, useState } from "react";
import { DashboardApiError, dashboardRequest, jsonRequest } from "@/dashboard/lib/client-api";

type CheckoutResponse = { url?: string; checkout_id: string; discount_code?: string; completed?: boolean };

export function CheckoutStart({ plan, userId, cancelled, coupon, priorityPlan = false }: { coupon?: string; priorityPlan?: boolean; plan: string; userId: string; cancelled: boolean }) {
  const pending = useRef<Promise<CheckoutResponse> | null>(null);
  const requestId = useRef<string | null>(null);
  const refreshedStaleCheckout = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(!cancelled);
  const shouldStart = !cancelled || attempt > 0;

  useEffect(() => {
    if (!shouldStart) return;
    let active = true;
    const storageKey = `gathos-checkout:${userId}:${plan}:${priorityPlan ? "priority" : "standard"}${coupon ? ":" + coupon : ""}`;
    if (!requestId.current) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
        if (saved && typeof saved.id === "string" && Date.now() - saved.createdAt < 23 * 60 * 60 * 1000) {
          requestId.current = saved.id;
        }
      } catch {
        // A tab can still purchase when browser storage is unavailable.
      }
      if (!requestId.current) {
        requestId.current = crypto.randomUUID();
        try {
          sessionStorage.setItem(storageKey, JSON.stringify({ id: requestId.current, createdAt: Date.now() }));
        } catch {
          // The in-memory reference keeps retries stable in this page.
        }
      }
    }
    pending.current ||= dashboardRequest<CheckoutResponse>(
      "/api/auth/checkout",
      jsonRequest({ plan, priority_plan: priorityPlan, discount_code: coupon, request_id: requestId.current }, { method: "POST" }),
    );
    const request = pending.current;
    void request.then(async (result) => {
      if (!active) return;
      if (result.completed) {
        window.location.replace(dashboardPath("/checkout/success?checkout=" + encodeURIComponent(result.checkout_id)));
        return;
      }
      if (coupon && result.discount_code !== coupon) {
        throw new Error("Your offer could not be confirmed. Please retry before continuing to payment.");
      }
      const target = new URL(result.url || "");
      if (target.protocol !== "https:" || !["checkout.dodopayments.com", "test.checkout.dodopayments.com"].includes(target.hostname) || target.username || target.password) {
        throw new Error("The payment link could not be verified. Please try again.");
      }
      await Promise.race([
        track("Checkout Opened", { plan, priority: priorityPlan }),
        new Promise<void>(resolve => window.setTimeout(resolve, 250)),
      ]);
      if (active) window.location.assign(target.toString());
    }).catch((failure: unknown) => {
      if (!active) return;
      if (failure instanceof DashboardApiError && failure.status === 401) {
        window.location.replace(dashboardPath(`/login?${purchaseQuery(plan, priorityPlan, false, coupon)}`));
        return;
      }
      pending.current = null;
      if (failure instanceof DashboardApiError && failure.code === "checkout_stale" && !refreshedStaleCheckout.current) {
        refreshedStaleCheckout.current = true;
        requestId.current = null;
        try { sessionStorage.removeItem(storageKey); } catch { /* Storage may be unavailable. */ }
        setAttempt((value) => value + 1);
        return;
      }
      setLoading(false);
      setError(failure instanceof Error ? failure.message : "Checkout could not be opened. Please try again.");
    });
    return () => { active = false; };
  }, [plan, userId, coupon, priorityPlan, shouldStart, attempt]);

  function retry() {
    setError("");
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  return (
    <main className="purchase-page">
      <Link className="purchase-brand" href="/">Gathos</Link>
      <div className="purchase-content" aria-live="polite">
        <p className="eyebrow">Secure checkout</p>
        <h1>{loading ? "Opening Dodo Payments…" : cancelled ? "Payment wasn’t completed" : "Checkout needs your attention"}</h1>
        <p>{error || (loading ? "You’ll enter your payment details on Dodo Payments." : "You can return to checkout when you’re ready.")}</p>
        {!loading && <button className="button button-primary" type="button" onClick={retry}>Continue to Dodo Payments</button>}
        <Link className="purchase-secondary" href={planReviewPath(plan, priorityPlan, coupon)}>Review your plan</Link>
      </div>
    </main>
  );
}
