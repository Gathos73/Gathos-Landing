import type { DashboardUser } from "./types";

type MeResponse = { user?: DashboardUser | null };

export function getBackendUrl(): string {
  return (process.env.BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "");
}

export async function readSessionUser(name: string, token: string): Promise<DashboardUser | null> {
  try {
    const response = await fetch(`${getBackendUrl()}/api/auth/me`, {
      cache: "no-store",
      headers: { cookie: `${name}=${encodeURIComponent(token)}` },
      signal: AbortSignal.timeout(5_000),
    });
    if (response.status === 401) return null;
    if (!response.ok) throw new Error(`Dashboard API returned ${response.status}`);
    const payload = (await response.json()) as MeResponse;
    if (!payload.user?.email || !payload.user.userId) return null;
    return {
      ...payload.user,
      name: payload.user.name?.trim() || payload.user.email.split("@")[0] || "Gathos user",
    };
  } catch (error) {
    throw new Error("Account details are temporarily unavailable. Please retry.", { cause: error });
  }
}
