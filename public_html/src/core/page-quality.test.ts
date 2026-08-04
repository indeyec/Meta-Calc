import { describe, expect, it } from "vitest";
import { computePageQuality } from "./page-quality";

const phrases = [
  "купить диван",
  "купить диван недорого",
  "купить угловой диван",
  "купить диван кровать",
  "диван",
];

describe("computePageQuality", () => {
  it("scores title when key query is present regardless of word order", () => {
    const result = computePageQuality({
      title: "диван купить в Москве",
      description: "",
      bodyText: "",
      phrases,
      keyQuery: "купить диван",
    });

    expect(result.title.hasKeyQuery).toBe(true);
    expect(result.title.score).toBe(100);
  });

  it("scores description using length, phrase count and presence", () => {
    const description =
      "Купить диван недорого в нашем магазине. Угловые диваны и диван-кровать с доставкой по городу. Широкий выбор мебели для дома.";

    const result = computePageQuality({
      title: "Купить диван",
      description,
      bodyText: "",
      phrases,
      keyQuery: "купить диван",
    });

    expect(result.description.matchedCount).toBeGreaterThanOrEqual(3);
    expect(result.description.length).toBeGreaterThanOrEqual(
      120,
    );
    expect(result.description.score).toBeGreaterThan(0);
  });

  it("scores content density per 500 words", () => {
    const words = Array.from({ length: 500 }, (_, index) =>
      index % 2 === 0 ? "диван" : "мебель",
    ).join(" ");

    const result = computePageQuality({
      title: "Купить диван",
      description: "",
      bodyText: `${words} купить диван недорого угловой диван`,
      phrases,
      keyQuery: "купить диван",
    });

    expect(result.content.wordCount).toBeGreaterThanOrEqual(500);
    expect(result.content.matchedCount).toBeGreaterThan(0);
    expect(result.content.score).toBeGreaterThan(0);
  });

  it("returns overall score between 1 and 100", () => {
    const result = computePageQuality({
      title: "Купить диван",
      description:
        "Купить диван недорого, угловой диван и диван-кровать в наличии. Доставка по городу и выгодные цены на мебель для дома каждый день.",
      bodyText: "купить диван недорого ".repeat(120),
      phrases,
      keyQuery: "купить диван",
    });

    expect(result.score).toBeGreaterThanOrEqual(1);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("returns zero title score when key query is missing", () => {
    const result = computePageQuality({
      title: "Магазин мебели",
      description: "",
      bodyText: "",
      phrases,
      keyQuery: "купить диван",
    });

    expect(result.title.hasKeyQuery).toBe(false);
    expect(result.title.score).toBe(0);
  });
});
