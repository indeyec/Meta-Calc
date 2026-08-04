import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AuditApiError,
  downloadAuditReport,
  downloadGapAuditReport,
  runGapAudit,
  runSiteAudit,
} from "./audit-client";

describe("audit-client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("runs discover, meta and score pipeline", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        headers: { get: () => "application/json" },
        json: async () => ({
          startUrl: "https://example.com",
          origin: "https://example.com",
          urls: ["https://example.com/"],
          stats: { fromSitemap: 1, fromBfs: 0, total: 1 },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        headers: { get: () => "application/json" },
        json: async () => ({
          pages: [
            {
              url: "https://example.com/",
              title: "Title",
              description: "Description",
              keywords: "",
              status: 200,
              error: null,
            },
          ],
          stats: { total: 1, success: 1, failed: 0 },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        headers: { get: () => "application/json" },
        json: async () => ({
          pages: [
            {
              url: "https://example.com/",
              score: 90,
              coverage: { title: 1, description: 0, keywords: 0 },
              phrases: [],
            },
          ],
          summary: { averageScore: 90, phraseCount: 1, pageCount: 1 },
        }),
      });

    vi.stubGlobal("fetch", fetchMock);

    const progress: string[] = [];
    const result = await runSiteAudit(
      "https://example.com",
      ["диван"],
      (message) => progress.push(message),
    );

    expect(result.siteUrl).toBe("https://example.com");
    expect(result.score.summary.averageScore).toBe(90);
    expect(progress).toContain("Обнаружение страниц…");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("throws when discover returns no pages", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: async () => ({
          startUrl: "https://example.com",
          origin: "https://example.com",
          urls: [],
          stats: { fromSitemap: 0, fromBfs: 0, total: 0 },
        }),
      }),
    );

    await expect(
      runSiteAudit("https://example.com", ["диван"], () => undefined),
    ).rejects.toBeInstanceOf(AuditApiError);
  });

  it("downloads PDF blob", async () => {
    const blob = new Blob(["%PDF-test"], { type: "application/pdf" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => "application/pdf" },
        blob: async () => blob,
      }),
    );

    const result = await downloadAuditReport("https://example.com", ["диван"], [
      {
        url: "https://example.com/",
        title: "Title",
        description: "Description",
      },
    ]);

    expect(result).toBe(blob);
  });

  it("runs gap audit endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => "application/json" },
      json: async () => ({
        siteUrl: "https://example.com",
        pages: [],
        summary: { pageCount: 1, pagesWithGaps: 0, phraseCount: 1 },
      }),
    });

    vi.stubGlobal("fetch", fetchMock);

    const progress: string[] = [];
    const result = await runGapAudit(
      "https://example.com",
      [{ phrase: "диван", frequency: 100 }],
      (message) => progress.push(message),
    );

    expect(result.summary.pageCount).toBe(1);
    expect(progress).toContain("Gap-аудит: анализ страниц…");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/audit/gap"),
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("downloads gap PDF blob", async () => {
    const blob = new Blob(["%PDF-gap"], { type: "application/pdf" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => "application/pdf" },
        blob: async () => blob,
      }),
    );

    const result = await downloadGapAuditReport({
      siteUrl: "https://example.com",
      pages: [],
      summary: { pageCount: 1, pagesWithGaps: 0, phraseCount: 1 },
    });

    expect(result).toBe(blob);
  });
});
