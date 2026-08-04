import { describe, expect, it } from "vitest";
import { generateGapAuditReportPdf } from "./gap-report";

describe("generateGapAuditReportPdf", () => {
  it("returns a valid PDF buffer with gap audit content", async () => {
    const pdf = await generateGapAuditReportPdf({
      siteUrl: "https://example.com",
      pages: [
        {
          url: "https://example.com/catalog",
          snippet: {
            title: "Каталог",
            description: "Описание",
            keywords: "мебель",
            h1: "Каталог мебели",
          },
          missingPhrases: [
            {
              phrase: "купить диван",
              frequency: 694225,
              reasons: ["lemma", "intent"],
            },
          ],
        },
      ],
      summary: {
        pageCount: 5,
        pagesWithGaps: 1,
        phraseCount: 10,
      },
    });

    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(1000);
  });

  it("generates report when no gaps found", async () => {
    const pdf = await generateGapAuditReportPdf({
      siteUrl: "https://example.com",
      pages: [],
      summary: {
        pageCount: 3,
        pagesWithGaps: 0,
        phraseCount: 5,
      },
    });

    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
  });
});
