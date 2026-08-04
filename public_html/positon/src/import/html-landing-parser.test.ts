import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseLandingHtml } from "./html-landing-parser.js";

const fixturePath = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../fixtures/positon-landing-report-sample.html",
);

describe("parseLandingHtml", () => {
  it("parses sample HTML export", () => {
    const html = readFileSync(fixturePath, "utf8");
    const parsed = parseLandingHtml(html);

    expect(parsed.projectName).toBe("B-uspeh.ru");
    expect(parsed.groupName).toBe("Основная");
    expect(parsed.reportDate).toBe("29.07.2026");
    expect(parsed.searchers).toEqual([
      "Yandex.ru - Москва",
      "Google.ru - Москва",
    ]);
    expect(parsed.rows.length).toBeGreaterThan(0);

    const first = parsed.rows[0];
    expect(first.phrase).toBe("1с отчетность");
    expect(first.searcher).toBe("Yandex.ru - Москва");
    expect(first.position).toBe(0);
    expect(first.landingUrl).toBe("-");
    expect(first.wordstat).toBe(7583);
  });
});
