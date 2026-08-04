import { describe, expect, it } from "vitest";
import type { ProjectParamsResult } from "../api/types.js";
import {
  buildTop20CsvFilename,
  buildTop20CsvFromProjectParams,
  formatTop20CsvReportDate,
} from "./top20-csv-export.js";

function sampleProject(): ProjectParamsResult {
  return {
    ProjectID: 1,
    Name: "Test project",
    DirectoryID: 0,
    SortNumber: 0,
    DateCreate: "",
    DateLastCheck: "03.08.2026",
    FrequencyMode: 0,
    FrequencyDays: "",
    FrequencyHour: 9,
    PhrasesAll: 4,
    RequestsAll: 4,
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
        Name: "Группа \"Арлекин\" / Хабаровск",
        SortNumber: 0,
        DateCreate: "",
        Domains: [],
        Searchers: ["Yandex.ru - MSK", "Google.ru - MSK"],
        Statistics: "",
        PhrasesAll: 4,
        RequestsAll: 4,
        RequestsVisibile: 0,
        Phrases: [
          {
            PhraseID: 1,
            Name: "шашлык доставка ярославль",
            SortNumber: 0,
            DateCreate: "",
            Wordstat: 100,
            PositionsLast: { BySearchers: [27, 5] },
            PositionsPrev: { BySearchers: [-1, -1] },
          },
          {
            PhraseID: 2,
            Name: "пицца доставка",
            SortNumber: 1,
            DateCreate: "",
            Wordstat: 50,
            PositionsLast: { BySearchers: [3, 0] },
            PositionsPrev: { BySearchers: [-1, -1] },
          },
          {
            PhraseID: 3,
            Name: "суши заказ",
            SortNumber: 2,
            DateCreate: "",
            Wordstat: 30,
            PositionsLast: { BySearchers: [21, 12] },
            PositionsPrev: { BySearchers: [-1, -1] },
          },
          {
            PhraseID: 4,
            Name: "роллы",
            SortNumber: 3,
            DateCreate: "",
            Wordstat: 20,
            PositionsLast: { BySearchers: [15, 18] },
            PositionsPrev: { BySearchers: [-1, -1] },
          },
        ],
      },
    ],
  };
}

describe("formatTop20CsvReportDate", () => {
  it("formats DD.MM.YYYY as day + english month abbrev", () => {
    expect(formatTop20CsvReportDate("03.08.2026")).toBe("03 aug");
    expect(formatTop20CsvReportDate("01.01.2026")).toBe("01 jan");
  });
});

describe("buildTop20CsvFromProjectParams", () => {
  it("exports Yandex TOP20 phrases sorted by position", () => {
    const csv = buildTop20CsvFromProjectParams(sampleProject(), "yandex");
    const lines = csv.split("\n");
    expect(lines[0]).toBe('"Группа ""Арлекин"" / Хабаровск";03 aug');
    expect(lines[1]).toBe("пицца доставка;3");
    expect(lines[2]).toBe("роллы;15");
    expect(csv).not.toContain("шашлык");
    expect(csv).not.toContain("суши");
  });

  it("uses fixed A1 header regardless of group name from API", () => {
    const data = sampleProject();
    data.Groups![0]!.Name = "Основная";
    const csv = buildTop20CsvFromProjectParams(data, "yandex");
    expect(csv.split("\n")[0]).toBe('"Группа ""Арлекин"" / Хабаровск";03 aug');
  });

  it("exports Google TOP20 phrases sorted by position", () => {
    const csv = buildTop20CsvFromProjectParams(sampleProject(), "google");
    const lines = csv.split("\n");
    expect(lines[0]).toBe('"Группа ""Арлекин"" / Хабаровск";03 aug');
    expect(lines[1]).toBe("шашлык доставка ярославль;5");
    expect(lines[2]).toBe("суши заказ;12");
    expect(lines[3]).toBe("роллы;18");
    expect(csv).not.toContain("пицца");
  });
});

describe("buildTop20CsvFilename", () => {
  it("builds a safe download filename", () => {
    expect(
      buildTop20CsvFilename("Группа / Test", "yandex", "03.08.2026"),
    ).toMatch(/^yandex-.*-03-08-2026\.csv$/);
  });
});
