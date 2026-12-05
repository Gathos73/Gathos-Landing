import { API_URL } from "@/lib/urls.js";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const base = (process.env.CONTENT_API_URL || API_URL).replace(/\/$/, "");
    const upstream = await fetch(`${base}/sitemap.xml`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) throw new Error("Sitemap unavailable");
    return new Response(upstream.body, { headers: { "content-type": "application/xml", "cache-control": "public, max-age=0, s-maxage=60" } });
  } catch {
    return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "cache-control": "no-store", "retry-after": "60", "x-robots-tag": "noindex" } });
  }
}
