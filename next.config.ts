import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  poweredByHeader: false,
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL || "https://gathos.com",
    NEXT_PUBLIC_DASHBOARD_URL: process.env.NEXT_PUBLIC_DASHBOARD_URL || "https://gathos.com/dashboard",
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || process.env.VITE_API_BASE_URL || "https://api.gathos.com",
    NEXT_PUBLIC_ASSET_BASE_URL: process.env.NEXT_PUBLIC_ASSET_BASE_URL || process.env.VITE_ASSET_BASE_URL || "",
    NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID || process.env.VITE_GA_ID || "",
  },
  async redirects() {
    return ["dashboard", "affiliate"].flatMap((app) => [
      ...["com", "live"].map((tld) => `${app}.gathos.${tld}`),
      `gathos-${app}.vercel.app`,
    ].flatMap((host) => [
      { source: `/${app}/:path*`, has: [{ type: "host" as const, value: host }], destination: `https://gathos.com/${app}/:path*`, permanent: true },
      { source: "/:path*", has: [{ type: "host" as const, value: host }], destination: `https://gathos.com/${app}/:path*`, permanent: true },
    ]));
  },
  async headers() {
    const privateHeaders = [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Cache-Control", value: "private, no-store" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self' https://*.gathos.com" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
    ];
    return [
      ...["dashboard", "affiliate"].map((app) => ({ source: `/${app}/:path*`, headers: privateHeaders })),
      { source: "/dashboard/mcp/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      { source: "/dashboard/redeem/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      ...(process.env.VERCEL_ENV === "preview" ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] : []),
    ];
  },
};
export default config;
