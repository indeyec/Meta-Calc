import { describe, expect, it } from "vitest";
import { buildGeoAioResult } from "./run-geo-aio-audit";
import type { GeoAioSnapshot } from "./types";

describe("buildGeoAioResult", () => {
  it("returns sections with manual items", () => {
    const snapshot: GeoAioSnapshot = {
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
      llmsTxt: {
        exists: false,
        content: "",
        hasHeading: false,
        hasDescription: false,
        hasLinks: false,
        hasSections: false,
        hasFullLink: false,
        error: null,
      },
      aiDataJson: {
        exists: false,
        valid: false,
        fields: [],
        error: null,
      },
      pagesChecked: 0,
      markdownMirrors: [],
    };

    const result = buildGeoAioResult(snapshot);
    expect(result.sections.length).toBeGreaterThan(0);
    expect(result.summary.total).toBeGreaterThan(90);
    expect(result.autoScore.max).toBeGreaterThan(0);
  });
});
