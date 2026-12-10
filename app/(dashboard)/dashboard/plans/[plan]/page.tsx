import { redirect } from "@/dashboard/lib/redirect";
import { dashboardPath } from "@/dashboard/lib/paths";
import type { Metadata } from "next";
import Markdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import "./plan-description.css";
import { AppAnalytics } from "@/shared/app-analytics";
import { getCurrentUser, isDemoMode } from "@/dashboard/lib/server-user";
import { getPublicPlanCatalog } from "@/dashboard/lib/server-plan-catalog";
import { findPlanOffer } from "@/dashboard/lib/plan-catalog";
import { creatorCoupon, hasCurrentPlan, planReviewPath, selectedPlan } from "@/dashboard/lib/purchase";
import { PlanDetails } from "./plan-details";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your plan" };

export default async function PlanPage({ params, searchParams }: { params: Promise<{ plan: string }>; searchParams: Promise<{ priority?: string; coupon?: string }> }) {
  const parameters = await searchParams;
  const priority = parameters.priority === "1";
  const code = selectedPlan((await params).plan);
  const coupon = creatorCoupon(code, priority, parameters.coupon);
  const [catalog, user] = await Promise.all([getPublicPlanCatalog(), getCurrentUser()]);
  if (coupon && hasCurrentPlan(user, "creator")) redirect("/subscription");
  const match = catalog && code ? findPlanOffer(catalog, code, priority) : null;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://gathos.com";
  if (!catalog || !match) {
    return <main className="purchase-page">
      <a className="purchase-brand" href={site}>Gathos</a>
      <div className="purchase-content">
        <p className="eyebrow">Your plan</p>
        <h1>{!catalog ? "Plans couldn’t be loaded" : "This plan is no longer available"}</h1>
        <p>{!catalog ? "Please try again in a moment." : "Choose another plan to continue."}</p>
        {!catalog && <a className="button button-primary" href={dashboardPath(planReviewPath(code || "", priority, coupon))}>Try again</a>}
        <a className="purchase-secondary" href={site + "/#pricing"}>Back to plans</a>
      </div>
    </main>;
  }
  return <>
    {!isDemoMode() && <AppAnalytics userId={user?.userId ?? null} user={user ?? undefined} />}
    <PlanDetails plan={match.plan} selectedPriority={priority} coupon={coupon} windowSeconds={catalog.window_seconds}
      userId={user?.userId ?? null} analyticsEnabled={!isDemoMode()}
      replacingSubscription={Boolean(code === "creator" && user?.subscription?.billing_provider === "dodo"
        && user.subscription.provider_subscription_id && !hasCurrentPlan(user, "creator"))}
      trialDays={catalog.subscription_trial_days ?? 7}
      trialEligible={user ? Boolean(user.subscription_trial_eligible) : null} siteUrl={site}>
      <Markdown remarkPlugins={[remarkGfm, remarkBreaks]} skipHtml>
        {match.plan.description || "Everything your next idea needs. Generate, experiment, and build with one unified API."}
      </Markdown>
    </PlanDetails>
  </>;
}
