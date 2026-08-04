import type { AlertRulesConfig } from "../config/types.js";
import type { PositionDiff } from "../storage/diff.js";

export type AlertCategory = "top20" | "landing";

export interface AlertEvent {
  id: string;
  category: AlertCategory;
  kind: PositionDiff["kind"];
  projectName: string;
  reportDate: string;
  phrase: string;
  searcher: string;
  previousPosition: number | null;
  currentPosition: number | null;
  delta: number | null;
  previousLandingUrl?: string;
  currentLandingUrl?: string;
  message: string;
}

function buildDedupKey(event: AlertEvent): string {
  return [
    event.category,
    event.kind,
    event.projectName,
    event.phrase,
    event.searcher,
    event.currentPosition,
    event.currentLandingUrl ?? "",
  ].join("|");
}

function formatMessage(diff: PositionDiff): string {
  const pos = (n: number | null) => (n === null || n === 0 ? "нет" : String(n));
  switch (diff.kind) {
    case "landing_url_changed":
      return `URL: ${diff.previousLandingUrl} → ${diff.currentLandingUrl}`;
    case "top20_enter":
      return `Вошла в ТОП20: ${pos(diff.currentPosition)}`;
    case "top20_exit":
      return `Вышла из ТОП20: было ${pos(diff.previousPosition)}`;
    default:
      return `${pos(diff.previousPosition)} → ${pos(diff.currentPosition)}${diff.delta !== null ? ` (Δ${diff.delta > 0 ? "+" : ""}${diff.delta})` : ""}`;
  }
}

function matchesRules(diff: PositionDiff, rules: AlertRulesConfig): boolean {
  switch (diff.kind) {
    case "improved":
      return (
        diff.delta !== null && diff.delta >= rules.minImproveDelta
      );
    case "declined":
      return (
        diff.delta !== null && Math.abs(diff.delta) >= rules.minDeclineDelta
      );
    case "top20_enter":
    case "top20_exit":
      return rules.top20EnterExit;
    case "landing_url_changed":
      return rules.landingUrlChanged;
    case "entered":
    case "dropped":
      return true;
    default:
      return false;
  }
}

export function diffToAlertEvent(diff: PositionDiff): AlertEvent {
  return {
    id: buildDedupKey({
      id: "",
      category: diff.reportType,
      kind: diff.kind,
      projectName: diff.projectName,
      reportDate: diff.reportDate,
      phrase: diff.phrase,
      searcher: diff.searcher,
      previousPosition: diff.previousPosition,
      currentPosition: diff.currentPosition,
      delta: diff.delta,
      previousLandingUrl: diff.previousLandingUrl,
      currentLandingUrl: diff.currentLandingUrl,
      message: formatMessage(diff),
    }),
    category: diff.reportType,
    kind: diff.kind,
    projectName: diff.projectName,
    reportDate: diff.reportDate,
    phrase: diff.phrase,
    searcher: diff.searcher,
    previousPosition: diff.previousPosition,
    currentPosition: diff.currentPosition,
    delta: diff.delta,
    previousLandingUrl: diff.previousLandingUrl,
    currentLandingUrl: diff.currentLandingUrl,
    message: formatMessage(diff),
  };
}

export function evaluateDiffs(
  diffs: PositionDiff[],
  rules: AlertRulesConfig,
): AlertEvent[] {
  return diffs
    .filter((diff) => matchesRules(diff, rules))
    .map(diffToAlertEvent);
}

export function filterUndeliveredAlerts(
  events: AlertEvent[],
  wasSent: (dedupKey: string) => boolean,
): AlertEvent[] {
  return events.filter((event) => !wasSent(event.id));
}

export { buildDedupKey as alertDedupKey };
