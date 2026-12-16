import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export const metadata: Metadata = {
  title: "MCP server documentation",
  description: "Connect agents to Gathos with MCP: setup, API key authentication, six tools, async generation, downloads, errors and deployment.",
  alternates: { canonical: "/docs/mcp" },
};

export default async function Page() {
  const guide = await readFile(path.join(process.cwd(), "src/resources/mcp-guide.md"), "utf8");
  return <div className="mcp-guide"><nav aria-label="Documentation breadcrumb"><Link href="/docs">Documentation</Link><span> / MCP</span></nav><article><ReactMarkdown remarkPlugins={[remarkGfm]}>{guide}</ReactMarkdown></article></div>;
}
