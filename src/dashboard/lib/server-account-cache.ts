import "server-only";

import { createAccountCache } from "@/dashboard/lib/account-cache";
import type { DashboardUser } from "@/dashboard/lib/types";

export const accountCache = createAccountCache<DashboardUser>();
