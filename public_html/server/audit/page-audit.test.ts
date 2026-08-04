import { describe, expect, it } from "vitest";
import { auditPage } from "./page-audit";

describe("auditPage", () => {
  const phrases = [
    { phrase: "купить диван", frequency: 694225 },
    { phrase: "купить диван недорого", frequency: 85545 },
    { phrase: "купить угловой диван", frequency: 59125 },
    { phrase: "купить диван кровать", frequency: 58830 },
  ];

  it("marks used phrases and returns top unused high-frequency phrases", () => {
    const result = auditPage(
      "https://example.com/divany",
      {
        title: "Купить диван недорого",
        description: "Широкий выбор мебели",
        keywords: "купить диван кровать",
        h1: "Купить диван",
        bodyText: "",
      },
      phrases,
    );

    expect(result.h1Checks).toEqual({
      isEmpty: false,
      missingKeyQuery: false,
      tooLong: false,
      keyQuery: "купить диван",
    });

    expect(result.phrases.find((item) => item.phrase === "купить диван")?.used).toBe(
      true,
    );
    expect(
      result.phrases.find((item) => item.phrase === "купить угловой диван")?.used,
    ).toBe(false);

    expect(result.unusedHighFrequency).toEqual([
      { phrase: "купить угловой диван", frequency: 59125 },
    ]);
    expect(result.quality.score).toBeGreaterThanOrEqual(1);
    expect(result.quality.title.hasKeyQuery).toBe(true);
  });

  it("flags empty H1 and missing key query", () => {
    const result = auditPage(
      "https://example.com/",
      {
        title: "Магазин",
        description: "Описание",
        keywords: "",
        h1: "",
        bodyText: "",
      },
      phrases,
    );

    expect(result.h1Checks.isEmpty).toBe(true);
    expect(result.h1Checks.missingKeyQuery).toBe(true);
  });

  it("flags H1 longer than 20 characters", () => {
    const result = auditPage(
      "https://example.com/",
      {
        title: "Купить диван",
        description: "Описание",
        keywords: "",
        h1: "Купить диван недорого в Москве",
        bodyText: "",
      },
      phrases,
    );

    expect(result.h1Checks.tooLong).toBe(true);
  });

  it("computes quality metrics with body text", () => {
    const bodyText = "купить диван недорого ".repeat(80);
    const result = auditPage(
      "https://example.com/",
      {
        title: "диван купить",
        description:
          "Купить диван недорого, угловой диван и диван-кровать в наличии. Доставка по городу и выгодные цены на мебель для дома каждый день.",
        keywords: "",
        h1: "Купить диван",
        bodyText,
      },
      phrases,
    );

    expect(result.quality.title.hasKeyQuery).toBe(true);
    expect(result.quality.content.wordCount).toBeGreaterThan(0);
    expect(result.quality.score).toBeLessThanOrEqual(100);
  });
});
