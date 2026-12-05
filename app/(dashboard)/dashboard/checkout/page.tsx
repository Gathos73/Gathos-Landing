import type { Metadata } from "next";
import { redirect } from "@/dashboard/lib/redirect";

import { getCurrentUser } from "@/dashboard/lib/server-user";
import { selectedPlan } from "@/dashboard/lib/purchase";
import { CheckoutStart } from "./checkout-start";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; cancelled?: string; priority?: string }>;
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
  const user = await getCurrentUser();
  if (!user) redirect("/login?plan=" + encodeURIComponent(plan) + (priority ? "&priority=1" : "") + (parameters.cancelled === "1" ? "&cancelled=1" : ""));
  return <CheckoutStart priorityPlan={priority} plan={plan} userId={user.userId} cancelled={parameters.cancelled === "1"} />;
}
