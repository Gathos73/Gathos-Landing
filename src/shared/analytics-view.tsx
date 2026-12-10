"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { choosePreference, pageName, preference, subscribePreference, syncIdentity, track } from "./analytics";
import styles from "./analytics-view.module.css";

const serverPreference = () => "disabled" as const;
function usePreference() {
  return useSyncExternalStore(subscribePreference, preference, serverPreference);
}

export function AnalyticsSettings() {
  const choice = usePreference();
  if (choice === "disabled" || choice === "loading") return null;
  return <div><h4>Product analytics</h4><p>Allow Mixpanel to measure how you use the Gathos website, dashboard and affiliate portal. You can change this choice on this browser.</p>
    <div className={styles.actions}>
      <button type="button" aria-pressed={choice === "allow"} onClick={() => choosePreference("allow")}>Allow analytics</button>
      <button type="button" aria-pressed={choice === "decline"} onClick={() => choosePreference("decline")}>Decline analytics</button>
    </div></div>;
}

export function AnalyticsView({ path, userId }: { path: string; userId?: string | null }) {
  const choice = usePreference();
  const lastView = useRef<string | null>(null);
  const previousPage = useRef<string | undefined>(undefined);
  const eligible = Boolean(pageName(path));
  useEffect(() => {
    if (choice !== "allow" || !eligible) { lastView.current = null; return; }
    syncIdentity(userId);
    if (lastView.current === path) return;
    lastView.current = path;
    const referral = new URLSearchParams(window.location.search).get("ref") || "";
    // Session storage contains only normalized, consented paths, never raw URLs.
    try { const saved = sessionStorage.getItem("gathos:analytics-page"); previousPage.current = saved && pageName(saved) === saved ? saved : undefined; } catch { /* Optional journey context. */ }
    const page = pageName(path)!;
    track("Page Viewed", { referred: /^[a-z0-9_-]{2,80}$/i.test(referral), ...(previousPage.current ? { previous_page: previousPage.current } : {}) });
    try { sessionStorage.setItem("gathos:analytics-page", page); } catch { /* Optional journey context. */ }
  }, [choice, eligible, path, userId]);
  useEffect(() => {
    if (choice !== "allow" || !eligible || path.startsWith("/dashboard") || path === "/affiliate") return;
    const reached = new Set<number>();
    function onScroll() {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      if (height <= 0) return;
      const depth = Math.min(100, Math.round(window.scrollY / height * 100));
      for (const milestone of [25, 50, 75, 100]) {
        if (depth >= milestone && !reached.has(milestone)) {
          reached.add(milestone);
          track("page_scroll_depth_reached", { depth_percent: milestone });
        }
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [choice, eligible, path]);
  if (choice !== "undecided" || !eligible) return null;
  return <aside className={styles.banner} aria-label="Analytics privacy choice">
    <strong>Help us improve Gathos</strong>
    <p>Allow optional analytics to help us understand how people use Gathos. You can change your choice in <Link href="/legal?tab=privacy">privacy settings</Link>.</p>
    <div className={styles.actions}>
      <button type="button" onClick={() => choosePreference("allow")}>Allow analytics</button>
      <button type="button" onClick={() => choosePreference("decline")}>Decline analytics</button>
    </div>
  </aside>;
}
