import { describe, expect, it } from "vitest";
import { createApp } from "./app";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { vi } from "vitest";

vi.mock("./crawler/discover", () => ({
  discoverUrls: vi.fn(async (url: string) => ({
    startUrl: url,
    origin: "https://example.com",
    urls: ["https://example.com/", "https://example.com/about"],
    stats: { fromSitemap: 1, fromBfs: 1, total: 2 },
  })),
  DEFAULT_MAX_PAGES: 100,
}));

vi.mock("./crawler/fetch-meta", () => ({
  fetchPagesMeta: vi.fn(async (urls: string[]) => ({
    pages: urls.map((url) => ({
      url,
      title: "Mock title",
      description: "Mock description",
      keywords: "mock",
      h1: "Mock h1",
      bodyText: "Mock body text",
      status: 200,
      error: null,
    })),
    stats: { total: urls.length, success: urls.length, failed: 0 },
  })),
}));

vi.mock("./crawler/fetch-pages-with-links", () => ({
  fetchPagesWithLinks: vi.fn(async (urls: string[]) => ({
    pages: urls.map((url, index) => ({
      url,
      title: index === 0 ? "Главная" : "Mock title",
      description: "Mock description",
      keywords: "mock",
      h1: "Mock h1",
      bodyText: "seo услуги и продвижение сайтов",
      outboundLinks:
        index === 0
          ? [{ targetUrl: "https://example.com/about", anchor: "О нас" }]
          : [],
      status: 200,
      error: null,
    })),
    stats: { total: urls.length, success: urls.length, failed: 0 },
  })),
}));

vi.mock("./audit/checklist/run-checklist", () => ({
  runChecklistAudit: vi.fn(async (siteUrl: string) => ({
    siteUrl,
    checkedAt: "2026-01-01T00:00:00.000Z",
    summary: { pass: 1, fail: 0, warning: 0, manual: 1, total: 2 },
    sections: [
      {
        id: "domain",
        title: "Домен и хостинг",
        items: [
          { id: "domain.https", label: "HTTPS включен", status: "pass" },
          {
            id: "domain.history",
            label: "Проверена история домена",
            status: "manual",
            message: "Требует ручной проверки",
          },
        ],
      },
    ],
  })),
}));

vi.mock("./sheets/fetch-sheet-csv", () => ({
  fetchSheetCsv: vi.fn(async () =>
    [
      "диваны,100000,https://example.com/catalog",
      "купить диван,694225,",
      "",
      "",
      "кровати,50000,",
      "купить кровать,12000,",
    ].join("\n"),
  ),
}));

