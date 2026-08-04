import { describe, expect, it } from "vitest";
import type { ContentBriefExportInput } from "../audit/parse-content-brief-export";
import { generateContentBriefReportPdf } from "./content-brief-report";

const sampleInput: ContentBriefExportInput = {
  siteUrl: "https://shop.example",
  checkedAt: "2026-07-27T00:00:00.000Z",
  contentBriefs: {
    clusters: [
      {
        clusterName: "диваны",
        url: "https://shop.example/catalog/divany",
        topPhrases: [
          { phrase: "купить диван", frequency: 694225 },
          { phrase: "диван недорого", frequency: 85545 },
        ],
        recommendedH1: "Купить диван",
        titleLimits: { min: 30, max: 60 },
        descriptionLimits: { min: 70, max: 160 },
        currentMeta: {
          title: "Купить диван",
          description:
            "Широкий выбор диванов в нашем магазине с доставкой по городу и выгодными ценами на мебель.",
          h1: "Диваны",
          titleLength: { length: 12, min: 30, max: 60, status: "too_short" },
          descriptionLength: {
            length: 90,
            min: 70,
            max: 160,
            status: "good",
          },
        },
      },
    ],
    summary: {
      totalClusters: 1,
      withCurrentMeta: 1,
    },
  },
};

describe("generateContentBriefReportPdf", () => {
  it("returns a valid PDF buffer with brief content", async () => {
    const pdf = await generateContentBriefReportPdf(sampleInput);

    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(1000);
  });

  it("generates PDF when current meta is missing", async () => {
    const pdf = await generateContentBriefReportPdf({
      ...sampleInput,
      contentBriefs: {
        clusters: [
          {
            ...sampleInput.contentBriefs.clusters[0]!,
            currentMeta: null,
          },
        ],
        summary: {
          totalClusters: 1,
          withCurrentMeta: 0,
        },
      },
    });

    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(500);
  });
});
