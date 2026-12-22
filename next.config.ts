import type { NextConfig } from "next";

// Only the public verification key is distributed with production builds.
// A project environment override takes precedence on the next deployment.
const productionVerificationKey = `-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAoIB1GR6jOuLEgCXlanRk
LKJxPIb6kcRFMyCN7zvhAKnNz0LK+lMlHZhGI3o4Q5dvuFH8Eb+QapBVHpyNxdbA
AkJ2ZkjpH7tf56VeLBBriQfjievVLSM6CNVY8JOjU/MQ1S6FjouZCGtSIEGPo4+v
cpof3K4nXLXuCShuX/Bss6C05Vug0OgZt2zRjSyAfhejQ13gd3rvCJcISJa98zvX
hw5erp1BuvWgvVTodEup0WUQdVNScuElDkykKgHXtqZbmk8KBuHbw4I4+FcOAeSa
FXyqbOXauUCv6+N2TjaFF1s3wqcfvZ8B8NI82KJ2tX5B4wc/xXLKaDqKKl1JGPSH
36159v4KKxcc+zTqvM/xnIv0Uvfba5HFoCzwWdjUzFXg7iKxFsKeWqal+LxkILyi
tTo7eH3GR6HBWxKUYSwsovaG1ezbnZRPk4CwMO3m7yB8CHRYyowqZyimL8HqN0QR
B2KG7VWpC1h8J6ry8BtHW1IPHymjnxS3qAADHH1kIgITAgMBAAE=
-----END PUBLIC KEY-----`;

const config: NextConfig = {
  agentRules: false,
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  poweredByHeader: false,
  reactStrictMode: true,
  env: {
    ...(process.env.VERCEL_ENV === "production" ? {
      BROWSER_JWT_PUBLIC_KEY: process.env.BROWSER_JWT_PUBLIC_KEY || productionVerificationKey,
    } : {}),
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
