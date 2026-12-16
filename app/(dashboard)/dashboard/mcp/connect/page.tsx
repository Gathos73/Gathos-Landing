import type { Metadata } from "next";
import { MCPConsent } from "@/dashboard/components/mcp-consent";
import { MCP_REQUEST } from "@/dashboard/lib/mcp-login";
export const metadata: Metadata = { title: "Connect Gathos MCP", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const secret = Object.keys(query).length === 1 && typeof query.request === "string" && MCP_REQUEST.test(query.request) ? query.request : null;
  return <MCPConsent secret={secret} />;
}
