import { describe, expect, it } from "vitest";
import { compareByLastCheckDesc, parseLastCheckDate } from "./compare-by-last-check.js";

describe("parseLastCheckDate", () => {
  it("parses DD.MM.YYYY as UTC midnight", () => {
    expect(parseLastCheckDate("03.08.2026")).toBe(Date.UTC(2026, 7, 3));
  });

  it("returns null for invalid values", () => {
    expect(parseLastCheckDate("")).toBeNull();
    expect(parseLastCheckDate("2026-08-03")).toBeNull();
  });
});

describe("compareByLastCheckDesc", () => {
  it("sorts newest check date first", () => {
    const projects = [
      { projectId: 1, dateLastCheck: "01.08.2026" },
      { projectId: 2, dateLastCheck: "15.08.2026" },
      { projectId: 3, dateLastCheck: "10.08.2026" },
    ];

    expect([...projects].sort(compareByLastCheckDesc).map((p) => p.projectId)).toEqual([
      2, 3, 1,
    ]);
  });

  it("puts projects without a valid date last", () => {
    const projects = [
      { projectId: 1, dateLastCheck: "—" },
      { projectId: 2, dateLastCheck: "05.08.2026" },
    ];

    expect([...projects].sort(compareByLastCheckDesc).map((p) => p.projectId)).toEqual([
      2, 1,
    ]);
  });
});
