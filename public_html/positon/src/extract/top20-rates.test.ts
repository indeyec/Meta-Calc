import { describe, expect, it } from "vitest";
import { computeTop20Rates, formatTop20Rates } from "./top20-rates.js";
import type { ProjectParamsResult } from "../api/types.js";

function projectData(
  phrases: Array<{ name: string; positions: number[] }>,
  searchers: string[],
): ProjectParamsResult {
  return {
    ProjectID: 1,
    Name: "Test",
    DirectoryID: 0,
    SortNumber: 0,
    DateCreate: "",
    DateLastCheck: "01.08.2026",
    FrequencyMode: 0,
    FrequencyDays: "",
    FrequencyHour: 9,
    PhrasesAll: phrases.length,
    RequestsAll: 1,
    RequestsUp: 0,
    RequestsDown: 0,
    RequestsVisibile: 0,
    RequestsTop3: 0,
    RequestsTop10: 0,
    CheckNow: 0,
    CheckTimer: "",
    Groups: [
      {
        GroupID: 1,
        Name: "Main",
        SortNumber: 0,
        DateCreate: "",
        Domains: [],
        Searchers: searchers,
        Statistics: "",
        PhrasesAll: phrases.length,
        RequestsAll: 1,
        RequestsVisibile: 0,
        Phrases: phrases.map((p, i) => ({
          PhraseID: i + 1,
          Name: p.name,
          SortNumber: i,
          DateCreate: "",
          Wordstat: 0,
          PositionsLast: { BySearchers: p.positions },
        })),
      },
    ],
  };
}

describe("computeTop20Rates", () => {
  it("computes separate Yandex and Google TOP20 entry rates", () => {
    const data = projectData(
      [
        { name: "a", positions: [5, 25] },
        { name: "b", positions: [0, 10] },
        { name: "c", positions: [30, 30] },
        { name: "d", positions: [15, 18] },
      ],
      ["Yandex.ru - MSK", "Google.ru - MSK"],
    );

    expect(computeTop20Rates(data)).toEqual({
      yandex: 50,
      google: 50,
      totalPhrases: 4,
    });
    expect(formatTop20Rates(computeTop20Rates(data))).toBe("Я:50%/G:50%");
  });

  it("returns null for missing engine", () => {
    const data = projectData(
      [{ name: "a", positions: [5] }],
      ["Yandex.ru - MSK"],
    );
    expect(computeTop20Rates(data).google).toBeNull();
    expect(formatTop20Rates(computeTop20Rates(data))).toBe("Я:100%/G:—");
  });
});
