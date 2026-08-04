import { describe, expect, it } from "vitest";
import type { ClusterBlock } from "../../shared/cluster-meta/types";
import type { PageWithLinks } from "../../shared/internal-links/types";
import { buildLinkGraph } from "./build-link-graph";
import {
  auditInternalLinksFromData,
  buildPageRankEntries,
  buildLinkRecommendations,
  resolveClusterTargets,
} from "./internal-links-recommendations";

function makePage(
  url: string,
  links: Array<{ targetUrl: string; anchor: string }>,
  meta: Partial<PageWithLinks> = {},
): PageWithLinks {
  return {
    url,
    title: meta.title ?? url,
    description: meta.description ?? "",
    keywords: meta.keywords ?? "",
    h1: meta.h1 ?? "",
    bodyText: meta.bodyText ?? "",
    outboundLinks: links,
    status: 200,
    error: null,
  };
}

describe("buildLinkGraph", () => {
  it("builds edges from outbound links", () => {
    const graph = buildLinkGraph([
      makePage("https://example.com/", [
        { targetUrl: "https://example.com/about", anchor: "О нас" },
      ]),
      makePage("https://example.com/about", []),
    ]);

    expect(graph.pages).toContain("https://example.com/");
    expect(graph.edges).toHaveLength(1);
    expect(graph.edges[0]).toEqual({
      sourceUrl: "https://example.com/",
      targetUrl: "https://example.com/about",
      anchor: "О нас",
    });
  });
});

describe("internal links recommendations", () => {
  const clusters: ClusterBlock[] = [
    {
      name: "Услуги",
      url: "https://example.com/services",
      phrases: [{ phrase: "seo услуги", frequency: 500 }],
    },
    {
      name: "О компании",
      url: "https://example.com/about",
      phrases: [{ phrase: "о компании", frequency: 100 }],
    },
  ];

  const pages: PageWithLinks[] = [
    makePage(
      "https://example.com/",
      [{ targetUrl: "https://example.com/blog", anchor: "Блог" }],
      {
        title: "Главная",
        h1: "Главная",
        bodyText: "seo услуги и продвижение сайтов",
      },
    ),
    makePage("https://example.com/blog", [
      { targetUrl: "https://example.com/", anchor: "Домой" },
    ], {
      title: "Блог",
      bodyText: "статьи про seo",
    }),
    makePage("https://example.com/services", [], {
      title: "SEO услуги",
      h1: "SEO услуги",
      bodyText: "заказать seo",
    }),
    makePage("https://example.com/about", [], {
      title: "О компании",
      h1: "О компании",
      bodyText: "информация о компании",
    }),
  ];

  it("computes page ranks and recommendations", () => {
    const graph = buildLinkGraph(pages);
    const result = auditInternalLinksFromData({ graph, pages, clusters });

    expect(result.pageRanks.length).toBeGreaterThan(0);
    expect(result.targets.length).toBe(2);
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.recommendations[0]?.suggestedAnchor).toBeTruthy();
  });

  it("prioritizes low page rank targets", () => {
    const graph = buildLinkGraph(pages);
    const pagesByUrl = new Map(pages.map((page) => [page.url, page]));
    const pageRanks = buildPageRankEntries({ graph, pagesByUrl });
    const targets = resolveClusterTargets(clusters, pages, pageRanks);

    expect(targets[0]?.url).toBeTruthy();
    expect(targets.every((target) => target.priorityScore > 0)).toBe(true);
  });

  it("skips self-links in recommendations", () => {
    const graph = buildLinkGraph(pages);
    const pagesByUrl = new Map(pages.map((page) => [page.url, page]));
    const pageRanks = buildPageRankEntries({ graph, pagesByUrl });
    const targets = resolveClusterTargets(clusters, pages, pageRanks);
    const recommendations = buildLinkRecommendations({
      graph,
      pageRanks,
      targets,
      pagesByUrl,
      clusters,
    });

    for (const recommendation of recommendations) {
      expect(recommendation.fromUrl).not.toBe(recommendation.toUrl);
    }
  });
});
