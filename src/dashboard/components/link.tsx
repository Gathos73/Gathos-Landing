"use client";
import NextLink from "next/link";
import type { ComponentProps } from "react";
import { dashboardPath } from "../lib/paths";

export default function DashboardLink({ href, ...props }: ComponentProps<typeof NextLink>) {
  const target = typeof href === "string" ? dashboardPath(href)
    : { ...href, pathname: href.pathname ? dashboardPath(href.pathname) : href.pathname };
  return <NextLink {...props} href={target} />;
}
