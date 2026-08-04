import { describe, expect, it } from "vitest";
import type { ImportedPhrase } from "../../../shared/query-clustering/types";
import { dedupePhrases } from "./dedupe";

const PHRASE: ImportedPhrase = {
  phrase: "купить диван",
  frequency: 100,
  source: "a.csv",
};

describe("dedupePhrases", () => {
  it("sums frequencies in sum mode", () => {
    const result = dedupePhrases(
      [
        PHRASE,
        { phrase: "купить диван", frequency: 40, source: "b.csv" },
      ],
      "sum",
    );

    expect(result).toEqual([
      {
        phrase: "купить диван",
        frequency: 140,
        source: "a.csv, b.csv",
      },
    ]);
  });

  it("keeps max frequency in max mode", () => {
    const result = dedupePhrases(
      [
        PHRASE,
        { phrase: "Купить диван", frequency: 40, source: "b.csv" },
      ],
      "max",
    );

    expect(result[0]?.frequency).toBe(100);
    expect(result[0]?.source).toBe("a.csv, b.csv");
  });
});
