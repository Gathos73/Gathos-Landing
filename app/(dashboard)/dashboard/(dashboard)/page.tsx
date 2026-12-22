import { Suspense } from "react";
import type { UsageApiPayload } from "@/dashboard/lib/types";
import { AnalyticsDashboard, AnalyticsSkeleton } from "@/dashboard/components/analytics-dashboard";
import { getAccountSnapshot, isDemoMode } from "@/dashboard/lib/server-user";
import { redirect } from "@/dashboard/lib/redirect";

type AnalyticsPageProps = {
  searchParams: Promise<{
    creator_upgrade?: string;
    subscribed?: string;
    tab?: string;
  }>;
};

export default async function AnalyticsPage({ searchParams }: AnalyticsPageProps) {
  const parameters = await searchParams;
  if (
    parameters.tab === "subscription"
    || parameters.subscribed === "true"
    || parameters.creator_upgrade === "paid"
  ) {
    const nextParameters = new URLSearchParams();
    if (parameters.subscribed) nextParameters.set("subscribed", parameters.subscribed);
    if (parameters.creator_upgrade) nextParameters.set("creator_upgrade", parameters.creator_upgrade);
    redirect(`/subscription${nextParameters.size ? `?${nextParameters.toString()}` : ""}`);
  }
  const snapshot = await getAccountSnapshot(true);
  if (!snapshot) redirect("/login");
  if ("pendingUsage" in snapshot && snapshot.pendingUsage) {
    // Give a Redis hit one frame to arrive alongside the account. Rendering
    // Suspense for an already available chart can delay its reveal by ~300 ms.
    const ready = await Promise.race([
      snapshot.pendingUsage,
      new Promise<undefined>((resolve) => setTimeout(resolve, 16)),
    ]);
    if (ready !== undefined) return <AnalyticsDashboard demo={false} initialUsage={ready} />;
    return (
      <Suspense fallback={<AnalyticsSkeleton />}>
        <UsagePanel usage={snapshot.pendingUsage} />
      </Suspense>
    );
  }
  return <AnalyticsDashboard demo={isDemoMode()} initialUsage={snapshot.usage} />;
}

async function UsagePanel({ usage }: { usage: Promise<UsageApiPayload | null> }) {
  return <AnalyticsDashboard demo={false} initialUsage={await usage} />;
}
