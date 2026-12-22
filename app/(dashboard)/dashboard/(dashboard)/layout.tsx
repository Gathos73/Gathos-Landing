import { AppAnalytics } from "@/shared/app-analytics";
import type { ReactNode } from "react";

import { DashboardAccountProvider } from "@/dashboard/components/dashboard-account";
import { DashboardShell } from "@/dashboard/components/dashboard-shell";
import { headers } from "next/headers";
import { redirect } from "@/dashboard/lib/redirect";
import { isDemoMode, getAccountSnapshot } from "@/dashboard/lib/server-user";

export default async function ProtectedDashboardLayout({ children }: { children: ReactNode }) {
  const analytics = (await headers()).get("x-gathos-analytics-page") === "1";
  const snapshot = await getAccountSnapshot(analytics);
  if (!snapshot) redirect("/login");
  const { user, refreshOnMount } = snapshot;
  return <DashboardAccountProvider key={user.userId} refreshOnMount={refreshOnMount} initialUser={user} demo={isDemoMode()}>
    {!isDemoMode() && <AppAnalytics userId={user.userId} />}
    <DashboardShell demo={isDemoMode()} user={user}>{children}</DashboardShell>
  </DashboardAccountProvider>;
}
