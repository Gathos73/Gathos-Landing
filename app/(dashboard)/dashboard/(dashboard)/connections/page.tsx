import type { Metadata } from "next";
import { isDemoMode } from "@/dashboard/lib/server-user";
import { MCPConnections } from "@/dashboard/components/mcp-connections";
export const metadata: Metadata = { title: "Connected apps" };
export default function Page() { return <MCPConnections demo={isDemoMode()} />; }
