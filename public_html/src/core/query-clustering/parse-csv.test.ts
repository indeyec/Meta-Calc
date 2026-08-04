import { describe, expect, it } from "vitest";
import { parsePhrasesCsv } from "./parse-csv";

describe("parsePhrasesCsv", () => {
  it("parses comma-separated phrase and frequency", () => {
    const result = parsePhrasesCsv("купить диван,120\nдиван недорого,80", {
      sourceName: "file1.csv",
    });

    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { phrase: "купить диван", frequency: 120, source: "file1.csv" },
      { phrase: "диван недорого", frequency: 80, source: "file1.csv" },
    ]);
  });

  it("parses semicolon-separated values", () => {
    const result = parsePhrasesCsv("купить диван;120", {
      sourceName: "semicolon.csv",
    });

    expect(result.rows[0]).toEqual({
      phrase: "купить диван",
      frequency: 120,
      source: "semicolon.csv",
    });
  });

  it("strips UTF-8 BOM", () => {
    const result = parsePhrasesCsv("\uFEFFфраза,10", {
      sourceName: "bom.csv",
    });

    expect(result.rows[0]?.phrase).toBe("фраза");
  });

  it("parses quoted fields with delimiter inside", () => {
    const result = parsePhrasesCsv('"купить диван, угловой",50', {
      sourceName: "quoted.csv",
    });

    expect(result.rows[0]).toEqual({
      phrase: "купить диван, угловой",
      frequency: 50,
      source: "quoted.csv",
    });
  });

  it("reports invalid frequency", () => {
    const result = parsePhrasesCsv("фраза,abc", { sourceName: "bad.csv" });

    expect(result.rows).toEqual([]);
    expect(result.errors[0]).toMatch(/некорректная частотность/);
  });

  it("enforces max row limit", () => {
    const result = parsePhrasesCsv("a,1\nb,2\nc,3", {
      sourceName: "limit.csv",
      maxRows: 2,
    });

    expect(result.rows).toHaveLength(2);
    expect(result.errors[0]).toMatch(/лимит строк/);
    expect(result.filteredByMinusWords).toBe(0);
  });

  it("filters rows by minus-phrases", () => {
    const result = parsePhrasesCsv("купить диван,120\nдиван бесплатно,80", {
      sourceName: "minus.csv",
      minusWords: ["бесплатно"],
    });

    expect(result.filteredByMinusWords).toBe(1);
    expect(result.rows).toEqual([
      { phrase: "купить диван", frequency: 120, source: "minus.csv" },
    ]);
  });
});