async function withServer(
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const app = createApp();
  const server: Server = createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

describe("createApp", () => {
  it("GET /api/health returns ok JSON", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health`);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/json");
      await expect(response.json()).resolves.toEqual({ status: "ok" });
    });
  });

  it("returns 404 for unknown routes", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/unknown`);
      expect(response.status).toBe(404);
    });
  });

  it("POST /api/crawl/discover validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingUrl = await fetch(`${baseUrl}/api/crawl/discover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingUrl.status).toBe(400);

      const invalidJson = await fetch(`${baseUrl}/api/crawl/discover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{",
      });
      expect(invalidJson.status).toBe(400);
    });
  });

  it("POST /api/crawl/discover returns discovered URLs", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/crawl/discover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.com" }),
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({
        startUrl: "https://example.com",
        origin: "https://example.com",
        urls: ["https://example.com/", "https://example.com/about"],
        stats: { fromSitemap: 1, fromBfs: 1, total: 2 },
      });
    });
  });

  it("POST /api/crawl/meta validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingUrls = await fetch(`${baseUrl}/api/crawl/meta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingUrls.status).toBe(400);

      const invalidUrls = await fetch(`${baseUrl}/api/crawl/meta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: [] }),
      });
      expect(invalidUrls.status).toBe(400);
    });
  });

  it("POST /api/crawl/meta returns extracted meta", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/crawl/meta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          urls: ["https://example.com/", "https://example.com/about"],
        }),
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({
        pages: [
          {
            url: "https://example.com/",
            title: "Mock title",
            description: "Mock description",
            keywords: "mock",
            h1: "Mock h1",
            bodyText: "Mock body text",
            status: 200,
            error: null,
          },
          {
            url: "https://example.com/about",
            title: "Mock title",
            description: "Mock description",
            keywords: "mock",
            h1: "Mock h1",
            bodyText: "Mock body text",
            status: 200,
            error: null,
          },
        ],
        stats: { total: 2, success: 2, failed: 0 },
      });
    });
  });

  it("POST /api/audit/score validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);

      const invalidPages = await fetch(`${baseUrl}/api/audit/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phrases: ["диван"],
          pages: [{ url: "https://example.com/" }],
        }),
      });
      expect(invalidPages.status).toBe(400);
    });
  });

  it("POST /api/audit/score returns 90/10 scoring", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phrases: ["диван", "цена"],
          pages: [
            {
              url: "https://example.com/",
              title: "Купить диваны",
              description: "Низкие цены",
              keywords: "мебель",
            },
          ],
        }),
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({
        pages: [
          {
            url: "https://example.com/",
            score: 50,
            coverage: { title: 0.5, description: 0.5, keywords: 0 },
            phrases: [
              {
                text: "диван",
                marks: { title: true, description: false, keywords: false },
                score: 0.9,
              },
              {
                text: "цена",
                marks: { title: false, description: true, keywords: false },
                score: 0.1,
              },
            ],
          },
        ],
        summary: {
          averageScore: 50,
          phraseCount: 2,
          pageCount: 1,
        },
      });
    });
  });

  it("POST /api/audit/page validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/page`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);
    });
  });

  it("POST /api/audit/page returns page audit result", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/page`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageUrl: "https://example.com/",
          phrases: [{ phrase: "диван", frequency: 100 }],
        }),
      });

      expect(response.status).toBe(200);
      const payload = (await response.json()) as {
        url: string;
        snippet: { title: string; h1: string };
        phrases: unknown[];
      };
      expect(payload.url).toBe("https://example.com/");
      expect(payload.snippet.title).toBe("Mock title");
      expect(payload.snippet.h1).toBe("Mock h1");
      expect(payload.phrases).toHaveLength(1);
    });
  });

  it("POST /api/audit/gap validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/gap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);
    });
  });

  it("POST /api/audit/gap returns gap audit result", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/gap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          phrases: [{ phrase: "купить диван", frequency: 1000 }],
        }),
      });

      expect(response.status).toBe(200);
      const payload = (await response.json()) as {
        siteUrl: string;
        pages: unknown[];
        summary: { pageCount: number; pagesWithGaps: number };
      };
      expect(payload.siteUrl).toBe("https://example.com");
      expect(payload.summary.pageCount).toBe(2);
      expect(Array.isArray(payload.pages)).toBe(true);
    });
  });

  it("POST /api/audit/gap-report validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/gap-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);
    });
  });

  it("POST /api/audit/gap-report returns PDF attachment", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/gap-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          pages: [
            {
              url: "https://example.com/catalog",
              snippet: {
                title: "Каталог",
                description: "Описание",
                keywords: "мебель",
                h1: "Каталог",
              },
              missingPhrases: [
                {
                  phrase: "купить диван",
                  frequency: 1000,
                  reasons: ["lemma"],
                },
              ],
            },
          ],
          summary: {
            pageCount: 2,
            pagesWithGaps: 1,
            phraseCount: 1,
          },
        }),
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("application/pdf");
      expect(response.headers.get("content-disposition")).toContain(
        "gap-audit-report.pdf",
      );

      const buffer = Buffer.from(await response.arrayBuffer());
      expect(buffer.subarray(0, 4).toString("utf8")).toBe("%PDF");
      expect(buffer.length).toBeGreaterThan(1000);
    });
  });

  it("POST /api/audit/report validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);

      const invalidSiteUrl = await fetch(`${baseUrl}/api/audit/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "",
          phrases: ["диван"],
          pages: [
            {
              url: "https://example.com/",
              title: "Title",
              description: "Description",
            },
          ],
        }),
      });
      expect(invalidSiteUrl.status).toBe(400);
    });
  });

  it("POST /api/audit/report returns PDF attachment", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          phrases: ["диван"],
          pages: [
            {
              url: "https://example.com/",
              title: "Купить диваны",
              description: "Описание",
              keywords: "мебель",
            },
          ],
        }),
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("application/pdf");
      expect(response.headers.get("content-disposition")).toContain(
        "audit-report.pdf",
      );

      const buffer = Buffer.from(await response.arrayBuffer());
      expect(buffer.subarray(0, 4).toString("utf8")).toBe("%PDF");
      expect(buffer.length).toBeGreaterThan(1000);
    });
  });

  it("POST /api/audit/checklist returns checklist report JSON", async () => {
    await withServer(async (baseUrl) => {
      const missingUrl = await fetch(`${baseUrl}/api/audit/checklist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingUrl.status).toBe(400);

      const response = await fetch(`${baseUrl}/api/audit/checklist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteUrl: "https://example.com" }),
      });

      expect(response.status).toBe(200);
      const payload = (await response.json()) as {
        siteUrl: string;
        summary: { total: number };
        sections: unknown[];
      };
      expect(payload.siteUrl).toBe("https://example.com");
      expect(payload.summary.total).toBe(2);
      expect(payload.sections).toHaveLength(1);
    });
  });

  it("POST /api/audit/checklist-report validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(
        `${baseUrl}/api/audit/checklist-report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      );
      expect(missingFields.status).toBe(400);
    });
  });

  it("POST /api/audit/checklist-report returns PDF attachment", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/checklist-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          checkedAt: "2026-07-24T10:00:00.000Z",
          summary: {
            pass: 1,
            fail: 0,
            warning: 0,
            manual: 1,
            total: 2,
          },
          sections: [
            {
              id: "domain",
              title: "Домен и хостинг",
              items: [
                {
                  id: "domain-https",
                  label: "HTTPS включен",
                  status: "pass",
                  message: "OK",
                },
                {
                  id: "domain-history",
                  label: "Проверена история домена",
                  status: "manual",
                },
              ],
            },
          ],
        }),
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("application/pdf");
      expect(response.headers.get("content-disposition")).toContain(
        "checklist-report.pdf",
      );

      const buffer = Buffer.from(await response.arrayBuffer());
      expect(buffer.subarray(0, 4).toString("utf8")).toBe("%PDF");
      expect(buffer.length).toBeGreaterThan(1000);
    });
  });

  it("POST /api/audit/geo-aio validates request body", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/geo-aio`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(response.status).toBe(400);
    });
  });

  it("POST /api/audit/geo-aio-report validates request body", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/geo-aio-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(response.status).toBe(400);
    });
  });

  it("POST /api/audit/geo-aio-report returns PDF attachment", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/geo-aio-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          checkedAt: "2026-08-03T10:00:00.000Z",
          pagesChecked: 3,
          summary: {
            pass: 1,
            fail: 0,
            warning: 0,
            manual: 1,
            total: 2,
          },
          autoScore: { earned: 3, max: 10, grade: "critical" },
          totalScoreMax: { earned: 3, max: 20, grade: "critical" },
          p0Issues: [],
          sections: [
            {
              id: "tech",
              title: "A. Технический фундамент",
              items: [
                {
                  id: "TECH-03",
                  label: "HTTPS",
                  priority: "P0",
                  automation: "auto",
                  status: "pass",
                  weight: 3,
                  earnedPoints: 3,
                },
              ],
            },
          ],
        }),
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/pdf");
      expect(response.headers.get("content-disposition")).toContain(
        "geo-aio-report.pdf",
      );

      const buffer = Buffer.from(await response.arrayBuffer());
      expect(buffer.subarray(0, 4).toString("utf8")).toBe("%PDF");
    });
  });

  it("POST /api/audit/cluster-meta validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/cluster-meta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);

      const invalidSheetUrl = await fetch(`${baseUrl}/api/audit/cluster-meta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetUrl: "https://example.com/not-a-sheet",
          siteUrl: "https://example.com",
        }),
      });
      expect(invalidSheetUrl.status).toBe(400);
    });
  });

  it("POST /api/audit/cluster-meta returns cluster meta audit result", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/cluster-meta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetUrl:
            "https://docs.google.com/spreadsheets/d/abc123/edit?gid=0",
          siteUrl: "https://example.com",
        }),
      });

      expect(response.status).toBe(200);
      const payload = (await response.json()) as {
        siteUrl: string;
        summary: {
          totalClusters: number;
          withUrl: number;
          withoutUrl: number;
          auditedCount: number;
        };
        clusterAudits: unknown[];
        urlSuggestions: unknown[];
      };
      expect(payload.siteUrl).toBe("https://example.com");
      expect(payload.summary.totalClusters).toBe(2);
      expect(payload.summary.withUrl).toBe(1);
      expect(payload.summary.withoutUrl).toBe(1);
      expect(payload.clusterAudits).toHaveLength(1);
      expect(Array.isArray(payload.urlSuggestions)).toBe(true);
    });
  });

  it("POST /api/audit/seo-pipeline validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/seo-pipeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);

      const invalidClusters = await fetch(`${baseUrl}/api/audit/seo-pipeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          clusters: [],
        }),
      });
      expect(invalidClusters.status).toBe(400);
    });
  });

  it("POST /api/audit/seo-pipeline returns pipeline result", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/seo-pipeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          clusters: [
            {
              name: "диваны",
              url: "https://example.com/catalog",
              phrases: [
                { phrase: "купить диван", frequency: 694225 },
                { phrase: "диваны", frequency: 100000 },
              ],
            },
          ],
        }),
      });

      expect(response.status).toBe(200);
      const payload = (await response.json()) as {
        siteUrl: string;
        checkedAt: string;
        clusterMeta: {
          sheetUrl: string;
          clusterAudits: unknown[];
        };
        clusterGaps: {
          summary: { withUrl: number };
          clusters: unknown[];
        };
        contentBriefs: {
          summary: { totalClusters: number; withCurrentMeta: number };
          clusters: unknown[];
        };
      };
      expect(payload.siteUrl).toBe("https://example.com");
      expect(payload.checkedAt).toBeTruthy();
      expect(payload.clusterMeta.sheetUrl).toBe("pipeline://query-clustering");
      expect(payload.clusterMeta.clusterAudits).toHaveLength(1);
      expect(payload.clusterGaps.summary.withUrl).toBe(1);
      expect(payload.clusterGaps.clusters).toHaveLength(1);
      expect(payload.contentBriefs.summary.totalClusters).toBe(1);
      expect(payload.contentBriefs.clusters).toHaveLength(1);
    });
  });

  it("POST /api/audit/content-brief-report validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(
        `${baseUrl}/api/audit/content-brief-report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      );
      expect(missingFields.status).toBe(400);
    });
  });

  it("POST /api/audit/content-brief-report returns PDF attachment", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/content-brief-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          checkedAt: "2026-07-27T00:00:00.000Z",
          contentBriefs: {
            clusters: [
              {
                clusterName: "диваны",
                url: "https://example.com/catalog",
                topPhrases: [{ phrase: "купить диван", frequency: 694225 }],
                recommendedH1: "Купить диван",
                titleLimits: { min: 30, max: 60 },
                descriptionLimits: { min: 70, max: 160 },
                currentMeta: {
                  title: "Купить диван",
                  description: "Описание страницы каталога диванов с доставкой",
                  h1: "Диваны",
                  titleLength: {
                    length: 12,
                    min: 30,
                    max: 60,
                    status: "too_short",
                  },
                  descriptionLength: {
                    length: 48,
                    min: 70,
                    max: 160,
                    status: "too_short",
                  },
                },
              },
            ],
            summary: { totalClusters: 1, withCurrentMeta: 1 },
          },
        }),
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/pdf");
      expect(response.headers.get("content-disposition")).toContain(
        "content-brief-report.pdf",
      );

      const buffer = Buffer.from(await response.arrayBuffer());
      expect(buffer.subarray(0, 4).toString("utf8")).toBe("%PDF");
      expect(buffer.length).toBeGreaterThan(500);
    });
  });

  it("POST /api/audit/content-brief-xlsx validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/content-brief-xlsx`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);
    });
  });

  it("POST /api/audit/content-brief-xlsx returns XLSX attachment", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/content-brief-xlsx`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          checkedAt: "2026-07-27T00:00:00.000Z",
          contentBriefs: {
            clusters: [
              {
                clusterName: "диваны",
                url: "https://example.com/catalog",
                topPhrases: [{ phrase: "купить диван", frequency: 694225 }],
                recommendedH1: "Купить диван",
                titleLimits: { min: 30, max: 60 },
                descriptionLimits: { min: 70, max: 160 },
                currentMeta: null,
              },
            ],
            summary: { totalClusters: 1, withCurrentMeta: 0 },
          },
        }),
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      expect(response.headers.get("content-disposition")).toContain(
        "content-brief.xlsx",
      );

      const buffer = Buffer.from(await response.arrayBuffer());
      expect(buffer.byteLength).toBeGreaterThan(100);
      expect(buffer.subarray(0, 2).toString("utf8")).toBe("PK");
    });
  });

  it("POST /api/audit/site-quality validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/site-quality`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);
    });
  });

  it("POST /api/audit/site-quality returns quality audit result", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/site-quality`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          phrases: [{ phrase: "купить диван", frequency: 1000 }],
        }),
      });

      expect(response.status).toBe(200);
      const payload = (await response.json()) as {
        siteUrl: string;
        pages: Array<{ quality: { score: number } }>;
        summary: { pageCount: number; averageScore: number };
      };
      expect(payload.siteUrl).toBe("https://example.com");
      expect(payload.summary.pageCount).toBe(2);
      expect(payload.summary.averageScore).toBeGreaterThan(0);
      expect(payload.pages[0].quality.score).toBeGreaterThanOrEqual(1);
    });
  });

  it("POST /api/audit/site-quality-report validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/site-quality-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);
    });
  });

  it("POST /api/audit/site-quality-report returns PDF attachment", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/site-quality-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: "https://example.com",
          pages: [
            {
              url: "https://example.com/catalog",
              snippet: {
                title: "Купить диван",
                description: "Описание страницы",
                h1: "Диваны",
              },
              keyQuery: "купить диван",
              quality: {
                score: 75,
                title: {
                  score: 100,
                  status: "good",
                  keyQuery: "купить диван",
                  hasKeyQuery: true,
                },
                description: {
                  score: 70,
                  status: "warning",
                  length: 90,
                  matchedCount: 2,
                  lengthStatus: "good",
                  countStatus: "warning",
                },
                content: {
                  score: 50,
                  status: "warning",
                  wordCount: 100,
                  matchedCount: 2,
                  densityPer500: 10,
                },
              },
            },
          ],
          summary: {
            pageCount: 1,
            averageScore: 75,
            phraseCount: 1,
            goodCount: 1,
            warningCount: 0,
            badCount: 0,
          },
        }),
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/pdf");
      expect(response.headers.get("content-disposition")).toContain(
        "site-quality-report.pdf",
      );

      const buffer = Buffer.from(await response.arrayBuffer());
      expect(buffer.byteLength).toBeGreaterThan(100);
      expect(buffer.subarray(0, 4).toString()).toBe("%PDF");
    });
  });

  it("POST /api/audit/internal-links validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(`${baseUrl}/api/audit/internal-links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missingFields.status).toBe(400);

      const invalidSheetUrl = await fetch(`${baseUrl}/api/audit/internal-links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetUrl: "not-a-sheet",
          siteUrl: "https://example.com",
        }),
      });
      expect(invalidSheetUrl.status).toBe(400);
    });
  });

  it("POST /api/audit/internal-links returns internal links audit result", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/internal-links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetUrl:
            "https://docs.google.com/spreadsheets/d/test123/edit#gid=0",
          siteUrl: "https://example.com",
        }),
      });

      expect(response.status).toBe(200);
      const payload = (await response.json()) as {
        siteUrl: string;
        pageRanks: Array<{ normalizedScore: number }>;
        recommendations: unknown[];
        summary: { pageCount: number; recommendationCount: number };
      };
      expect(payload.siteUrl).toBe("https://example.com");
      expect(payload.summary.pageCount).toBeGreaterThan(0);
      expect(payload.pageRanks.length).toBeGreaterThan(0);
      expect(payload.pageRanks[0].normalizedScore).toBeGreaterThanOrEqual(0);
    });
  });

  it("POST /api/audit/internal-links-report validates request body", async () => {
    await withServer(async (baseUrl) => {
      const missingFields = await fetch(
        `${baseUrl}/api/audit/internal-links-report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      );
      expect(missingFields.status).toBe(400);
    });
  });

  it("POST /api/audit/internal-links-report returns PDF attachment", async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/audit/internal-links-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetUrl: "https://docs.google.com/spreadsheets/d/test123/edit",
          siteUrl: "https://example.com",
          checkedAt: "2026-07-29T00:00:00.000Z",
          pageRanks: [
            {
              url: "https://example.com/",
              pageRank: 0.5,
              normalizedScore: 80,
              inlinks: 1,
              outlinks: 1,
              title: "Главная",
            },
          ],
          recommendations: [
            {
              fromUrl: "https://example.com/",
              toUrl: "https://example.com/catalog",
              suggestedAnchor: "купить диван",
              clusterName: "диваны",
              fromPageRank: 80,
              toPageRank: 20,
              alreadyLinked: false,
              reason: "Низкий PR цели",
            },
          ],
          summary: {
            pageCount: 1,
            edgeCount: 1,
            recommendationCount: 1,
            averagePageRank: 80,
            clusterTargetCount: 1,
          },
        }),
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/pdf");
      expect(response.headers.get("content-disposition")).toContain(
        "internal-links-report.pdf",
      );

      const buffer = Buffer.from(await response.arrayBuffer());
      expect(buffer.byteLength).toBeGreaterThan(100);
      expect(buffer.subarray(0, 4).toString()).toBe("%PDF");
    });
  });
});
