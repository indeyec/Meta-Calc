import { describe, expect, it } from "vitest";
import type { SiteQualityAuditResult } from "../audit/site-quality-audit";
import { generateSiteQualityReportPdf } from "./site-quality-report";

const sampleResult: SiteQualityAuditResult = {
  siteUrl: "https://example.com",
  pages: [
    {
      url: "https://example.com/page",
      snippet: {
        title: "Купить диван",
        description: "Описание страницы с ключевыми фразами",
        h1: "Диваны",
      },
      keyQuery: "купить диван",
      quality: {
        score: 75,
        title: {
          score: 100,
          status: "good",
          keyQuery: "купить диван",
          hasKeyQuery: true,
        },
        description: {
          score: 70,
          status: "warning",
          length: 90,
          matchedCount: 2,
          lengthStatus: "good",
          countStatus: "warning",
        },
        content: {
          score: 50,
          status: "warning",
          wordCount: 120,
          matchedCount: 2,
          densityPer500: 8.3,
        },
      },
    },
  ],
  summary: {
    pageCount: 1,
    averageScore: 75,
    phraseCount: 2,
    goodCount: 1,
    warningCount: 0,
    badCount: 0,
  },
};

describe("generateSiteQualityReportPdf", () => {
  it("returns a valid PDF buffer with site quality content", async () => {
    const pdf = await generateSiteQualityReportPdf(sampleResult);

    expect(pdf.length).toBeGreaterThan(100);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  });

  it("generates report for empty pages list", async () => {
    const pdf = await generateSiteQualityReportPdf({
      siteUrl: "https://example.com",
      pages: [],
      summary: {
        pageCount: 0,
        averageScore: 0,
        phraseCount: 1,
        goodCount: 0,
        warningCount: 0,
        badCount: 0,
      },
    });

    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  });
});
