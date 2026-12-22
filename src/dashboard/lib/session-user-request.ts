import type { DashboardUser, UsageApiPayload } from "./types";

type SessionView = "me" | "dashboard" | "identity";
type AccountSnapshot = {
  user: DashboardUser;
  usage: UsageApiPayload | null;
  pendingUsage?: Promise<UsageApiPayload | null>;
  refreshOnMount: boolean;
};

export function getBackendUrl(): string {
  return (process.env.BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "");
}

// The first record is mandatory. The second is optional and can arrive after
// the authenticated layout has rendered. A chunk may contain partial records,
// both records, or only part of a UTF-8 character.
async function readStream(response: Response, controller: AbortController) {
  if (!response.body) throw new Error("Missing dashboard response");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  async function record() {
    for (;;) {
      const end = buffer.indexOf("\n");
      if (end >= 0) {
        const value = buffer.slice(0, end);
        buffer = buffer.slice(end + 1);
        return JSON.parse(value) as Partial<AccountSnapshot>;
      }
      const chunk = await reader.read();
      if (chunk.done) throw new Error("Incomplete dashboard response");
      buffer += chunk.value;
    }
  }
  try {
    const { user } = await record();
    if (!user?.email || !user.userId) throw new Error("Missing dashboard account");
    const timer = setTimeout(() => controller.abort(), 4_500);
    const pendingUsage = record()
      .then(({ usage }) => usage ?? null)
      .catch(() => null)
      .finally(() => {
        clearTimeout(timer);
        void reader.cancel().catch(() => {});
      });
    return { user, pendingUsage };
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  }
}

export async function readAccountSnapshot(
  name: string, token: string, view: SessionView = "me", renderId?: string | null,
): Promise<AccountSnapshot | null> {
  const started = performance.now();
  let response: Response | undefined;
  let received: number | undefined;
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 5_000);
  try {
    response = await fetch(`${getBackendUrl()}/api/auth/${view}`, {
      cache: "no-store",
      headers: {
        cookie: `${name}=${encodeURIComponent(token)}`,
        accept: view === "dashboard" ? "application/x-ndjson" : "application/json",
      },
      signal: controller.signal,
      redirect: "error",
    });
    received = performance.now();
    if (response.status === 401) return null;
    // Allow a rolling deployment with the previous API. Never retry a denial.
    if (response.status === 404 && view !== "me") return readAccountSnapshot(name, token, "me", renderId);
    if (!response.ok) throw new Error(`Dashboard API returned ${response.status}`);
    const refreshOnMount = response.headers.get("x-session-refresh") === "1";
    const streaming = view === "dashboard" && response.headers.get("content-type")?.split(";")[0] === "application/x-ndjson";
    const data = streaming ? await readStream(response, controller) : await response.json();
    const { user, usage, pendingUsage } = data as Partial<AccountSnapshot>;
    if (!user?.email || !user.userId) return null;
    return {
      user: { ...user, name: user.name?.trim() || user.email.split("@")[0] || "Gathos user" },
      usage: usage ?? null,
      ...(streaming ? { pendingUsage } : {}),
      refreshOnMount,
    };
  } catch (error) {
    throw new Error("Account details are temporarily unavailable. Please retry.", { cause: error });
  } finally {
    clearTimeout(deadline);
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
