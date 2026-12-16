import { API_URL } from "@/lib/urls.js";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const base = (process.env.CONTENT_API_URL || API_URL).replace(/\/$/, "");
    const upstream = await fetch(`${base}/sitemap.xml`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) throw new Error("Sitemap unavailable");
    let xml = await upstream.text();
    if (!xml.includes("</urlset>")) throw new Error("Invalid sitemap");
    for (const path of ["/docs", "/docs/skills", "/docs/mcp"]) {
      const url = `https://gathos.com${path}`;
      if (!xml.includes(`<loc>${url}</loc>`)) xml = xml.replace("</urlset>", `  <url><loc>${url}</loc></url>\n</urlset>`);
    }
    return new Response(xml, { headers: { "content-type": "application/xml", "cache-control": "public, max-age=0, s-maxage=60" } });
  } catch {
    return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "cache-control": "no-store", "retry-after": "60", "x-robots-tag": "noindex" } });
  }
}
