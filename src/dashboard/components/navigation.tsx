"use client";
import { useMemo } from "react";
import { usePathname as useNextPathname, useRouter as useNextRouter } from "next/navigation";
import { dashboardPath, dashboardRoute } from "../lib/paths";

export function usePathname() { return dashboardRoute(useNextPathname() || "/dashboard"); }
export function useRouter() {
  const router = useNextRouter();
  return useMemo(() => ({
    ...router,
    push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(dashboardPath(href), options),
    replace: (href: string, options?: Parameters<typeof router.replace>[1]) => router.replace(dashboardPath(href), options),
    prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) => router.prefetch(dashboardPath(href), options),
  }), [router]);
}
