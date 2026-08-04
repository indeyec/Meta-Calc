import { describe, expect, it } from "vitest";
import type { FetchedPageMeta } from "../crawler/meta-types";
import { runSeoPipeline } from "./run-seo-pipeline";

const MOCK_PAGES: FetchedPageMeta[] = [
  {
    url: "https://shop.example/catalog/divany",
    title: "Купить диван недорого",
    description: "Широкий выбор диванов",
    keywords: "диваны",
    h1: "Диваны",
    bodyText: "Каталог диванов",
    status: 200,
    error: null,
  },
];

describe("runSeoPipeline", () => {
  it("runs cluster-meta audit from in-memory clusters", async () => {
    const result = await runSeoPipeline(
      {
        siteUrl: "https://shop.example",
        clusters: [
          {
            name: "диваны",
            url: "https://shop.example/catalog/divany",
            phrases: [
              { phrase: "купить диван", frequency: 694225 },
              { phrase: "диваны", frequency: 100000 },
            ],
          },
        ],
      },
      {
        fetchPagesMeta: async (urls: string[]) => ({
          pages: urls.map(
            (url) =>
              MOCK_PAGES.find((page) => page.url === url) ?? {
                url,
                title: "",
                description: "",
                keywords: "",
                h1: "",
                bodyText: "",
                status: 404,
                error: "Not found",
              },
          ),
          stats: { total: urls.length, success: urls.length, failed: 0 },
        }),
        now: () => "2026-07-27T00:00:00.000Z",
      },
    );

    expect(result.checkedAt).toBe("2026-07-27T00:00:00.000Z");
    expect(result.siteUrl).toBe("https://shop.example");
    expect(result.clusterMeta.sheetUrl).toBe("pipeline://query-clustering");
    expect(result.clusterMeta.clusterAudits).toHaveLength(1);
    expect(result.clusterMeta.clusterAudits[0]?.clusterName).toBe("диваны");
    expect(result.clusterMeta.clusterAudits[0]?.topPhrases).toHaveLength(2);
    expect(result.clusterGaps.summary.withUrl).toBe(1);
    expect(result.clusterGaps.summary.auditedCount).toBe(1);
    expect(result.clusterGaps.clusters[0]?.clusterName).toBe("диваны");
    expect(result.contentBriefs.summary.totalClusters).toBe(1);
    expect(result.contentBriefs.summary.withCurrentMeta).toBe(1);
    expect(result.contentBriefs.clusters[0]?.recommendedH1).toBe("Купить диван");
    expect(result.contentBriefs.clusters[0]?.topPhrases).toHaveLength(2);
  });

  it("throws when clusters are empty", async () => {
    await expect(
      runSeoPipeline({
        siteUrl: "https://shop.example",
        clusters: [],
      }),
    ).rejects.toThrow("Нет кластеров для pipeline");
  });

  it("throws when site url is missing", async () => {
    await expect(
      runSeoPipeline({
        siteUrl: "   ",
        clusters: [
          {
            name: "диваны",
            url: "https://shop.example/catalog/divany",
            phrases: [{ phrase: "купить диван", frequency: 100 }],
          },
        ],
      }),
    ).rejects.toThrow("Укажите URL сайта");
  });
});
