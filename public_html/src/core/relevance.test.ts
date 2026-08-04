import { describe, expect, it } from "vitest";
import { isPhraseRelevantToPage, type PageContext } from "./relevance";

const CORPUS = [
  "купить диван",
  "диван недорого",
  "как выбрать диван",
  "угловой диван",
];

const basePage: PageContext = {
  url: "https://shop.example/catalog/divany",
  title: "",
  description: "",
  keywords: "",
  h1: "",
};

describe("isPhraseRelevantToPage", () => {
  it("matches by lemma in title", () => {
    const result = isPhraseRelevantToPage(
      "купить диван",
      { ...basePage, title: "Купить диван в интернет-магазине" },
      CORPUS,
    );

    expect(result.relevant).toBe(true);
    expect(result.reasons).toContain("lemma");
  });

  it("matches by LSI when co-occurring term is in meta", () => {
    const result = isPhraseRelevantToPage(
      "купить диван",
      { ...basePage, description: "Угловые диваны недорого" },
      CORPUS,
    );

    expect(result.relevant).toBe(true);
    expect(result.reasons).toContain("lsi");
  });

  it("matches by intent when phrase and page share commercial intent", () => {
    const result = isPhraseRelevantToPage(
      "цена дивана",
      {
        ...basePage,
        url: "https://shop.example/catalog/divany",
        title: "Каталог — купить диван",
        description: "Акции и скидки",
        h1: "Диваны",
      },
      [...CORPUS, "цена дивана"],
    );

    expect(result.relevant).toBe(true);
    expect(result.reasons).toContain("intent");
  });

  it("returns not relevant for unrelated page", () => {
    const result = isPhraseRelevantToPage(
      "купить диван",
      {
        url: "https://shop.example/blog/kak-polivat-cvety",
        title: "Как поливать комнатные цветы",
        description: "Советы садовода",
        keywords: "",
        h1: "Уход за растениями",
      },
      CORPUS,
    );

    expect(result.relevant).toBe(false);
    expect(result.reasons).toEqual([]);
  });
});
