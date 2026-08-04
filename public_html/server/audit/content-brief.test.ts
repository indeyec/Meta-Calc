import { describe, expect, it } from "vitest";
import type { ClusterMetaAuditResult } from "../../shared/cluster-meta/types";
import {
  buildClusterContentBrief,
  buildClusterContentBriefs,
  checkMetaLength,
  CONTENT_BRIEF_DESCRIPTION_LIMITS,
  CONTENT_BRIEF_TITLE_LIMITS,
  CONTENT_BRIEF_TOP_PHRASES_LIMIT,
  toRecommendedH1,
} from "./content-brief";

const CLUSTER_META: ClusterMetaAuditResult = {
  sheetUrl: "pipeline://query-clustering",
  siteUrl: "https://shop.example",
  checkedAt: "2026-07-27T00:00:00.000Z",
  urlSuggestions: [],
  unmatchedClusters: [],
  unmatchedPages: [],
  clusterAudits: [
    {
      clusterName: "диваны",
      url: "https://shop.example/catalog/divany",
      topPhrases: [{ phrase: "купить диван", frequency: 694225 }],
      audit: {
        url: "https://shop.example/catalog/divany",
        snippet: {
          title: "Купить диван",
          description:
            "Широкий выбор диванов в нашем магазине с доставкой по городу и выгодными ценами на мебель.",
          keywords: "диваны",
          h1: "Диваны",
        },
        h1Checks: {
          isEmpty: false,
          missingKeyQuery: false,
          tooLong: false,
          keyQuery: "купить диван",
        },
        phrases: [],
        unusedHighFrequency: [],
        quality: {
          score: 80,
          title: {
            score: 100,
            status: "good",
            keyQuery: "купить диван",
            hasKeyQuery: true,
          },
          description: {
            score: 80,
            status: "good",
            length: 90,
            matchedCount: 2,
            lengthStatus: "good",
            countStatus: "good",
          },
          content: {
            score: 50,
            status: "warning",
            wordCount: 10,
            matchedCount: 1,
            densityPer500: 50,
          },
        },
      },
    },
  ],
  summary: {
    totalClusters: 2,
    withUrl: 1,
    withoutUrl: 1,
    auditedCount: 1,
  },
};

describe("toRecommendedH1", () => {
  it("capitalizes the key query phrase", () => {
    expect(toRecommendedH1("купить диван")).toBe("Купить диван");
  });

  it("returns empty string for blank input", () => {
    expect(toRecommendedH1("   ")).toBe("");
  });
});

describe("checkMetaLength", () => {
  it("marks lengths inside limits as good", () => {
    expect(
      checkMetaLength(45, CONTENT_BRIEF_TITLE_LIMITS).status,
    ).toBe("good");
    expect(
      checkMetaLength(120, CONTENT_BRIEF_DESCRIPTION_LIMITS).status,
    ).toBe("good");
  });

  it("marks short and long values", () => {
    expect(checkMetaLength(20, CONTENT_BRIEF_TITLE_LIMITS).status).toBe(
      "too_short",
    );
    expect(checkMetaLength(70, CONTENT_BRIEF_TITLE_LIMITS).status).toBe(
      "too_long",
    );
    expect(
      checkMetaLength(50, CONTENT_BRIEF_DESCRIPTION_LIMITS).status,
    ).toBe("too_short");
    expect(
      checkMetaLength(200, CONTENT_BRIEF_DESCRIPTION_LIMITS).status,
    ).toBe("too_long");
  });
});

describe("buildClusterContentBrief", () => {
  it("builds top phrases, recommended H1 and meta limits", () => {
    const brief = buildClusterContentBrief(
      {
        clusterName: "диваны",
        url: "https://shop.example/catalog/divany",
        phrases: [
          { phrase: "купить диван", frequency: 694225 },
          { phrase: "диван недорого", frequency: 85545 },
          { phrase: "угловой диван", frequency: 42000 },
        ],
      },
      CLUSTER_META,
    );

    expect(brief.topPhrases).toHaveLength(3);
    expect(brief.topPhrases[0]?.phrase).toBe("купить диван");
    expect(brief.recommendedH1).toBe("Купить диван");
    expect(brief.titleLimits).toEqual(CONTENT_BRIEF_TITLE_LIMITS);
    expect(brief.descriptionLimits).toEqual(CONTENT_BRIEF_DESCRIPTION_LIMITS);
    expect(brief.currentMeta?.titleLength.status).toBe("too_short");
    expect(brief.currentMeta?.descriptionLength.status).toBe("good");
  });

  it("returns null current meta when cluster was not audited", () => {
    const brief = buildClusterContentBrief(
      {
        clusterName: "контакты",
        url: null,
        phrases: [{ phrase: "контакты магазина", frequency: 12000 }],
      },
      CLUSTER_META,
    );

    expect(brief.currentMeta).toBeNull();
    expect(brief.recommendedH1).toBe("Контакты магазина");
  });
});

describe("buildClusterContentBriefs", () => {
  it("builds briefs for all clusters", () => {
    const result = buildClusterContentBriefs(
      [
        {
          clusterName: "диваны",
          url: "https://shop.example/catalog/divany",
          phrases: [
            { phrase: "купить диван", frequency: 694225 },
            { phrase: "диваны", frequency: 100000 },
          ],
        },
        {
          clusterName: "контакты",
          url: null,
          phrases: [{ phrase: "контакты магазина", frequency: 12000 }],
        },
      ],
      CLUSTER_META,
    );

    expect(result.summary.totalClusters).toBe(2);
    expect(result.summary.withCurrentMeta).toBe(1);
    expect(result.clusters).toHaveLength(2);
    expect(result.clusters[0]?.topPhrases.length).toBeLessThanOrEqual(
      CONTENT_BRIEF_TOP_PHRASES_LIMIT,
    );
  });
});
