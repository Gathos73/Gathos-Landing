import { getBackendUrl } from "@/dashboard/lib/server-user";

export const dynamic = "force-dynamic";

// Pricing is public. Do not send browser cookies or headers to this endpoint.
export async function GET() {
  try {
    const upstream = await fetch(`${getBackendUrl()}/api/plans`, {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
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
