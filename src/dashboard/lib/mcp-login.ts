export const MCP_REQUEST = /^[A-Za-z0-9_-]{43}$/;
export function safeMCPReturnTo(value: unknown): string | null {
  return typeof value === "string" && /^\/mcp\/connect\?request=[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
}
export function validMCPRedirect(value: unknown, registered: string): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value), expected = new URL(registered);
    if (url.origin !== expected.origin || url.pathname !== expected.pathname || url.hash) return false;
    if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) return false;
    for (const [name, item] of expected.searchParams) if (url.searchParams.get(name) !== item) return false;
    return Boolean(url.searchParams.get("code") || url.searchParams.get("error") === "access_denied");
  } catch { return false; }
}
