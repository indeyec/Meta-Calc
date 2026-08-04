import { describe, expect, it } from "vitest";
import {
  inferSiteUrlFromClusters,
  parseClustersFromCsv,
  parseCsvRows,
  splitRowsIntoBlocks,
} from "./parse-clusters";
import { buildSheetCsvExportUrl, parseSheetUrl } from "./parse-sheet-url";

describe("parseSheetUrl", () => {
  it("extracts spreadsheet id and gid", () => {
    expect(
      parseSheetUrl(
        "https://docs.google.com/spreadsheets/d/abc123/edit?gid=42#gid=42",
      ),
    ).toEqual({
      spreadsheetId: "abc123",
      gid: "42",
    });
  });

  it("defaults gid to 0", () => {
    expect(
      parseSheetUrl("https://docs.google.com/spreadsheets/d/abc123/edit"),
    ).toEqual({
      spreadsheetId: "abc123",
      gid: "0",
    });
  });

  it("extracts gid from hash fragment", () => {
    expect(
      parseSheetUrl(
        "https://docs.google.com/spreadsheets/d/abc123/edit#gid=1440123577",
      ),
    ).toEqual({
      spreadsheetId: "abc123",
      gid: "1440123577",
    });
  });

  it("supports /u/0/ account path", () => {
    expect(
      parseSheetUrl(
        "https://docs.google.com/spreadsheets/u/0/d/abc123/edit#gid=99",
      ),
    ).toEqual({
      spreadsheetId: "abc123",
      gid: "99",
    });
  });

  it("returns null for invalid urls", () => {
    expect(parseSheetUrl("https://example.com")).toBeNull();
    expect(parseSheetUrl("")).toBeNull();
  });
});

describe("buildSheetCsvExportUrl", () => {
  it("builds export url", () => {
    expect(
      buildSheetCsvExportUrl({ spreadsheetId: "abc123", gid: "7" }),
    ).toBe(
      "https://docs.google.com/spreadsheets/d/abc123/export?format=csv&usp=sharing&gid=7",
    );
  });
});

describe("parseCsvRows", () => {
  it("parses quoted csv cells", () => {
    expect(parseCsvRows('"купить диван",694 225,https://example.com/page')).toEqual([
      ["купить диван", "694 225", "https://example.com/page"],
    ]);
  });
});

describe("splitRowsIntoBlocks", () => {
  it("splits blocks by one empty row", () => {
    const rows = parseCsvRows(
      [
        "диваны,100000,https://example.com/divany",
        "купить диван,694225,",
        "",
        "кровати,50000,",
        "купить кровать,12000,",
      ].join("\n"),
    );

    expect(splitRowsIntoBlocks(rows)).toHaveLength(2);
  });

  it("splits blocks by two empty rows", () => {
    const rows = parseCsvRows(
      [
        "диваны,100000,https://example.com/divany",
        "купить диван,694225,",
        "",
        "",
        "кровати,50000,",
        "купить кровать,12000,",
      ].join("\n"),
    );

    expect(splitRowsIntoBlocks(rows)).toHaveLength(2);
  });

  it("splits blocks by three empty rows", () => {
    const rows = parseCsvRows(
      [
        "диваны,100000,https://example.com/divany",
        "купить диван,694225,",
        "",
        "",
        "",
        "кровати,50000,",
        "купить кровать,12000,",
      ].join("\n"),
    );

    expect(splitRowsIntoBlocks(rows)).toHaveLength(2);
  });
});

describe("parseClustersFromCsv", () => {
  it("parses cluster header and phrase rows", () => {
    const csv = [
      "диваны,100000,https://example.com/divany",
      "купить диван,694 225,",
      "диван недорого,85 545,",
      "",
      "",
      "кровати,50000,",
      "купить кровать,12000,",
    ].join("\n");

    const clusters = parseClustersFromCsv(csv);

    expect(clusters).toHaveLength(2);
    expect(clusters[0]).toEqual({
      name: "диваны",
      url: "https://example.com/divany",
      phrases: [
        { phrase: "диваны", frequency: 100000 },
        { phrase: "купить диван", frequency: 694225 },
        { phrase: "диван недорого", frequency: 85545 },
      ],
    });
    expect(clusters[1]?.url).toBeNull();
  });

  it("returns empty array for empty csv", () => {
    expect(parseClustersFromCsv("")).toEqual([]);
  });

  it("skips preamble and splits clusters by one empty row", () => {
    const csv = [
      "Список ключевых слов (Семантическое ядро сайта),,",
      "Услуга: SEO продвижение сайта,,",
      "",
      "",
      "балконные окна,частотность,https://shop.example/",
      "балконные окна,285,",
      "балконный блок,192,",
      "",
      "пластиковые окна,частотность,",
      "окна пвх,1399,",
      "пластиковые окна,9252,",
    ].join("\n");

    const clusters = parseClustersFromCsv(csv);

    expect(clusters).toHaveLength(2);
    expect(clusters[0]).toEqual({
      name: "балконные окна",
      url: "https://shop.example/",
      phrases: [
        { phrase: "балконные окна", frequency: null },
        { phrase: "балконные окна", frequency: 285 },
        { phrase: "балконный блок", frequency: 192 },
      ],
    });
    expect(clusters[1]).toEqual({
      name: "пластиковые окна",
      url: null,
      phrases: [
        { phrase: "пластиковые окна", frequency: null },
        { phrase: "окна пвх", frequency: 1399 },
        { phrase: "пластиковые окна", frequency: 9252 },
      ],
    });
  });
});

describe("inferSiteUrlFromClusters", () => {
  it("returns origin from first cluster url", () => {
    expect(
      inferSiteUrlFromClusters([
        {
          name: "диваны",
          url: "https://shop.example/catalog/divany",
          phrases: [{ phrase: "диваны", frequency: 100 }],
        },
      ]),
    ).toBe("https://shop.example");
  });
});
