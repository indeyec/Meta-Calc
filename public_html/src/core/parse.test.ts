import { describe, expect, it } from "vitest";
import {
  computePhraseResult,
  extractWordsFromText,
  parsePhrasesFromText,
  parsePhrasesWithFrequency,
} from "./parse";

describe("parsePhrasesWithFrequency", () => {
  it("parses Yandex Webmaster tab-separated lines", () => {
    expect(
      parsePhrasesWithFrequency(
        "купить диван\t694 225\nкупить диван недорого\t85 545",
      ),
    ).toEqual([
      { phrase: "купить диван", frequency: 694225 },
      { phrase: "купить диван недорого", frequency: 85545 },
    ]);
  });

  it("parses lines without frequency", () => {
    expect(parsePhrasesWithFrequency("просто фраза")).toEqual([
      { phrase: "просто фраза", frequency: null },
    ]);
  });

  it("skips empty lines", () => {
    expect(parsePhrasesWithFrequency("фраза\t100\n\n  \nвторая")).toEqual([
      { phrase: "фраза", frequency: 100 },
      { phrase: "вторая", frequency: null },
    ]);
  });
});

describe("parsePhrasesFromText", () => {
  it("splits by newline, trims lines, drops empty lines", () => {
    expect(parsePhrasesFromText("  купить диван \n\nдешево\n  ")).toEqual([
      "купить диван",
      "дешево",
    ]);
  });

  it("returns empty array for whitespace-only input", () => {
    expect(parsePhrasesFromText("  \n\n  ")).toEqual([]);
  });

  it("strips Wordstat frequency from phrases", () => {
    expect(
      parsePhrasesFromText(
        "купить диван\t694 225\nкупить диван недорого\t85 545",
      ),
    ).toEqual(["купить диван", "купить диван недорого"]);
    expect(parsePhrasesFromText("купить диван 694225")).toEqual([
      "купить диван",
    ]);
  });
});

describe("extractWordsFromText", () => {
  it("extracts words from all lines in order", () => {
    expect(extractWordsFromText("купить диван\nдешево\nкупить")).toEqual([
      "купить",
      "диван",
      "дешево",
      "купить",
    ]);
  });

  it("ignores Wordstat frequency column", () => {
    expect(
      extractWordsFromText("купить диван\t694 225\nкупить диван недорого\t85 545"),
    ).toEqual(["купить", "диван", "купить", "диван", "недорого"]);
  });

  it("ignores trailing frequency number", () => {
    expect(extractWordsFromText("купить диван 694225")).toEqual([
      "купить",
      "диван",
    ]);
  });
});

describe("computePhraseResult", () => {
  it("preserves original phrase order with duplicates in left column", () => {
    const result = computePhraseResult("диван\nкупить\nдиван");
    expect(result.originalPhrases).toEqual(["диван", "купить", "диван"]);
  });

  it("counts word frequency in middle column across multi-word lines", () => {
    const result = computePhraseResult("купить диван\nдешево\nкупить диван");
    expect(result.originalPhrases).toEqual([
      "купить диван",
      "дешево",
      "купить диван",
    ]);
    expect(result.rankedPhrases).toEqual([
      { text: "купить", count: 2 },
      { text: "диван", count: 2 },
      { text: "дешево", count: 1 },
    ]);
  });

  it("ranks unique words by count descending", () => {
    const result = computePhraseResult("диван\nкупить\nдиван\nдиван");
    expect(result.rankedPhrases).toEqual([
      { text: "диван", count: 3 },
      { text: "купить", count: 1 },
    ]);
  });

  it("breaks count ties by first appearance order", () => {
    const result = computePhraseResult("alpha beta\nalpha\nbeta");
    expect(result.rankedPhrases).toEqual([
      { text: "alpha", count: 2 },
      { text: "beta", count: 2 },
    ]);
  });

  it("treats words differing only by case as distinct", () => {
    const result = computePhraseResult("Слово\nслово\nСлово");
    expect(result.originalPhrases).toEqual(["Слово", "слово", "Слово"]);
    expect(result.rankedPhrases).toEqual([
      { text: "Слово", count: 2 },
      { text: "слово", count: 1 },
    ]);
  });

  it("returns empty result for empty input", () => {
    expect(computePhraseResult("")).toEqual({
      originalPhrases: [],
      rankedPhrases: [],
    });
  });

  it("excludes Wordstat frequency from middle column word counts", () => {
    const result = computePhraseResult(
      "купить диван\t694 225\nкупить диван недорого\t85 545",
    );
    expect(result.originalPhrases).toEqual([
      "купить диван",
      "купить диван недорого",
    ]);
    expect(result.rankedPhrases).toEqual([
      { text: "купить", count: 2 },
      { text: "диван", count: 2 },
      { text: "недорого", count: 1 },
    ]);
  });
});
