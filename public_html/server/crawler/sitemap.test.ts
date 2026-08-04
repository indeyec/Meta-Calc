import { describe, expect, it } from "vitest";
import { parseSitemapXml, sitemapHasRecentLastmod } from "./sitemap";

describe("parseSitemapXml", () => {
  it("parses lastmod values", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://example.com/</loc>
    <lastmod>2026-07-01</lastmod>
  </url>
</urlset>`;

    const parsed = parseSitemapXml(xml);
    expect(parsed.pageUrls).toEqual(["https://example.com/"]);
    expect(parsed.lastmods).toEqual(["2026-07-01"]);
    expect(sitemapHasRecentLastmod(parsed.lastmods)).toBe(true);
  });
});
