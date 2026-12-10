"use client";

import { useEffect } from "react";
import { watchSubscription } from "./analytics-lifecycle";
import type { DashboardUser } from "../dashboard/lib/types";

export function SubscriptionAnalytics({ user }: { user: DashboardUser }) {
  useEffect(() => watchSubscription(user), [user]);
  return null;
}
