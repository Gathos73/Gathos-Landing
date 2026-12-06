import { AppAnalytics } from "@/shared/app-analytics";
import type { ReactNode } from "react";

import { DashboardAccountProvider } from "@/dashboard/components/dashboard-account";
import { DashboardShell } from "@/dashboard/components/dashboard-shell";
import { isDemoMode, requireSessionUser } from "@/dashboard/lib/server-user";

export default async function ProtectedDashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireSessionUser();
  return <DashboardAccountProvider initialUser={user} demo={isDemoMode()}>
    {!isDemoMode() && <AppAnalytics userId={user.userId} />}
    <DashboardShell demo={isDemoMode()} user={user}>{children}</DashboardShell>
  </DashboardAccountProvider>;
}
