import { redirect as nextRedirect } from "next/navigation";
import { dashboardPath } from "./paths";
export function redirect(path: string, type?: Parameters<typeof nextRedirect>[1]): never {
  return nextRedirect(dashboardPath(path), type);
}
