"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { captureTrackingConsent, preference, subscribePreference, syncIdentity, track, type PlanSummaryProperties } from "./analytics";
import { createPlanSummarySession } from "./plan-summary-session";

const serverPreference = () => "disabled" as const;
const inactivityMs = 30 * 60 * 1000;
type Visit = { key: string; permission: number; session: ReturnType<typeof createPlanSummarySession> };

export function usePlanSummaryAnalytics(properties: PlanSummaryProperties, userId: string | null, enabled = true) {
  const choice = useSyncExternalStore(subscribePreference, preference, serverPreference);
  const visitRef = useRef<Visit | null>(null);
  const latest = useRef(properties);
  const teardown = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const continueAction = useRef<(() => void) | null>(null);
  const key = JSON.stringify([properties.plan, userId]);

  useEffect(() => {
    latest.current = properties;
    if (visitRef.current?.key === key) visitRef.current.session.update(properties);
  }, [properties, key]);

  useEffect(() => {
    clearTimeout(teardown.current);
    const permission = captureTrackingConsent();
    if (!enabled || choice !== "allow" || permission === null) {
      visitRef.current?.session.discard();
      visitRef.current = null;
      return;
    }
    function fresh(): Visit {
      const session = createPlanSummarySession(crypto.randomUUID(), latest.current, item => {
        if (captureTrackingConsent() !== permission) return;
        void syncIdentity(userId);
        void track(item.event, item.properties);
      });
      const entry = { key, permission: permission!, session };
      visitRef.current = entry;
      session.start();
      return entry;
    }
    const existing = visitRef.current;
    let visit: Visit;
    if (existing?.key === key && existing.permission === permission && existing.session.outcome === "open") {
      visit = existing; // React Strict Mode reuses the same visit after its synthetic cleanup.
    } else {
      existing?.session.abandon("navigation");
      visit = fresh();
    }
    let idle: ReturnType<typeof setTimeout> | undefined;
    function armIdle() {
      clearTimeout(idle);
      if (visit.session.outcome === "open") idle = setTimeout(() => visit.session.abandon("inactivity"), inactivityMs);
    }
    function activity() {
      if (captureTrackingConsent() !== permission) return;
      if (visit.session.outcome === "abandoned") visit = fresh();
      armIdle();
    }
    function pagehide() {
      clearTimeout(idle);
      visit.session.abandon("page_exit");
    }
    function pageshow(event: PageTransitionEvent) {
      if (!event.persisted || captureTrackingConsent() !== permission) return;
      if (visit.session.outcome !== "open") visit = fresh(); // A visibility event may already have reopened this visit.
      armIdle();
    }
    function visibility() {
      if (document.visibilityState === "visible") activity();
    }
    const proceed = () => {
      if (captureTrackingConsent() !== permission) return;
      if (visit.session.outcome === "abandoned") visit = fresh();
      visit.session.update(latest.current);
      visit.session.continue();
      clearTimeout(idle);
    };
    continueAction.current = proceed;
    window.addEventListener("pagehide", pagehide);
    window.addEventListener("pageshow", pageshow);
    window.addEventListener("pointerdown", activity, { passive: true });
    window.addEventListener("keydown", activity);
    window.addEventListener("scroll", activity, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    armIdle();
    return () => {
      if (continueAction.current === proceed) continueAction.current = null;
      clearTimeout(idle);
      window.removeEventListener("pagehide", pagehide);
      window.removeEventListener("pageshow", pageshow);
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
      window.removeEventListener("scroll", activity);
      document.removeEventListener("visibilitychange", visibility);
      // Defer SPA-unmount finalization so Strict Mode's immediate remount can cancel it.
      teardown.current = setTimeout(() => visit.session.abandon("navigation"), 0);
    };
  }, [choice, key, userId, enabled]);

  return useCallback(() => {
    if (!enabled || preference() !== "allow") return;
    const visit = visitRef.current;
    if (!visit || visit.key !== key || captureTrackingConsent() !== visit.permission) return;
    latest.current = properties;
    continueAction.current?.();
  }, [enabled, properties, key]);
}
