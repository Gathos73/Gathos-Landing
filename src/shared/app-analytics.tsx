"use client";

import { usePathname } from "next/navigation";
import { AnalyticsView } from "./analytics-view";
import { SubscriptionAnalytics } from "./subscription-analytics";
import type { DashboardUser } from "../dashboard/lib/types";

export function AppAnalytics({ userId, user }: { userId?: string | null; user?: DashboardUser }) {
  const path = usePathname();
  return path ? <><AnalyticsView path={path} userId={userId} />{user && <SubscriptionAnalytics user={user} />}</> : null;
}
