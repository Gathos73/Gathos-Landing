import type { Metadata } from "next";
import { PlaygroundClient } from "@/dashboard/components/playground-client";
import { getServerDashboardData, isDemoMode, requireSessionUser } from "@/dashboard/lib/server-user";
import type { ApiKeyRecord } from "@/dashboard/lib/types";

export const metadata: Metadata = { title: "Playground" };

export default async function PlaygroundPage() {
  const [user, payload] = await Promise.all([
    requireSessionUser(),
    getServerDashboardData<{ keys?: ApiKeyRecord[] }>("auth/keys"),
  ]);
  return <PlaygroundClient demo={isDemoMode()} initialKeys={payload?.keys} user={user} />;
}
