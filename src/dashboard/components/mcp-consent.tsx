"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "@/dashboard/components/navigation";
import { dashboardPath } from "@/dashboard/lib/paths";
import { DashboardApiError, dashboardRequest, jsonRequest } from "@/dashboard/lib/client-api";
import { validMCPRedirect } from "@/dashboard/lib/mcp-login";

type Details = { client_name: string; client_id: string; redirect_uri: string; redirect_host: string; account_email: string; products: { code: string; name: string }[] };
export function MCPConsent({ secret }: { secret: string | null }) {
  const router = useRouter();
  const [details, setDetails] = useState<Details | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState(secret ? "" : "This connection request is invalid. Start again from your MCP client.");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!secret) return;
    let active = true;
    dashboardRequest<Details>(`/api/mcp/oauth/requests/${secret}`, { cache: "no-store" }).then(data => {
      if (active) { setDetails(data); setSelected(data.products.map(product => product.code)); }
    }).catch(cause => {
      if (!active) return;
      if (cause instanceof DashboardApiError && cause.status === 401) {
        router.replace(`/login?returnTo=${encodeURIComponent(`/mcp/connect?request=${secret}`)}`);
      } else setError(cause instanceof Error ? cause.message : "Could not load connection request.");
    });
    return () => { active = false; };
  }, [secret, router]);
  async function decide(approve: boolean) {
    if (!secret || !details || busy) return;
    setBusy(true); setError("");
    try {
      const result = await dashboardRequest<{ redirect_url: string }>(`/api/mcp/oauth/requests/${secret}`, jsonRequest({ approve, product_codes: approve ? selected : [] }, { method: "POST" }));
      if (!validMCPRedirect(result.redirect_url, details.redirect_uri)) throw new Error("Could not verify the return destination. Start again from your MCP client.");
      window.location.assign(result.redirect_url);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Connection failed."); setBusy(false); }
  }
  return <main className="desktop-login-page"><section className="desktop-login-card mcp-consent" aria-labelledby="mcp-consent-title">
    <span className="brand-mark brand-mark--large" aria-hidden="true">G</span><p className="eyebrow">Gathos MCP</p><h1 id="mcp-consent-title">Connect your creative tools</h1>
    {error ? <p role="alert" className="desktop-login-alert">{error}</p> : null}
    {!details && !error ? <p role="status">Checking your Gathos session…</p> : null}
    {details ? <><p><strong>{details.client_name}</strong> is requesting access to your Gathos account.</p><p>Signed in as <strong>{details.account_email}</strong></p>
      <div className="mcp-consent-destination"><span>Return destination</span><strong>{details.redirect_host}</strong><code>{details.redirect_uri}</code><small>Client-provided app name. Verify the destination before approving.</small></div>
      {["localhost", "127.0.0.1", "[::1]", "::1"].includes(details.redirect_host) ? <p className="desktop-login-alert">This connection returns to a local app. Approve only if you started this request on this computer.</p> : null}
      <fieldset disabled={busy}><legend>Products this app can use</legend>{details.products.map(product => <label key={product.code} className="mcp-consent-product"><input type="checkbox" checked={selected.includes(product.code)} onChange={event => setSelected(previous => event.target.checked ? [...previous, product.code] : previous.filter(code => code !== product.code))}/><span>{product.name}</span></label>)}</fieldset>
      <p>The app can discover selected products, submit and retry generations, read their history, and download their outputs. Generations use your existing plan allowance. It cannot manage billing or API keys.</p>
      {!details.products.length ? <p role="alert">Your account has no active products to authorize. Check your subscription or allowance in the dashboard.</p> : null}
      <p>You can revoke access at any time under <Link href={dashboardPath("/connections")}>Connected apps</Link>. This connection expires after 30 days.</p>
      <button type="button" className="button button-primary desktop-login-button" disabled={busy || !selected.length} onClick={() => decide(true)}>{busy ? "Continuing…" : "Authorize selected products"}</button>
      <button type="button" className="desktop-login-cancel" disabled={busy} onClick={() => decide(false)}>Cancel connection</button>
    </> : <Link href={dashboardPath("/")}>Open dashboard</Link>}
  </section></main>;
}
