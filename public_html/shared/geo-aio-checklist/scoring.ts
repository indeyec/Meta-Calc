import type {
  GeoAioGrade,
  GeoAioItemResult,
  GeoAioPriority,
  GeoAioScoreSummary,
  GeoAioStatus,
} from "./types";

export const PRIORITY_WEIGHTS: Record<GeoAioPriority, number> = {
  P0: 3,
  P1: 2,
  P2: 1,
};

export const GRADE_THRESHOLDS = {
  good: 71,
  medium: 41,
} as const;

export function priorityWeight(priority: GeoAioPriority): number {
  return PRIORITY_WEIGHTS[priority];
}

export function statusEarnsPoints(status: GeoAioStatus): boolean {
  return status === "pass";
}

export function partialEarnsPoints(status: GeoAioStatus): number {
  if (status === "pass") {
    return 1;
  }
  if (status === "warning") {
    return 0.5;
  }
  return 0;
}

export function gradeFromScore(earned: number): GeoAioGrade {
  if (earned >= GRADE_THRESHOLDS.good) {
    return "good";
  }
  if (earned >= GRADE_THRESHOLDS.medium) {
    return "medium";
  }
  return "critical";
}

export function computeScoreSummary(
  items: Array<{ priority: GeoAioPriority; status: GeoAioStatus; earnedPoints: number }>,
): GeoAioScoreSummary {
  let earned = 0;
  let max = 0;

  for (const item of items) {
    const weight = priorityWeight(item.priority);
    max += weight;
    earned += item.earnedPoints;
  }

  return {
    earned: Math.round(earned * 10) / 10,
    max,
    grade: gradeFromScore(earned),
  };
}

export function itemEarnedPoints(
  priority: GeoAioPriority,
  status: GeoAioStatus,
): number {
  const weight = priorityWeight(priority);
  return partialEarnsPoints(status) * weight;
}

export function applyManualOverrides(
  items: GeoAioItemResult[],
  manualChecked: Record<string, boolean>,
): GeoAioItemResult[] {
  return items.map((item) => {
    if (item.automation !== "manual") {
      return item;
    }
    const checked = manualChecked[item.id] === true;
    const status: GeoAioStatus = checked ? "pass" : "manual";
    const earnedPoints = checked ? priorityWeight(item.priority) : 0;
    return {
      ...item,
      status,
      earnedPoints,
      message: checked ? "Отмечено вручную" : item.message,
    };
  });
}

export function buildTotalScore(
  items: GeoAioItemResult[],
  manualChecked: Record<string, boolean>,
): GeoAioScoreSummary {
  const withManual = applyManualOverrides(items, manualChecked);
  return computeScoreSummary(withManual);
}
