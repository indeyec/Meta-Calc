import { describe, expect, it, vi, afterEach } from "vitest";
import type { GeoAioAuditResult } from "../../shared/geo-aio-checklist/types";
import { runGeoAioAudit } from "./geo-aio-client";

describe("geo-aio-client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("normalizes missing pageUrls and markdownMirrors from API", async () => {
    const partial: Omit<GeoAioAuditResult, "pageUrls" | "markdownMirrors"> = {
      siteUrl: "https://example.com/",
      checkedAt: "2026-01-01T00:00:00.000Z",
      pagesChecked: 1,
      summary: { pass: 0, fail: 0, warning: 0, manual: 0, total: 0 },
      autoScore: { earned: 0, max: 0, grade: "critical" },
      totalScoreMax: { earned: 0, max: 0, grade: "critical" },
      sections: [],
      p0Issues: [],
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => partial,
      }),
    );

    const result = await runGeoAioAudit("https://example.com");
    expect(result.pageUrls).toEqual([]);
    expect(result.markdownMirrors).toEqual([]);
  });
});
