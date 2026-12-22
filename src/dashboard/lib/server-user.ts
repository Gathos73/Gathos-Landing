import { cookieName } from "@/dashboard/lib/cookie-names";
import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "@/dashboard/lib/redirect";

import { DEMO_USER } from "@/dashboard/lib/demo-data";
import { verifySession } from "@/dashboard/lib/session-token";
import type { DashboardUser } from "@/dashboard/lib/types";

import { getBackendUrl, readAccountSnapshot, readSessionIdentity } from "./session-user-request";
export { getBackendUrl };

export function isDemoMode(): boolean {
  return process.env.NODE_ENV === "development" && process.env.DASHBOARD_DEMO_MODE === "true";
}

export async function getServerDashboardData<T>(path: string): Promise<T | null> {
  if (isDemoMode()) return null;
  const token = (await cookies()).get(cookieName("gathos_session"))?.value;
  if (!token) return null;
  try {
    const response = await fetch(`${getBackendUrl()}/api/${path.replace(/^\/+/, "")}`, {
      cache: "no-store",
      headers: { cookie: `${cookieName("gathos_session")}=${encodeURIComponent(token)}` },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;
    return await response.json() as T;
  } catch {
    return null;
  }
}

async function validatedToken() {
  const token = (await cookies()).get(cookieName("gathos_session"))?.value;
  if (!token) return null;
  const secret = process.env.SESSION_SECRET;
  return (secret || token.includes(".")) && !verifySession(token, secret || "") ? null : token;
}

// Per-render only. Each incoming request still checks current access in FastAPI.
export const getAccountSnapshot = cache(async (analytics: boolean) => {
  if (isDemoMode()) return { user: DEMO_USER, usage: null, refreshOnMount: false };
  const token = await validatedToken();
  if (!token) return null;
  const renderId = analytics ? (await headers()).get("x-gathos-render-id") : null;
  return readAccountSnapshot(cookieName("gathos_session"), token, analytics ? "dashboard" : "me", renderId);
});

export async function getCurrentIdentity() {
  if (isDemoMode()) return DEMO_USER;
  const token = await validatedToken();
  return token ? readSessionIdentity(cookieName("gathos_session"), token) : null;
}

export async function getCurrentUser(): Promise<DashboardUser | null> {
  return (await getAccountSnapshot(false))?.user ?? null;
}

// Layouts must observe revocation just like data APIs.
export const getSessionUser = getCurrentUser;

export async function requireUser(): Promise<DashboardUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireSessionUser(): Promise<DashboardUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}
