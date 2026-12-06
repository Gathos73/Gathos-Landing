"use client";

import { usePathname } from "next/navigation";
import { AnalyticsView } from "./analytics-view";

export function AppAnalytics({ userId }: { userId?: string | null }) {
  const path = usePathname();
  return path ? <AnalyticsView path={path} userId={userId} /> : null;
}
