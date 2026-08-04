import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import type { ClusterMetaAuditResult } from "../../shared/cluster-meta/types";
import {
  CLUSTER_META_REPORT_SELECTORS,
  initClusterMetaReportPage,
} from "./cluster-meta-report-page";

const mockRunClusterMetaAudit = vi.fn();
const mockLoadClusterMetaReport = vi.fn();
const mockSaveClusterMetaReport = vi.fn();

vi.mock("../api/cluster-meta-client", () => ({
  AuditApiError: class AuditApiError extends Error {},
  runClusterMetaAudit: (...args: unknown[]) => mockRunClusterMetaAudit(...args),
  loadClusterMetaReport: (...args: unknown[]) =>
    mockLoadClusterMetaReport(...args),
  saveClusterMetaReport: (...args: unknown[]) =>
    mockSaveClusterMetaReport(...args),
}));

const freshResult: ClusterMetaAuditResult = {
  sheetUrl: "https://docs.google.com/spreadsheets/d/fresh/edit",
  siteUrl: "https://fresh.example.com/",
  checkedAt: "2026-07-24T00:00:00.000Z",
  urlSuggestions: [
    {
      clusterName: "Диваны",
      suggestedUrl: "https://fresh.example.com/divany",
      score: 0.9,
      matchedPhrasesCount: 3,
    },
  ],
  clusterAudits: [
    {
      clusterName: "Кровати",
      url: "https://fresh.example.com/krovati",
      topPhrases: [{ phrase: "кровати", frequency: 100 }],
      audit: {
        url: "https://fresh.example.com/krovati",
        snippet: {
          title: "Кровати",
          description: "desc",
          keywords: "kw",
          h1: "H1",
        },
        h1Checks: {
          isEmpty: false,
          missingKeyQuery: false,
          tooLong: false,
          keyQuery: "кровати",
        },
        phrases: [],
        unusedHighFrequency: [],
        quality: {
          score: 85,
          title: {
            score: 100,
            status: "good",
            keyQuery: "кровати",
            hasKeyQuery: true,
          },
          description: {
            score: 80,
            status: "good",
            length: 140,
            matchedCount: 2,
            lengthStatus: "good",
            countStatus: "good",
          },
          content: {
            score: 70,
            status: "good",
            wordCount: 500,
            matchedCount: 1,
            densityPer500: 2,
          },
        },
      },
    },
  ],
  unmatchedClusters: [{ clusterName: "Шкафы" }],
  unmatchedPages: [
    {
      url: "https://fresh.example.com/about",
      title: "О компании",
    },
  ],
  summary: {
    totalClusters: 2,
    withUrl: 1,
    withoutUrl: 1,
    auditedCount: 1,
  },
};

const cachedResult: ClusterMetaAuditResult = {
  sheetUrl: "https://docs.google.com/spreadsheets/d/cached/edit",
  siteUrl: "https://cached.example.com/",
  checkedAt: "2026-01-01T00:00:00.000Z",
  urlSuggestions: [],
  clusterAudits: [],
  unmatchedClusters: [],
  unmatchedPages: [],
  summary: {
    totalClusters: 1,
    withUrl: 1,
    withoutUrl: 0,
    auditedCount: 0,
  },
};

