import { NextResponse, type NextRequest } from "next/server";

// Rendering hint only. No authorization decision depends on this header.
// The shared layout and analytics page can request the same per-render snapshot.
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-gathos-analytics-page", "1");
  const renderId = crypto.randomUUID();
  headers.set("x-gathos-render-id", renderId);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("x-gathos-render-id", renderId);
  return response;
}

export const config = { matcher: ["/dashboard"] };
