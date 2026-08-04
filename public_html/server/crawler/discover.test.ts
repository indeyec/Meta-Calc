import { describe, expect, it } from "vitest";
import { discoverUrls } from "./discover";
import type { Fetcher } from "./types";

function createMockFetcher(
  responses: Record<string, { status?: number; contentType?: string; body: string }>,
): Fetcher {
  return async (url: string) => {
    const entry = responses[url];
    if (!entry) {
      return {
        ok: false,
        status: 404,
        contentType: "text/plain",
        text: async () => "",
      };
    }

    const status = entry.status ?? 200;
    return {
      ok: status >= 200 && status < 300,
      status,
      contentType: entry.contentType ?? "text/html; charset=utf-8",
      text: async () => entry.body,
    };
  };
}

describe("discoverUrls", () => {
  it("collects URLs from sitemap and BFS on same origin", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/robots.txt": {
        contentType: "text/plain",
        body: "Sitemap: https://example.com/sitemap.xml\n",
      },
      "https://example.com/sitemap.xml": {
        contentType: "application/xml",
        body: `<?xml version="1.0" encoding="UTF-8"?>
<urlset>
  <url><loc>https://example.com/about</loc></url>
  <url><loc>https://example.com/contact</loc></url>
</urlset>`,
      },
      "https://example.com/": {
        body: `<html><body>
          <a href="/about">About</a>
          <a href="/blog/post-1">Post</a>
          <a href="https://other.com/external">External</a>
        </body></html>`,
      },
      "https://example.com/blog/post-1": {
        body: "<html><body><a href='/contact'>Contact</a></body></html>",
      },
      "https://example.com/about": {
        body: "<html><body>About</body></html>",
      },
      "https://example.com/contact": {
        body: "<html><body>Contact</body></html>",
      },
    });

    const result = await discoverUrls("https://example.com", {
      fetcher,
      maxPages: 10,
    });

    expect(result.startUrl).toBe("https://example.com/");
    expect(result.origin).toBe("https://example.com");
    expect(result.urls).toContain("https://example.com/about");
    expect(result.urls).toContain("https://example.com/contact");
    expect(result.urls).toContain("https://example.com/blog/post-1");
    expect(result.urls.some((url) => url.includes("other.com"))).toBe(false);
    expect(result.stats.fromSitemap).toBe(2);
    expect(result.stats.total).toBeGreaterThanOrEqual(3);
  });

  it("follows nested sitemap index", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/robots.txt": { body: "", status: 404 },
      "https://example.com/sitemap.xml": {
        contentType: "application/xml",
        body: `<sitemapindex>
          <sitemap><loc>https://example.com/sitemap-pages.xml</loc></sitemap>
        </sitemapindex>`,
      },
      "https://example.com/sitemap-pages.xml": {
        contentType: "application/xml",
        body: `<urlset>
          <url><loc>https://example.com/page-a</loc></url>
        </urlset>`,
      },
      "https://example.com": {
        body: "<html><body>Home</body></html>",
      },
      "https://example.com/page-a": {
        body: "<html><body>Page A</body></html>",
      },
    });

    const result = await discoverUrls("https://example.com/", { fetcher, maxPages: 5 });

    expect(result.urls).toContain("https://example.com/page-a");
    expect(result.stats.fromSitemap).toBe(1);
  });

  it("respects maxPages limit", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/robots.txt": { body: "", status: 404 },
      "https://example.com/sitemap.xml": {
        contentType: "application/xml",
        body: `<urlset>
          <url><loc>https://example.com/a</loc></url>
          <url><loc>https://example.com/b</loc></url>
          <url><loc>https://example.com/c</loc></url>
        </urlset>`,
      },
      "https://example.com/": { body: "<html><body>Home</body></html>" },
      "https://example.com/a": { body: "<html><body>A</body></html>" },
      "https://example.com/b": { body: "<html><body>B</body></html>" },
      "https://example.com/c": { body: "<html><body>C</body></html>" },
    });

    const result = await discoverUrls("https://example.com", {
      fetcher,
      maxPages: 2,
    });

    expect(result.urls).toHaveLength(2);
    expect(result.stats.total).toBe(2);
  });

  it("throws on invalid start URL", async () => {
    await expect(discoverUrls("not-a-url")).rejects.toThrow(/Invalid start URL/);
  });
});
