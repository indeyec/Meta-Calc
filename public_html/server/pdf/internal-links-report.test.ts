import { describe, expect, it } from "vitest";
import type { InternalLinksAuditResult } from "../../shared/internal-links/types";
import { generateInternalLinksReportPdf } from "./internal-links-report";

const sampleResult: InternalLinksAuditResult = {
  sheetUrl: "https://docs.google.com/spreadsheets/d/test/edit",
  siteUrl: "https://example.com",
  checkedAt: "2026-07-29T00:00:00.000Z",
  pageRanks: [
    {
      url: "https://example.com/",
      pageRank: 0.6,
      normalizedScore: 100,
      inlinks: 2,
      outlinks: 3,
      title: "Главная",
    },
    {
      url: "https://example.com/about",
      pageRank: 0.2,
      normalizedScore: 10,
      inlinks: 0,
      outlinks: 1,
      title: "О компании",
    },
  ],
  recommendations: [
    {
      fromUrl: "https://example.com/",
      toUrl: "https://example.com/about",
      suggestedAnchor: "о компании",
      clusterName: "О компании",
      fromPageRank: 100,
      toPageRank: 10,
      alreadyLinked: false,
      reason: "Низкий PR цели",
    },
  ],
  summary: {
    pageCount: 2,
    edgeCount: 3,
    recommendationCount: 1,
    averagePageRank: 55,
    clusterTargetCount: 1,
  },
};

describe("generateInternalLinksReportPdf", () => {
  it("returns a valid PDF buffer", async () => {
    const pdf = await generateInternalLinksReportPdf(sampleResult);

    expect(pdf.length).toBeGreaterThan(100);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  });

  it("generates report without recommendations", async () => {
    const pdf = await generateInternalLinksReportPdf({
      ...sampleResult,
      recommendations: [],
      summary: {
        ...sampleResult.summary,
        recommendationCount: 0,
      },
    });

    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  });
});
