import { describe, expect, it } from "vitest";
import {
  buildCooccurrenceIndex,
  getLsiTerms,
  phraseMatchesViaLsi,
} from "./lsi";
import { stemRussian } from "./stem/russian";

const SAMPLE_PHRASES = [
  "купить диван",
  "диван недорого",
  "мебель для гостиной",
  "угловой диван купить",
];

describe("buildCooccurrenceIndex", () => {
  it("builds stem co-occurrence from phrase list", () => {
    const index = buildCooccurrenceIndex(SAMPLE_PHRASES);
    const divanStem = stemRussian("диван");

    expect(index.size).toBeGreaterThan(0);
    expect(index.get(divanStem)).toBeDefined();
  });
});

describe("getLsiTerms", () => {
  it("returns co-occurring terms not present in the phrase", () => {
    const index = buildCooccurrenceIndex(SAMPLE_PHRASES);
    const terms = getLsiTerms("купить диван", index, SAMPLE_PHRASES);

    expect(terms.length).toBeGreaterThan(0);
    expect(terms.some((term) => term.includes("недорого") || term.includes("углов"))).toBe(
      true,
    );
  });

  it("returns empty for phrase with no corpus context", () => {
    const index = buildCooccurrenceIndex(["одиночная фраза"]);
    expect(getLsiTerms("одиночная фраза", index, ["одиночная фраза"])).toEqual([]);
  });
});

describe("phraseMatchesViaLsi", () => {
  it("matches when LSI term appears in text", () => {
    const result = phraseMatchesViaLsi(
      "Угловые диваны недорого в наличии",
      "купить диван",
      SAMPLE_PHRASES,
    );

    expect(result).toBe(true);
  });

  it("does not match unrelated text", () => {
    expect(
      phraseMatchesViaLsi("Доставка по России", "купить диван", SAMPLE_PHRASES),
    ).toBe(false);
  });
});
