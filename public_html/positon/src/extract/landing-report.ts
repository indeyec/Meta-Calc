import { parseLandingHtml } from "../import/html-landing-parser.js";
import { isInRankRange } from "./position-status.js";
import type { LandingReport, ParsedLandingTable } from "./types.js";

export function buildLandingReport(parsed: ParsedLandingTable): LandingReport {
  const landingMap = new Map<
    string,
    LandingReport["landingPages"][number]["phrases"]
  >();
  const unmapped: LandingReport["unmapped"] = [];

  for (const row of parsed.rows) {
    if (!isInRankRange(row.position)) {
      continue;
    }

    if (row.landingUrl === "-" || row.landingUrl === "") {
      unmapped.push({
        phrase: row.phrase,
        searcher: row.searcher,
        position: row.position,
        ...(row.wordstat !== undefined ? { wordstat: row.wordstat } : {}),
      });
      continue;
    }

    const list = landingMap.get(row.landingUrl) ?? [];
    list.push({
      phrase: row.phrase,
      searcher: row.searcher,
      position: row.position,
      ...(row.wordstat !== undefined ? { wordstat: row.wordstat } : {}),
    });
    landingMap.set(row.landingUrl, list);
  }

  return {
    projectName: parsed.projectName,
    groupName: parsed.groupName,
    reportDate: parsed.reportDate,
    source: "html",
    landingPages: [...landingMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([url, phrases]) => ({ url, phrases })),
    unmapped,
  };
}

export function buildLandingReportFromHtml(html: string): LandingReport {
  return buildLandingReport(parseLandingHtml(html));
}
