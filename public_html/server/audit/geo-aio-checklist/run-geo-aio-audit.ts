import { GEO_AIO_SECTIONS } from "../../../shared/geo-aio-checklist/definitions";
import {
  computeScoreSummary,
  itemEarnedPoints,
  priorityWeight,
} from "../../../shared/geo-aio-checklist/scoring";
import type {
  GeoAioAuditResult,
  GeoAioItemResult,
  GeoAioSectionResult,
  GeoAioStatus,
} from "../../../shared/geo-aio-checklist/types";
import { collectGeoAioSnapshot } from "./collect-snapshot";
import { GEO_AIO_CHECK_FUNCTIONS } from "./checks";
import type { GeoAioSnapshot } from "./types";

const MANUAL_MESSAGE = "Требует ручной проверки";

// pageUrls + markdownMirrors included in audit payload for section B UI.

export async function runGeoAioAudit(siteUrl: string): Promise<GeoAioAuditResult> {
  const snapshot = await collectGeoAioSnapshot(siteUrl);
  return buildGeoAioResult(snapshot);
}

export function buildGeoAioResult(snapshot: GeoAioSnapshot): GeoAioAuditResult {
  const sections: GeoAioSectionResult[] = GEO_AIO_SECTIONS.map((section) => ({
    id: section.id,
    title: section.title,
    items: section.items.map((item): GeoAioItemResult => {
      const weight = priorityWeight(item.priority);

      if (item.automation === "manual" || !item.checkId) {
        return {
          id: item.id,
          label: item.label,
          priority: item.priority,
          automation: item.automation,
          status: "manual",
          message: item.comment ?? MANUAL_MESSAGE,
          weight,
          earnedPoints: 0,
        };
      }

      const checkFn = GEO_AIO_CHECK_FUNCTIONS[item.checkId];
      if (!checkFn) {
        return {
          id: item.id,
          label: item.label,
          priority: item.priority,
          automation: item.automation,
          status: "manual",
          message: MANUAL_MESSAGE,
          weight,
          earnedPoints: 0,
        };
      }

      const result = checkFn(snapshot);
      const status = result.status as GeoAioStatus;
      const earnedPoints = itemEarnedPoints(item.priority, status);

      return {
        id: item.id,
        label: item.label,
        priority: item.priority,
        automation: item.automation,
        status,
        message: result.message,
        weight,
        earnedPoints,
      };
    }),
  }));

  const allItems = sections.flatMap((section) => section.items);
  const autoItems = allItems.filter((item) => item.automation === "auto");

  const summary = {
    pass: 0,
    fail: 0,
    warning: 0,
    manual: 0,
    total: 0,
  };

  for (const item of allItems) {
    summary.total += 1;
    summary[item.status] += 1;
  }

  const autoScore = computeScoreSummary(
    autoItems.map((item) => ({
      priority: item.priority,
      status: item.status,
      earnedPoints: item.earnedPoints,
    })),
  );

  const totalScoreMax = computeScoreSummary(
    allItems.map((item) => ({
      priority: item.priority,
      status: item.status,
      earnedPoints: item.earnedPoints,
    })),
  );

  const p0Issues = allItems
    .filter(
      (item) =>
        item.priority === "P0" &&
        item.status !== "pass" &&
        item.status !== "manual",
    )
    .map((item) => ({
      id: item.id,
      label: item.label,
      status: item.status,
      message: item.message,
    }));

  return {
    siteUrl: snapshot.siteUrl,
    checkedAt: new Date().toISOString(),
    pagesChecked: snapshot.pagesChecked,
    pageUrls: snapshot.pages.map((page) => page.url),
    markdownMirrors: snapshot.markdownMirrors,
    summary,
    autoScore,
    totalScoreMax,
    sections,
    p0Issues,
  };
}
