import { describe, expect, it } from "vitest";
import type { ClusterBlock } from "../../shared/cluster-meta/types";
import type { FetchedPageMeta } from "../crawler/meta-types";
import { matchClusterToPage, scoreClusterPage } from "./cluster-match";

const CLUSTER: ClusterBlock = {
  name: "диваны",
  url: null,
  phrases: [
    { phrase: "диваны", frequency: 100000 },
    { phrase: "купить диван", frequency: 694225 },
    { phrase: "диван недорого", frequency: 85545 },
  ],
};

const PAGES: FetchedPageMeta[] = [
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
    url: "https://shop.example/contacts",
    title: "Контакты",
    description: "Свяжитесь с нами",
    keywords: "",
    h1: "Контакты",
    bodyText: "Телефон и адрес",
    status: 200,
    error: null,
  },
];

describe("scoreClusterPage", () => {
  it("scores pages with more relevant phrases higher", () => {
    const divanyScore = scoreClusterPage(CLUSTER, PAGES[0]!);
    const contactsScore = scoreClusterPage(CLUSTER, PAGES[1]!);

    expect(divanyScore.score).toBeGreaterThan(contactsScore.score);
    expect(divanyScore.matchedPhrasesCount).toBeGreaterThan(0);
  });
});

describe("matchClusterToPage", () => {
  it("returns best matching page for cluster", () => {
    const result = matchClusterToPage(CLUSTER, PAGES);

    expect(result).not.toBeNull();
    expect(result?.suggestedUrl).toBe("https://shop.example/catalog/divany");
    expect(result?.clusterName).toBe("диваны");
    expect(result?.matchedPhrasesCount).toBeGreaterThan(0);
  });

  it("returns null when no pages provided", () => {
    expect(matchClusterToPage(CLUSTER, [])).toBeNull();
  });
});
