import { describe, expect, it } from "vitest";
import { auditSiteQuality } from "./site-quality-audit";

describe("auditSiteQuality", () => {
  it("scores pages and sorts by quality descending", () => {
    const result = auditSiteQuality(
      "https://example.com",
      [
        {
          url: "https://example.com/low",
          title: "диваны",
          description: "короткий",
          h1: "диваны",
          bodyText: "диваны купить недорого",
        },
        {
          url: "https://example.com/high",
          title: "купить диван недорого",
          description:
            "купить диван недорого в магазине с доставкой по городу и региону",
          h1: "купить диван",
          bodyText:
            "купить диван недорого в нашем магазине с доставкой по городу",
        },
      ],
      [
        { phrase: "купить диван", frequency: 100 },
        { phrase: "диван недорого", frequency: 50 },
      ],
    );

    expect(result.pages.length).toBe(2);
    expect(result.pages[0].url).toContain("high");
    expect(result.pages[0].quality.score).toBeGreaterThan(
      result.pages[1].quality.score,
    );
    expect(result.summary.pageCount).toBe(2);
    expect(result.summary.phraseCount).toBe(2);
    expect(result.summary.averageScore).toBeGreaterThan(0);
    expect(result.pages[0].keyQuery).toBe("купить диван");
  });

  it("returns empty summary for no pages", () => {
    const result = auditSiteQuality("https://example.com", [], [
      { phrase: "тест", frequency: 1 },
    ]);

    expect(result.pages).toEqual([]);
    expect(result.summary).toEqual({
      pageCount: 0,
      averageScore: 0,
      phraseCount: 1,
      goodCount: 0,
      warningCount: 0,
      badCount: 0,
    });
  });
});
