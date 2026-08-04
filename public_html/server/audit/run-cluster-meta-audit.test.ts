import { describe, expect, it } from "vitest";
import type { FetchedPageMeta } from "../crawler/meta-types";
import {
  buildUnmatchedLists,
  runClusterMetaAudit,
} from "./run-cluster-meta-audit";

const SAMPLE_CSV = [
  "диваны,100000,https://shop.example/catalog/divany",
  "купить диван,694225,",
  "",
  "",
  "кровати,50000,",
  "купить кровать,12000,",
].join("\n");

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
  {
    url: "https://shop.example/catalog/krovati",
    title: "Купить кровать",
    description: "Кровати в наличии",
    keywords: "кровати",
    h1: "Кровати",
    bodyText: "Каталог кроватей",
    status: 200,
    error: null,
  },
  {
    url: "https://shop.example/about",
    title: "О компании",
    description: "О нас",
    keywords: "",
    h1: "О компании",
    bodyText: "Информация о компании",
    status: 200,
    error: null,
  },
];

describe("runClusterMetaAudit", () => {
  it("audits clusters with url and suggests url for clusters without url", async () => {
    const result = await runClusterMetaAudit(
      {
        sheetUrl:
          "https://docs.google.com/spreadsheets/d/abc123/edit?gid=0",
        siteUrl: "https://shop.example",
      },
      {
        fetchSheetCsv: async () => SAMPLE_CSV,
        discoverUrls: async () => ({
          startUrl: "https://shop.example",
          origin: "https://shop.example",
          urls: MOCK_PAGES.map((page) => page.url),
          stats: { fromSitemap: 2, fromBfs: 0, total: 2 },
        }),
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
        now: () => "2026-07-24T00:00:00.000Z",
      },
    );

    expect(result.checkedAt).toBe("2026-07-24T00:00:00.000Z");
    expect(result.siteUrl).toBe("https://shop.example");
    expect(result.summary).toEqual({
      totalClusters: 2,
      withUrl: 1,
      withoutUrl: 1,
      auditedCount: 1,
    });
    expect(result.clusterAudits).toHaveLength(1);
    expect(result.clusterAudits[0]?.clusterName).toBe("диваны");
    expect(result.clusterAudits[0]?.topPhrases).toHaveLength(2);
    expect(result.urlSuggestions).toHaveLength(1);
    expect(result.urlSuggestions[0]?.clusterName).toBe("кровати");
    expect(result.unmatchedClusters).toEqual([]);
    expect(result.unmatchedPages).toEqual([
      {
        url: "https://shop.example/about",
        title: "О компании",
      },
    ]);
  });

  it("infers site url from cluster urls when siteUrl is omitted", async () => {
    const result = await runClusterMetaAudit(
      {
        sheetUrl:
          "https://docs.google.com/spreadsheets/d/abc123/edit?gid=0",
      },
      {
        fetchSheetCsv: async () =>
          "диваны,100000,https://shop.example/catalog/divany\n",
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
      },
    );

    expect(result.siteUrl).toBe("https://shop.example");
    expect(result.summary.auditedCount).toBe(1);
  });

  it("throws when clusters are missing and site url cannot be inferred", async () => {
    await expect(
      runClusterMetaAudit(
        {
          sheetUrl:
            "https://docs.google.com/spreadsheets/d/abc123/edit?gid=0",
        },
        {
          fetchSheetCsv: async () =>
            "кровати,50000,\nкупить кровать,12000,\n",
        },
      ),
    ).rejects.toThrow("Укажите URL сайта");
  });

  it("throws when table has no clusters", async () => {
    await expect(
      runClusterMetaAudit(
        {
          sheetUrl:
            "https://docs.google.com/spreadsheets/d/abc123/edit?gid=0",
          siteUrl: "https://shop.example",
        },
        {
          fetchSheetCsv: async () => "",
        },
      ),
    ).rejects.toThrow("В таблице нет кластеров");
  });

  it("buildUnmatchedLists separates unmatched clusters and crawl pages", () => {
    const clustersWithUrl = [
      {
        name: "диваны",
        url: "https://shop.example/catalog/divany",
        phrases: [{ phrase: "диваны", frequency: 100 }],
      },
      {
        name: "столы",
        url: "https://shop.example/catalog/stoly",
        phrases: [{ phrase: "столы", frequency: 50 }],
      },
    ];
    const clustersWithoutUrl = [
      {
        name: "кровати",
        phrases: [{ phrase: "кровати", frequency: 50 }],
        url: null,
      },
      {
        name: "шкафы",
        phrases: [{ phrase: "шкафы", frequency: 10 }],
        url: null,
      },
    ];

    const { unmatchedClusters, unmatchedPages } = buildUnmatchedLists(
      clustersWithUrl,
      clustersWithoutUrl,
      [
        {
          clusterName: "диваны",
          url: "https://shop.example/catalog/divany",
          topPhrases: [],
          audit: {} as never,
        },
      ],
      [
        {
          clusterName: "кровати",
          suggestedUrl: "https://shop.example/catalog/krovati",
          score: 1,
          matchedPhrasesCount: 1,
        },
      ],
      MOCK_PAGES,
    );

    expect(unmatchedClusters).toEqual([
      { clusterName: "столы" },
      { clusterName: "шкафы" },
    ]);
    expect(unmatchedPages).toEqual([
      {
        url: "https://shop.example/about",
        title: "О компании",
      },
    ]);
  });
});
