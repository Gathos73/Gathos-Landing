// All dashboard navigation and browser requests share this mount.
export const DASHBOARD_BASE_PATH = "/dashboard";

export function dashboardPath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  if (path === DASHBOARD_BASE_PATH || /^\/dashboard[/?#]/.test(path)) return path;
  return `${DASHBOARD_BASE_PATH}${path}`;
}

export function dashboardUrl(path: string, origin: string): string {
  return new URL(dashboardPath(path), origin).toString();
}

export function dashboardRoute(path: string): string {
  return path === DASHBOARD_BASE_PATH || /^\/dashboard[?#]/.test(path) ? `/${path.slice(DASHBOARD_BASE_PATH.length)}`
    : path.startsWith(`${DASHBOARD_BASE_PATH}/`) ? path.slice(DASHBOARD_BASE_PATH.length) : path;
}
