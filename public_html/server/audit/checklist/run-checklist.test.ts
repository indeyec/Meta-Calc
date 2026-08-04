import { describe, expect, it } from "vitest";
import { buildChecklistResult } from "./run-checklist";
import type { SiteSnapshot } from "./types";

const minimalSnapshot: SiteSnapshot = {
  siteUrl: "https://example.com/",
  origin: "https://example.com",
  homepage: null,
  pages: [],
  discoveredUrls: [],
  robotsTxt: { exists: false, content: "", error: null },
  sitemap: {
    exists: false,
    urls: [],
    nestedSitemaps: [],
    lastmods: [],
    hasRecentLastmod: false,
    error: null,
  },
  headers: {},
  httpRedirect: {
    httpUrl: "http://example.com/",
    httpsUrl: "https://example.com/",
    redirectsToHttps: false,
    status: null,
  },
  wwwRedirect: { hasWww: false, hasNonWww: false, consistent: true },
  brokenLinks: [],
  linkStatuses: [],
};

describe("buildChecklistResult", () => {
  it("returns all sections with summary totals", () => {
    const result = buildChecklistResult(minimalSnapshot);

    expect(result.sections).toHaveLength(21);
    expect(result.summary.total).toBe(189);
    expect(result.summary.manual).toBeGreaterThan(0);
    expect(
      result.summary.pass +
        result.summary.fail +
        result.summary.warning +
        result.summary.manual,
    ).toBe(result.summary.total);
  });

  it("marks manual items correctly", () => {
    const result = buildChecklistResult(minimalSnapshot);
    const external = result.sections.find((s) => s.id === "external-seo");
    expect(external?.items.every((item) => item.status === "manual")).toBe(true);
  });
});
