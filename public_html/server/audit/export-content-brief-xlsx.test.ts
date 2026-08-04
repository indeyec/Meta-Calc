import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import type { ContentBriefExportInput } from "./parse-content-brief-export";
import {
  buildContentBriefWorkbook,
  exportContentBriefXlsx,
} from "./export-content-brief-xlsx";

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

describe("exportContentBriefXlsx", () => {
  it("builds workbook with info, briefs and phrases sheets", () => {
    const workbook = buildContentBriefWorkbook(sampleInput);

    expect(workbook.SheetNames).toEqual(["Инфо", "Брифы", "Фразы"]);

    const briefsSheet = XLSX.utils.sheet_to_json<Record<string, string>>(
      workbook.Sheets["Брифы"],
    );
    expect(briefsSheet[0]?.Кластер).toBe("диваны");
    expect(briefsSheet[0]?.["Рекомендуемый H1"]).toBe("Купить диван");

    const phrasesSheet = XLSX.utils.sheet_to_json<Record<string, string | number>>(
      workbook.Sheets["Фразы"],
    );
    expect(phrasesSheet).toHaveLength(2);
    expect(phrasesSheet[0]?.Запрос).toBe("купить диван");
  });

  it("returns a readable xlsx buffer", () => {
    const buffer = exportContentBriefXlsx(sampleInput);
    const workbook = XLSX.read(buffer, { type: "buffer" });

    expect(workbook.SheetNames).toContain("Брифы");
    expect(buffer.byteLength).toBeGreaterThan(100);
  });
});
