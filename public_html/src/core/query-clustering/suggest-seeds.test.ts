import { describe, expect, it } from "vitest";
import type { ImportedPhrase } from "../../../shared/query-clustering/types";
import { suggestSeeds } from "./suggest-seeds";

const PHRASES: ImportedPhrase[] = [
  { phrase: "купить диван", frequency: 100, source: "a.csv" },
  { phrase: "угловой диван", frequency: 80, source: "a.csv" },
  { phrase: "диван недорого", frequency: 50, source: "a.csv" },
];

describe("suggestSeeds", () => {
  it("returns top phrases by frequency", () => {
    expect(suggestSeeds(PHRASES, 2)).toEqual(["купить диван", "угловой диван"]);
  });

  it("returns empty list for non-positive limit", () => {
    expect(suggestSeeds(PHRASES, 0)).toEqual([]);
  });
});
