import { AnalyticsDashboard } from "@/dashboard/components/analytics-dashboard";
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
  return <AnalyticsDashboard demo={isDemoMode()} initialUsage={snapshot.usage} />;
}
