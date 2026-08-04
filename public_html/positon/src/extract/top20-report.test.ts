import { describe, expect, it } from "vitest";
import {
  computePositionStatus,
  isInTop20,
} from "./position-status.js";
import {
  filterYandexGoogleSearchers,
  isYandexOrGoogleSearcher,
} from "./searcher-filter.js";
import { buildTop20ReportFromProjectParams } from "./top20-report.js";
import type { ProjectParamsResult } from "../api/types.js";

describe("searcher-filter", () => {
  it("filters Yandex and Google searchers", () => {
    const searchers = ["Mail.ru - Москва", "Yandex.ru - Москва", "Google.ru - SPB"];
    expect(filterYandexGoogleSearchers(searchers)).toEqual([
      { index: 1, name: "Yandex.ru - Москва" },
      { index: 2, name: "Google.ru - SPB" },
    ]);
    expect(isYandexOrGoogleSearcher("Yandex.ru - Москва")).toBe(true);
    expect(isYandexOrGoogleSearcher("Bing - US")).toBe(false);
  });
});

describe("position-status", () => {
  it("computes improved and declined deltas", () => {
    expect(computePositionStatus(5, 10)).toMatchObject({
      status: "improved",
      delta: 5,
    });
    expect(computePositionStatus(12, 8)).toMatchObject({
      status: "declined",
      delta: -4,
    });
    expect(computePositionStatus(15, -1)).toMatchObject({
      status: "entered",
    });
    expect(isInTop20(20)).toBe(true);
    expect(isInTop20(21)).toBe(false);
  });
});

describe("buildTop20ReportFromProjectParams", () => {
  it("includes phrases with any Yandex/Google position in TOP20", () => {
    const data: ProjectParamsResult = {
      ProjectID: 1,
      Name: "Test",
      DirectoryID: 0,
      SortNumber: 0,
      DateCreate: "",
      DateLastCheck: "01.08.2026",
      FrequencyMode: 0,
      FrequencyDays: "",
      FrequencyHour: 9,
      PhrasesAll: 1,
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
          Searchers: ["Mail.ru - MSK", "Yandex.ru - MSK"],
          Statistics: "",
          PhrasesAll: 1,
          RequestsAll: 1,
          RequestsVisibile: 0,
          Phrases: [
            {
              PhraseID: 10,
              Name: "seo",
              SortNumber: 0,
              DateCreate: "",
              Wordstat: 100,
              PositionsLast: { BySearchers: [-1, 15] },
              PositionsPrev: { BySearchers: [-1, 18] },
            },
          ],
        },
      ],
    };

    const report = buildTop20ReportFromProjectParams(data);
    expect(report.source).toBe("api");
    expect(report.phrases).toHaveLength(1);
    expect(report.phrases[0]?.positions[0]).toMatchObject({
      searcher: "Yandex.ru - MSK",
      position: 15,
      status: "improved",
    });
  });
});
