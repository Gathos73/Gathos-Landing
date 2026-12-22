import { getBackendUrl } from "@/dashboard/lib/server-user";

export const dynamic = "force-dynamic";

// Pricing is public. Do not send browser cookies or headers to this endpoint.
export async function GET() {
  try {
    const upstream = await fetch(`${getBackendUrl()}/api/plans`, {
      cache: "no-store",
      redirect: "error",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    // The proxy never forwards cookies. Cache only validated public data at
    // the edge for 15s. Browser caches and errors stay no-store.
    if (upstream.status === 200) {
      const data = await upstream.json();
      if (!Array.isArray(data?.plans) || !(data.window_seconds > 0)) throw new Error("Invalid catalog");
      return Response.json(data, { headers: {
        "Cache-Control": "no-store",
        "Vercel-CDN-Cache-Control": "public, s-maxage=15",
      } });
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  } catch {
    return Response.json({ error: "Plan catalog temporarily unavailable." }, {
      status: 502, headers: { "cache-control": "no-store" },
    });
  }
}
