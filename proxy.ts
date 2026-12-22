import { browserSession } from "./src/dashboard/lib/browser-refresh";
import { NextResponse, type NextRequest } from "next/server";

// Rendering hint only. No authorization decision depends on this header.
// The shared layout and analytics page can request the same per-render snapshot.
export async function proxy(request: NextRequest) {
  const rotation = await browserSession(request);
  if (rotation instanceof NextResponse) return rotation;
  const headers = new Headers(request.headers);
  headers.delete("x-gathos-analytics-page");
  if (request.nextUrl.pathname === "/dashboard") headers.set("x-gathos-analytics-page", "1");
  const renderId = crypto.randomUUID();
  headers.set("x-gathos-render-id", renderId);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("x-gathos-render-id", renderId);
  for (const line of rotation) response.headers.append("set-cookie", line);
  if (rotation.length) response.headers.set("cache-control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/public/|api/analytics/|.*\\.[^/]+$).*)"],
};
