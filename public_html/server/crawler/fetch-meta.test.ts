import { describe, expect, it } from "vitest";
import { fetchPagesMeta } from "./fetch-meta";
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

describe("fetchPagesMeta", () => {
  it("fetches and extracts meta for each URL", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/": {
        body: `<html><head>
          <title>Home</title>
          <meta name="description" content="Home desc">
          <meta name="keywords" content="home">
        </head></html>`,
      },
      "https://example.com/about": {
        body: `<html><head>
          <title>About</title>
          <meta name="description" content="About desc">
        </head></html>`,
      },
    });

    const result = await fetchPagesMeta(
      ["https://example.com/", "https://example.com/about"],
      { fetcher },
    );

    expect(result.stats).toEqual({ total: 2, success: 2, failed: 0 });
    expect(result.pages).toEqual([
      {
        url: "https://example.com/",
        title: "Home",
        description: "Home desc",
        keywords: "home",
        h1: "",
        bodyText: "",
        status: 200,
        error: null,
      },
      {
        url: "https://example.com/about",
        title: "About",
        description: "About desc",
        keywords: "",
        h1: "",
        bodyText: "",
        status: 200,
        error: null,
      },
    ]);
  });

  it("records fetch errors without stopping the batch", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/ok": {
        body: "<html><head><title>OK</title></head></html>",
      },
    });

    const result = await fetchPagesMeta(
      ["https://example.com/ok", "https://example.com/missing"],
      { fetcher },
    );

    expect(result.stats).toEqual({ total: 2, success: 1, failed: 1 });
    expect(result.pages[0]).toMatchObject({
      url: "https://example.com/ok",
      title: "OK",
      error: null,
    });
    expect(result.pages[1]).toMatchObject({
      url: "https://example.com/missing",
      title: "",
      description: "",
      keywords: "",
      status: 404,
      error: "HTTP 404",
    });
  });

  it("skips non-HTML responses", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/data.json": {
        contentType: "application/json",
        body: '{"title":"ignored"}',
      },
    });

    const result = await fetchPagesMeta(["https://example.com/data.json"], {
      fetcher,
    });

    expect(result.stats).toEqual({ total: 1, success: 0, failed: 1 });
    expect(result.pages[0]).toMatchObject({
      error: "Not an HTML page",
      title: "",
    });
  });

  it("fetches pages concurrently while preserving order", async () => {
    let active = 0;
    let maxActive = 0;

    const fetcher: Fetcher = async (url) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 20));
      active -= 1;

      return {
        ok: true,
        status: 200,
        contentType: "text/html; charset=utf-8",
        text: async () => `<html><head><title>${url}</title></head></html>`,
      };
    };

    const urls = [
      "https://example.com/1",
      "https://example.com/2",
      "https://example.com/3",
      "https://example.com/4",
    ];

    const result = await fetchPagesMeta(urls, { fetcher, concurrency: 2 });

    expect(result.pages.map((page) => page.url)).toEqual(urls);
    expect(maxActive).toBeGreaterThan(1);
  });
});
