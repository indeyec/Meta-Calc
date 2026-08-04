import { describe, expect, it } from "vitest";
import { buildLandingReport } from "./landing-report.js";
import type { ParsedLandingTable } from "./types.js";

describe("buildLandingReport", () => {
  it("groups by landing URL and collects unmapped", () => {
    const parsed: ParsedLandingTable = {
      projectName: "P",
      groupName: "G",
      reportDate: "01.08.2026",
      searchers: ["Yandex.ru - MSK"],
      rows: [
        {
          phrase: "a",
          searcher: "Yandex.ru - MSK",
          position: 5,
          landingUrl: "https://example.com/a",
        },
        {
          phrase: "b",
          searcher: "Yandex.ru - MSK",
          position: 10,
          landingUrl: "https://example.com/a",
        },
        {
          phrase: "c",
          searcher: "Yandex.ru - MSK",
          position: 8,
          landingUrl: "-",
        },
        {
          phrase: "d",
          searcher: "Yandex.ru - MSK",
          position: 200,
          landingUrl: "https://example.com/d",
        },
      ],
    };

    const report = buildLandingReport(parsed);
    expect(report.landingPages).toHaveLength(1);
    expect(report.landingPages[0]?.url).toBe("https://example.com/a");
    expect(report.landingPages[0]?.phrases).toHaveLength(2);
    expect(report.unmapped).toHaveLength(1);
    expect(report.unmapped[0]?.phrase).toBe("c");
  });
});
