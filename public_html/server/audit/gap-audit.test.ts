import { describe, expect, it } from "vitest";
import { auditClusterGaps, auditPageGaps, auditSiteGaps } from "./gap-audit";
import type { GapPageInput } from "./gap-audit";

const PHRASES = [
  { phrase: "купить диван", frequency: 694225 },
  { phrase: "диван недорого", frequency: 85545 },
  { phrase: "как выбрать диван", frequency: 42000 },
  { phrase: "контакты магазина", frequency: 12000 },
];

const PHRASE_TEXTS = PHRASES.map((item) => item.phrase);

describe("auditPageGaps", () => {
  it("returns missing relevant phrases sorted by frequency", () => {
    const page: GapPageInput = {
      url: "https://shop.example/catalog",
      title: "Каталог мебели",
      description: "Большой выбор товаров",
      keywords: "",
      h1: "Мебель",
    };

    const result = auditPageGaps(page, PHRASES, PHRASE_TEXTS);

    expect(result).not.toBeNull();
    expect(result?.missingPhrases.map((item) => item.phrase)).toContain(
      "купить диван",
    );
    expect(result?.missingPhrases[0]?.phrase).toBe("купить диван");
  });

  it("may report informational phrase gaps on commercial pages via LSI", () => {
    const page: GapPageInput = {
      url: "https://shop.example/catalog/divany",
      title: "Купить диван недорого",
      description: "Широкий выбор",
      keywords: "купить диван",
      h1: "Диваны",
    };

    const result = auditPageGaps(page, PHRASES, PHRASE_TEXTS);

    if (result === null) {
      return;
    }

    expect(result.missingPhrases.map((item) => item.phrase)).not.toContain(
      "купить диван",
    );
    expect(result.missingPhrases.map((item) => item.phrase)).not.toContain(
      "диван недорого",
    );
  });

  it("returns null when page is not relevant to any phrase", () => {
    const page: GapPageInput = {
      url: "https://shop.example/blog/kak-polivat-cvety",
      title: "Как поливать комнатные цветы",
      description: "Советы садовода",
      keywords: "",
      h1: "Уход за растениями",
    };

    expect(auditPageGaps(page, PHRASES, PHRASE_TEXTS)).toBeNull();
  });
});

describe("auditClusterGaps", () => {
  it("audits each cluster phrases against its url page", () => {
    const page: GapPageInput = {
      url: "https://shop.example/catalog/divany",
      title: "Купить диван недорого",
      description: "Широкий выбор",
      keywords: "купить диван",
      h1: "Диваны",
    };
    const pagesByUrl = new Map([[page.url, page]]);

    const result = auditClusterGaps(
      [
        {
          clusterName: "диваны",
          url: page.url,
          phrases: [
            { phrase: "купить диван", frequency: 694225 },
            { phrase: "диван недорого", frequency: 85545 },
            { phrase: "как выбрать диван", frequency: 42000 },
          ],
        },
        {
          clusterName: "контакты",
          url: null,
          phrases: [{ phrase: "контакты магазина", frequency: 12000 }],
        },
      ],
      pagesByUrl,
    );

    expect(result.summary.totalClusters).toBe(2);
    expect(result.summary.withUrl).toBe(1);
    expect(result.summary.auditedCount).toBe(1);
    expect(result.clusters).toHaveLength(1);
    expect(result.clusters[0]?.clusterName).toBe("диваны");
    expect(result.clusters[0]?.gap?.missingPhrases.map((item) => item.phrase)).toContain(
      "как выбрать диван",
    );
  });

  it("marks clusters with missing page as skipped", () => {
    const result = auditClusterGaps(
      [
        {
          clusterName: "диваны",
          url: "https://shop.example/missing",
          phrases: [{ phrase: "купить диван", frequency: 100 }],
        },
      ],
      new Map(),
    );

    expect(result.summary.skippedNoPage).toBe(1);
    expect(result.clusters[0]?.gap).toBeNull();
    expect(result.clusters[0]?.skippedReason).toBe("page_not_fetched");
  });
});

describe("auditSiteGaps", () => {
  it("aggregates pages with gaps and sorts by missing count", () => {
    const pages: GapPageInput[] = [
      {
        url: "https://shop.example/catalog",
        title: "Каталог мебели",
        description: "Большой выбор",
        keywords: "",
        h1: "Мебель",
      },
      {
        url: "https://shop.example/contacts",
        title: "Контакты",
        description: "Телефон и адрес",
        keywords: "",
        h1: "Связаться с нами",
      },
    ];

    const result = auditSiteGaps("https://shop.example", pages, PHRASES);

    expect(result.summary.pageCount).toBe(2);
    expect(result.summary.pagesWithGaps).toBeGreaterThan(0);
    expect(result.pages[0]?.missingPhrases.length).toBeGreaterThanOrEqual(
      result.pages[result.pages.length - 1]?.missingPhrases.length ?? 0,
    );
  });
});
