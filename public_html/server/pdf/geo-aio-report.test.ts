import { describe, expect, it } from "vitest";
import { generateGeoAioReportPdf } from "./geo-aio-report";
import type { GeoAioAuditResult } from "../../shared/geo-aio-checklist/types";

const sampleResult: GeoAioAuditResult = {
  siteUrl: "https://example.com/",
  checkedAt: "2026-08-03T10:00:00.000Z",
  pagesChecked: 5,
  pageUrls: ["https://example.com/", "https://example.com/about"],
  markdownMirrors: [
    { pageUrl: "https://example.com/", mirrorUrl: null, found: false },
    {
      pageUrl: "https://example.com/about",
      mirrorUrl: "https://example.com/about.md",
      found: true,
    },
  ],
  summary: { pass: 10, fail: 2, warning: 3, manual: 5, total: 20 },
  autoScore: { earned: 45, max: 80, grade: "medium" },
  totalScoreMax: { earned: 45, max: 118, grade: "medium" },
  p0Issues: [
    { id: "TECH-05", label: "SPA content", status: "fail", message: "100 символов" },
  ],
  sections: [
    {
      id: "tech",
      title: "A. Технический фундамент",
      items: [
        {
          id: "TECH-03",
          label: "HTTPS",
          priority: "P0",
          automation: "auto",
          status: "pass",
          weight: 3,
          earnedPoints: 3,
        },
      ],
    },
  ],
};

describe("generateGeoAioReportPdf", () => {
  it("returns a valid PDF buffer", async () => {
    const buffer = await generateGeoAioReportPdf(sampleResult, {});
    expect(buffer.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(buffer.length).toBeGreaterThan(1000);
  });
});