describe("cluster-meta report page", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window({
      url: "https://localhost/cluster-meta-report?sheet=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2Ffresh%2Fedit&site=https%3A%2F%2Fexample.com",
    });
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    container = window.document.createElement("div");
    window.document.body.appendChild(container);

    mockRunClusterMetaAudit.mockResolvedValue(freshResult);
    mockLoadClusterMetaReport.mockReturnValue(cachedResult);
    mockSaveClusterMetaReport.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.close();
    mockRunClusterMetaAudit.mockReset();
    mockLoadClusterMetaReport.mockReset();
  });

  it("shows site url in subtitle and progress steps while loading", () => {
    mockRunClusterMetaAudit.mockImplementation(
      () => new Promise(() => undefined),
    );

    initClusterMetaReportPage(container);

    expect(
      container.querySelector(CLUSTER_META_REPORT_SELECTORS.subtitle)?.textContent,
    ).toContain("https://example.com");

    const progress = container.querySelector(CLUSTER_META_REPORT_SELECTORS.progress);
    expect(progress?.hasAttribute("hidden")).toBe(false);
    expect(progress?.getAttribute("aria-live")).toBe("polite");
    expect(container.querySelectorAll(".cluster-meta-report__step")).toHaveLength(4);
    expect(
      container.querySelector(".cluster-meta-report__step--active")?.textContent,
    ).toContain("Загрузка таблицы");
    expect(
      container.querySelector(CLUSTER_META_REPORT_SELECTORS.empty)?.hasAttribute("hidden"),
    ).toBe(true);
  });

  it("shows live progress counts from audit handler", async () => {
    mockRunClusterMetaAudit.mockImplementation(
      async (_sheet: string, _site: string, onProgress: (progress: unknown) => void) => {
        onProgress({
          message: "Загрузка страниц сайта…",
          pagesAnalyzed: 20,
          pagesTotal: 30,
          clustersMatched: 10,
          clustersTotal: 15,
        });
        return freshResult;
      },
    );

    initClusterMetaReportPage(container);

    await vi.waitFor(() => {
      const status = container.querySelector(
        CLUSTER_META_REPORT_SELECTORS.progressStatus,
      );
      expect(status?.textContent).toContain("в анализе 20 из 30 страниц");
      expect(status?.textContent).toContain("кластеры соотнесены 10 из 15");
    });
  });

  it("runs fresh audit when sheet query is present even if cache exists", async () => {
    initClusterMetaReportPage(container);

    await vi.waitFor(() => {
      expect(mockRunClusterMetaAudit).toHaveBeenCalledWith(
        "https://docs.google.com/spreadsheets/d/fresh/edit",
        "https://example.com",
        expect.any(Function),
      );
    });

    await vi.waitFor(() => {
      expect(mockSaveClusterMetaReport).toHaveBeenCalledWith(freshResult);
      const summary = container.querySelector(CLUSTER_META_REPORT_SELECTORS.summary);
      expect(summary?.hasAttribute("hidden")).toBe(false);
      expect(summary?.textContent).toContain("fresh.example.com");
      expect(
        container.querySelector(CLUSTER_META_REPORT_SELECTORS.subtitle)?.textContent,
      ).toContain("fresh.example.com");
      expect(
        container.querySelector(".cluster-meta-report__cluster-title")?.textContent,
      ).toBe("Кровати");
      expect(
        container.querySelector(".cluster-meta-report__section-intro")?.textContent,
      ).toContain("наиболее заполненной meta");
      expect(
        container.querySelector('[data-testid="cluster-meta-report-unmatched"]'),
      ).not.toBeNull();
      expect(container.textContent).toContain("Шкафы");
      expect(container.textContent).toContain("https://fresh.example.com/about");
    });
  });

  it("renders cache when sheet query is missing", () => {
    window.location.href = "https://localhost/cluster-meta-report";
    initClusterMetaReportPage(container);

    expect(mockRunClusterMetaAudit).not.toHaveBeenCalled();
    const summary = container.querySelector(CLUSTER_META_REPORT_SELECTORS.summary);
    expect(summary?.hasAttribute("hidden")).toBe(false);
    expect(summary?.textContent).toContain("cached.example.com");
  });

  it("shows empty state with home CTA when sheet and cache are both missing", () => {
    window.location.href = "https://localhost/cluster-meta-report";
    mockLoadClusterMetaReport.mockReturnValue(null);
    initClusterMetaReportPage(container);

    expect(mockRunClusterMetaAudit).not.toHaveBeenCalled();
    const empty = container.querySelector(CLUSTER_META_REPORT_SELECTORS.empty);
    expect(empty?.hasAttribute("hidden")).toBe(false);
    expect(empty?.textContent).toContain("Отчёт не найден");
    expect(
      container.querySelector(CLUSTER_META_REPORT_SELECTORS.emptyHomeBtn),
    ).not.toBeNull();
  });
});
