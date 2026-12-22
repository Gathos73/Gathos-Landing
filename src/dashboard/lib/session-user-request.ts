import type { DashboardUser, UsageApiPayload } from "./types";

type SessionView = "me" | "dashboard" | "identity";
type AccountSnapshot = {
  user: DashboardUser;
  usage: UsageApiPayload | null;
  refreshOnMount: boolean;
};

export function getBackendUrl(): string {
  return (process.env.BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "");
}

export async function readAccountSnapshot(
  name: string, token: string, view: SessionView = "me", renderId?: string | null,
): Promise<AccountSnapshot | null> {
  const started = performance.now();
  let response: Response | undefined;
  let received: number | undefined;
  try {
    response = await fetch(`${getBackendUrl()}/api/auth/${view}`, {
      cache: "no-store",
      headers: { cookie: `${name}=${encodeURIComponent(token)}` },
      signal: AbortSignal.timeout(5_000),
      redirect: "error",
    });
    received = performance.now();
    if (response.status === 401) return null;
    // Allow a rolling deployment with the previous API. Never retry a denial.
    if (response.status === 404 && view !== "me") return readAccountSnapshot(name, token, "me", renderId);
    if (!response.ok) throw new Error(`Dashboard API returned ${response.status}`);
    const { user, usage } = await response.json() as Partial<AccountSnapshot>;
    if (!user?.email || !user.userId) return null;
    return {
      user: { ...user, name: user.name?.trim() || user.email.split("@")[0] || "Gathos user" },
      usage: usage ?? null,
      refreshOnMount: response.headers.get("x-session-refresh") === "1",
    };
  } catch (error) {
    throw new Error("Account details are temporarily unavailable. Please retry.", { cause: error });
  } finally {
    if (process.env.INGRESS_ACCESS_LOG === "true" && renderId && /^[\da-f-]{36}$/i.test(renderId)) {
      console.info(JSON.stringify({
        render_id: renderId, api_id: response?.headers.get("x-request-id"), view,
        status: response?.status ?? 0, upstream_ms: Math.round((received ?? performance.now()) - started),
      }));
    }
  }
}

export async function readSessionIdentity(name: string, token: string, renderId?: string) {
  const snapshot = await readAccountSnapshot(name, token, "identity", renderId);
  if (!snapshot) return null;
  const { userId, name: displayName, email } = snapshot.user;
  return { userId, name: displayName, email };
}
