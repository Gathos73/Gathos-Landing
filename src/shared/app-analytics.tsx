"use client";

import { usePathname } from "next/navigation";
import { AnalyticsView } from "./analytics-view";
import { SubscriptionAnalytics } from "./subscription-analytics";
import type { DashboardUser } from "../dashboard/lib/types";
import type { AnalyticsUserProfile } from "./analytics";

export function AppAnalytics({ userId, user, profile }: { userId?: string | null; user?: DashboardUser; profile?: AnalyticsUserProfile }) {
  const path = usePathname();
  return path ? <><AnalyticsView path={path} userId={userId} profile={profile ?? user} />{user && <SubscriptionAnalytics user={user} />}</> : null;
}
