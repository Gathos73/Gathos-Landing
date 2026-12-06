"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { choosePreference, pageName, preference, subscribePreference, syncIdentity, track } from "./analytics";
import styles from "./analytics-view.module.css";

const serverPreference = () => "disabled" as const;
function usePreference() {
  return useSyncExternalStore(subscribePreference, preference, serverPreference);
}

export function AnalyticsSettings() {
  const choice = usePreference();
  if (choice === "disabled") return null;
  return <div><h4>Product analytics</h4><p>Allow Mixpanel to measure how you use the Gathos website, dashboard and affiliate portal. You can change this choice on this browser.</p>
    <div className={styles.actions}>
      <button type="button" aria-pressed={choice === "allow"} onClick={() => choosePreference("allow")}>Allow analytics</button>
      <button type="button" aria-pressed={choice === "decline"} onClick={() => choosePreference("decline")}>Decline analytics</button>
    </div></div>;
}

export function AnalyticsView({ path, userId }: { path: string; userId?: string | null }) {
  const choice = usePreference();
  const lastView = useRef<string | null>(null);
  const eligible = Boolean(pageName(path));
  useEffect(() => {
    if (choice !== "allow" || !eligible) { lastView.current = null; return; }
    syncIdentity(userId);
    if (lastView.current === path) return;
    lastView.current = path;
    const referral = new URLSearchParams(window.location.search).get("ref") || "";
    track("Page Viewed", { referred: /^[a-z0-9_-]{2,80}$/i.test(referral) });
  }, [choice, eligible, path, userId]);
  return null;
}
