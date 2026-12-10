import type { PlanSummaryProperties, PlanSummaryVisitProperties } from "./analytics";

export type PlanSummaryEvent =
  | { event: "Plan Summary Viewed"; properties: PlanSummaryVisitProperties }
  | { event: "Plan Summary Continue Clicked"; properties: PlanSummaryVisitProperties & { duration_seconds: number } }
  | { event: "Plan Summary Abandoned"; properties: PlanSummaryVisitProperties & { duration_seconds: number; exit_reason: "navigation" | "page_exit" | "inactivity" } };

export function createPlanSummarySession(id: string, initial: PlanSummaryProperties, emit: (item: PlanSummaryEvent) => void, clock = Date.now) {
  let properties = { ...initial };
  let startedAt = 0;
  let viewed = false;
  let outcome: "open" | "continued" | "abandoned" | "discarded" = "open";
  const context = () => ({ ...properties, plan_summary_visit_id: id });
  const duration = () => Math.max(0, Math.round((clock() - startedAt) / 1000));
  return {
    get outcome() { return outcome; },
    update(next: PlanSummaryProperties) { properties = { ...next }; },
    start() {
      if (viewed || outcome !== "open") return;
      viewed = true;
      startedAt = clock();
      emit({ event: "Plan Summary Viewed", properties: context() });
    },
    continue() {
      if (!viewed || outcome !== "open") return;
      outcome = "continued";
      emit({ event: "Plan Summary Continue Clicked", properties: { ...context(), duration_seconds: duration() } });
    },
    abandon(exitReason: "navigation" | "page_exit" | "inactivity") {
      if (!viewed || outcome !== "open") return;
      outcome = "abandoned";
      emit({ event: "Plan Summary Abandoned", properties: { ...context(), duration_seconds: duration(), exit_reason: exitReason } });
    },
    discard() { outcome = "discarded"; },
  };
}
