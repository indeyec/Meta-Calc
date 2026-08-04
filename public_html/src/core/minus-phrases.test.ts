import { describe, expect, it } from "vitest";
import type { ImportedPhrase } from "../../shared/query-clustering/types";
import {
  filterMinusWords,
  filterStringPhrases,
  getEffectiveMinusPhrases,
  parseMinusPhrasesFileContent,
} from "./minus-phrases";

const PHRASES: ImportedPhrase[] = [
  { phrase: "купить диван", frequency: 100, source: "a.csv" },
  { phrase: "диван бесплатно", frequency: 50, source: "a.csv" },
  { phrase: "угловой диван", frequency: 30, source: "a.csv" },
];

describe("parseMinusPhrasesFileContent", () => {
  it("parses one phrase per line and skips comments", () => {
    expect(
      parseMinusPhrasesFileContent(`
# комментарий
бесплатно

скачать
`),
    ).toEqual(["бесплатно", "скачать"]);
  });
});

describe("filterMinusWords", () => {
  it("removes phrases containing minus-words", () => {
    const { kept, filteredCount } = filterMinusWords(PHRASES, ["бесплатно"]);

    expect(filteredCount).toBe(1);
    expect(kept.map((item) => item.phrase)).toEqual([
      "купить диван",
      "угловой диван",
    ]);
  });

  it("matches minus-words case-insensitively", () => {
    const { kept } = filterMinusWords(PHRASES, ["БЕСПЛАТНО"]);

    expect(kept).toHaveLength(2);
  });
});

describe("filterStringPhrases", () => {
  it("filters plain-text phrases", () => {
    const { kept, filteredCount } = filterStringPhrases(
      ["купить диван", "скачать диван"],
      ["скачать"],
    );

    expect(filteredCount).toBe(1);
    expect(kept).toEqual(["купить диван"]);
  });
});

describe("getEffectiveMinusPhrases", () => {
  it("deduplicates additional phrases", () => {
    const result = getEffectiveMinusPhrases(["скачать", "скачать", "  "]);

    expect(result.filter((phrase) => phrase === "скачать")).toHaveLength(1);
    expect(result).toContain("скачать");
  });
});
