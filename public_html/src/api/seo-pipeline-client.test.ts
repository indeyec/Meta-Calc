import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AuditApiError,
  downloadContentBriefReport,
  downloadContentBriefXlsx,
  loadSeoPipelineResult,
  runSeoPipeline,
  saveSeoPipelineResult,
  SEO_PIPELINE_STORAGE_KEY,
} from "./seo-pipeline-client";

describe("seo-pipeline-client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it("runs seo pipeline endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => "application/json" },
      json: async () => ({
        siteUrl: "https://example.com",
        checkedAt: "2026-07-27T00:00:00.000Z",
        clusterMeta: {
          sheetUrl: "pipeline://query-clustering",
          siteUrl: "https://example.com",
          checkedAt: "2026-07-27T00:00:00.000Z",
          urlSuggestions: [],
          clusterAudits: [],
          summary: {
            totalClusters: 1,
            withUrl: 1,
            withoutUrl: 0,
            auditedCount: 1,
          },
        },
        clusterGaps: {
          clusters: [],
          summary: {
            totalClusters: 1,
            withUrl: 1,
            auditedCount: 1,
            withGaps: 0,
            skippedNoPage: 0,
          },
        },
        contentBriefs: {
          clusters: [],
          summary: { totalClusters: 1, withCurrentMeta: 1 },
        },
      }),
    });

    vi.stubGlobal("fetch", fetchMock);

    const progress: string[] = [];
    const result = await runSeoPipeline(
      {
        siteUrl: "https://example.com",
        clusters: [
          {
            name: "диваны",
            url: "https://example.com/divany",
            phrases: [{ phrase: "купить диван", frequency: 100 }],
          },
        ],
      },
      (message) => progress.push(message),
    );

    expect(result.siteUrl).toBe("https://example.com");
    expect(progress).toContain("Аудит meta по кластерам…");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/audit/seo-pipeline"),
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("throws AuditApiError on failed response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        headers: { get: () => "application/json" },
        json: async () => ({ error: "Нет кластеров" }),
      }),
    );

    await expect(
      runSeoPipeline(
        { siteUrl: "https://example.com", clusters: [] },
        () => undefined,
      ),
    ).rejects.toBeInstanceOf(AuditApiError);
  });

  it("saves and loads pipeline result from session storage", () => {
    const result = {
      siteUrl: "https://example.com",
      checkedAt: "2026-07-27T00:00:00.000Z",
      clusterMeta: {
        sheetUrl: "pipeline://query-clustering",
        siteUrl: "https://example.com",
        checkedAt: "2026-07-27T00:00:00.000Z",
        urlSuggestions: [],
        unmatchedClusters: [],
        unmatchedPages: [],
        clusterAudits: [],
        summary: {
          totalClusters: 0,
          withUrl: 0,
          withoutUrl: 0,
          auditedCount: 0,
        },
      },
      clusterGaps: {
        clusters: [],
        summary: {
          totalClusters: 0,
          withUrl: 0,
          auditedCount: 0,
          withGaps: 0,
          skippedNoPage: 0,
        },
      },
      contentBriefs: {
        clusters: [],
        summary: { totalClusters: 0, withCurrentMeta: 0 },
      },
    };

    saveSeoPipelineResult(result);
    expect(sessionStorage.getItem(SEO_PIPELINE_STORAGE_KEY)).not.toBeNull();
    expect(loadSeoPipelineResult()?.siteUrl).toBe("https://example.com");
  });

  it("downloads content brief PDF", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => "application/pdf" },
      blob: async () => new Blob(["%PDF-test"], { type: "application/pdf" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const blob = await downloadContentBriefReport({
      siteUrl: "https://example.com",
      checkedAt: "2026-07-27T00:00:00.000Z",
      clusterMeta: {
        sheetUrl: "pipeline://query-clustering",
        siteUrl: "https://example.com",
        checkedAt: "2026-07-27T00:00:00.000Z",
        urlSuggestions: [],
        unmatchedClusters: [],
        unmatchedPages: [],
        clusterAudits: [],
        summary: {
          totalClusters: 0,
          withUrl: 0,
          withoutUrl: 0,
          auditedCount: 0,
        },
      },
      clusterGaps: {
        clusters: [],
        summary: {
          totalClusters: 0,
          withUrl: 0,
          auditedCount: 0,
          withGaps: 0,
          skippedNoPage: 0,
        },
      },
      contentBriefs: {
        clusters: [],
        summary: { totalClusters: 0, withCurrentMeta: 0 },
      },
    });

    expect(blob.type).toBe("application/pdf");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/audit/content-brief-report"),
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("downloads content brief XLSX", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: {
        get: () =>
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
      blob: async () =>
        new Blob(["xlsx"], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const blob = await downloadContentBriefXlsx({
      siteUrl: "https://example.com",
      checkedAt: "2026-07-27T00:00:00.000Z",
      clusterMeta: {
        sheetUrl: "pipeline://query-clustering",
        siteUrl: "https://example.com",
        checkedAt: "2026-07-27T00:00:00.000Z",
        urlSuggestions: [],
        unmatchedClusters: [],
        unmatchedPages: [],
        clusterAudits: [],
        summary: {
          totalClusters: 0,
          withUrl: 0,
          withoutUrl: 0,
          auditedCount: 0,
        },
      },
      clusterGaps: {
        clusters: [],
        summary: {
          totalClusters: 0,
          withUrl: 0,
          auditedCount: 0,
          withGaps: 0,
          skippedNoPage: 0,
        },
      },
      contentBriefs: {
        clusters: [],
        summary: { totalClusters: 0, withCurrentMeta: 0 },
      },
    });

    expect(blob.type).toContain("spreadsheetml");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/audit/content-brief-xlsx"),
      expect.objectContaining({ method: "POST" }),
    );
  });
});
