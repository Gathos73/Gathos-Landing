"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dashboardRequest } from "@/dashboard/lib/client-api";

type Connection = { id: string; client_name: string; product_codes: string[]; created_at: string; expires_at: string };
export function MCPConnections({ demo }: { demo: boolean }) {
  const [rows, setRows] = useState<Connection[] | null>(demo ? [] : null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    if (demo) return;
    let active = true;
    dashboardRequest<{ connections: Connection[] }>("/api/mcp/oauth/connections", { cache: "no-store" })
      .then(data => { if (active) setRows(data.connections); })
      .catch(() => { if (active) setError("Could not load connected apps. Reload this page to try again."); });
    return () => { active = false; };
  }, [demo]);
  async function disconnect(id: string) {
    if (demo || busy) return;
    setBusy(id); setError("");
    try {
      await dashboardRequest(`/api/mcp/oauth/connections/${id}`, { method: "DELETE" });
      setRows(previous => previous?.filter(row => row.id !== id) ?? []);
    } catch { setError("Could not revoke this connection. Please try again."); }
    finally { setBusy(null); }
  }
  return <section><div className="page-header"><div><p className="eyebrow">Gathos MCP</p><h1>Connected apps</h1><p>Review and revoke OAuth access to your creative tools. Existing API keys are managed separately.</p></div></div>
    {error ? <p role="alert">{error}</p> : null}
    {rows === null && !error ? <p role="status">Loading connected apps…</p> : null}
    {rows?.length === 0 ? <div className="panel"><p>No connected apps yet.</p><Link href="/docs/mcp">Connect ChatGPT or Claude ↗</Link></div> : null}
    {rows?.map(row => <article className="panel mcp-connection" key={row.id}><h2>{row.client_name}</h2><p>Products: {row.product_codes.join(", ")}</p><p>Expires {new Date(row.expires_at).toLocaleDateString()}</p><button className="button" disabled={busy !== null} onClick={() => disconnect(row.id)} type="button">{busy === row.id ? "Revoking…" : "Revoke access"}</button></article>)}
  </section>;
}
