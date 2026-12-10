import Link from "@/dashboard/components/link";
import type { Metadata } from "next";
import { redirect } from "@/dashboard/lib/redirect";

import { AppAnalytics } from "@/shared/app-analytics";
import { getCurrentUser, isDemoMode } from "@/dashboard/lib/server-user";
import { creatorCoupon, hasCurrentPlan, purchaseQuery, selectedPlan } from "@/dashboard/lib/purchase";
import { CheckoutStart } from "./checkout-start";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; cancelled?: string; priority?: string; coupon?: string }>;
}) {
  const parameters = await searchParams;
  const priority = parameters.priority === "1";
  const plan = selectedPlan(parameters.plan);
  if (!plan) {
    return (
      <main className="purchase-page">
        <h1>Choose your plan</h1>
        <a className="button button-primary" href={(process.env.NEXT_PUBLIC_SITE_URL || "https://gathos.com") + "/#pricing"}>View plans</a>
      </main>
    );
  }
  const coupon = creatorCoupon(plan, priority, parameters.coupon);
  const user = await getCurrentUser();
  if (!user) redirect(`/login?${purchaseQuery(plan, priority, parameters.cancelled === "1", coupon)}`);
  if (coupon && hasCurrentPlan(user, "creator")) redirect("/subscription");
  if (isDemoMode() && coupon) {
    return <main className="purchase-page"><div className="purchase-content">
      <p className="eyebrow">Local checkout preview</p>
      <h1>Creator · 50% off</h1>
      <p>The live checkout sends <strong>{coupon}</strong> to Dodo Payments automatically. This preview ends before payment.</p>
      <Link className="purchase-secondary" href="/">Back to dashboard</Link>
    </div></main>;
  }
  return <>
    {!isDemoMode() && <AppAnalytics userId={user.userId} user={user} />}
    <CheckoutStart key={`${plan}:${priority}:${coupon || ""}`} coupon={coupon} priorityPlan={priority} plan={plan} userId={user.userId} cancelled={parameters.cancelled === "1"} />
  </>;
}
