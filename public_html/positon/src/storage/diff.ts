import { isInTop20 } from "../extract/position-status.js";
import type { LandingReport, Top20Report } from "../extract/types.js";

export type DiffKind =
  | "improved"
  | "declined"
  | "entered"
  | "dropped"
  | "unchanged"
  | "top20_enter"
  | "top20_exit"
  | "landing_url_changed";

export interface PositionDiff {
  kind: DiffKind;
  reportType: "top20" | "landing";
  projectName: string;
  reportDate: string;
  phrase: string;
  searcher: string;
  previousPosition: number | null;
  currentPosition: number | null;
  delta: number | null;
  previousLandingUrl?: string;
  currentLandingUrl?: string;
}

function positionKey(phrase: string, searcher: string): string {
  return `${phrase}\0${searcher}`;
}

export function diffTop20Reports(
  previous: Top20Report | null,
  current: Top20Report,
): PositionDiff[] {
  if (!previous) {
    return [];
  }

  const prevMap = new Map<string, { position: number | null }>();
  for (const item of previous.phrases) {
    for (const pos of item.positions) {
      prevMap.set(positionKey(item.phrase, pos.searcher), {
        position: pos.position,
      });
    }
  }

  const diffs: PositionDiff[] = [];
  for (const item of current.phrases) {
    for (const pos of item.positions) {
      const key = positionKey(item.phrase, pos.searcher);
      const prev = prevMap.get(key);
      const prevPos = prev?.position ?? null;
      const curPos = pos.position;

      if (pos.status === "unchanged" || pos.status === "not_checked") {
        continue;
      }

      let kind: DiffKind = pos.status as DiffKind;
      if (pos.status === "improved" || pos.status === "declined") {
        kind = pos.status;
      } else if (pos.status === "entered") {
        kind = isInTop20(curPos ?? 0) ? "top20_enter" : "entered";
      } else if (pos.status === "dropped") {
        kind = prevPos !== null && isInTop20(prevPos) ? "top20_exit" : "dropped";
      }

      diffs.push({
        kind,
        reportType: "top20",
        projectName: current.projectName,
        reportDate: current.reportDate,
        phrase: item.phrase,
        searcher: pos.searcher,
        previousPosition: prevPos,
        currentPosition: curPos,
        delta: pos.delta,
      });
    }
  }

  return diffs;
}

export function diffLandingReports(
  previous: LandingReport | null,
  current: LandingReport,
): PositionDiff[] {
  if (!previous) {
    return [];
  }

  const prevUrlByKey = new Map<string, string>();
  const prevPosByKey = new Map<string, number>();

  for (const page of previous.landingPages) {
    for (const phrase of page.phrases) {
      const key = positionKey(phrase.phrase, phrase.searcher);
      prevUrlByKey.set(key, page.url);
      prevPosByKey.set(key, phrase.position);
    }
  }
  for (const row of previous.unmapped) {
    const key = positionKey(row.phrase, row.searcher);
    prevUrlByKey.set(key, "-");
    prevPosByKey.set(key, row.position);
  }

  const diffs: PositionDiff[] = [];
  const currentKeys = new Set<string>();

  const scanCurrent = (
    phrase: string,
    searcher: string,
    position: number,
    url: string,
  ): void => {
    const key = positionKey(phrase, searcher);
    currentKeys.add(key);
    const prevUrl = prevUrlByKey.get(key);
    const prevPos = prevPosByKey.get(key);

    if (prevUrl !== undefined && prevUrl !== url) {
      diffs.push({
        kind: "landing_url_changed",
        reportType: "landing",
        projectName: current.projectName,
        reportDate: current.reportDate,
        phrase,
        searcher,
        previousPosition: prevPos ?? null,
        currentPosition: position,
        delta: prevPos !== undefined ? prevPos - position : null,
        previousLandingUrl: prevUrl,
        currentLandingUrl: url,
      });
    }
  };

  for (const page of current.landingPages) {
    for (const phrase of page.phrases) {
      scanCurrent(phrase.phrase, phrase.searcher, phrase.position, page.url);
    }
  }
  for (const row of current.unmapped) {
    scanCurrent(row.phrase, row.searcher, row.position, "-");
  }

  return diffs;
}
