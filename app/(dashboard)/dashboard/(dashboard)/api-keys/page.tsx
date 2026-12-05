import type { Metadata } from "next";

import { ApiKeysManager } from "@/dashboard/components/api-keys-manager";
import { getServerDashboardData, isDemoMode, requireUser } from "@/dashboard/lib/server-user";
import type { ApiKeyRecord } from "@/dashboard/lib/types";

export const metadata: Metadata = { title: "API Keys" };

export default async function ApiKeysPage() {
  const [user, payload] = await Promise.all([
    requireUser(),
    getServerDashboardData<{ keys?: ApiKeyRecord[] }>("auth/keys"),
  ]);
  return <ApiKeysManager demo={isDemoMode()} initialKeys={payload?.keys} user={user} />;
}
