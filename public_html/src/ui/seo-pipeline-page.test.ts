import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import type { SeoPipelineResult } from "../../shared/seo-pipeline/types";
import {
  initSeoPipelinePage,
  SEO_PIPELINE_SELECTORS,
} from "./seo-pipeline-page";
import { QUERY_CLUSTERING_STORAGE_KEY } from "./query-clustering-session";

const mockRunSeoPipeline = vi.fn();
const mockLoadSeoPipelineResult = vi.fn();
const mockSaveSeoPipelineResult = vi.fn();
const mockDownloadContentBriefXlsx = vi.fn();
const mockDownloadContentBriefReport = vi.fn();

vi.mock("../api/seo-pipeline-client", () => ({
  AuditApiError: class AuditApiError extends Error {},
  runSeoPipeline: (...args: unknown[]) => mockRunSeoPipeline(...args),
  loadSeoPipelineResult: (...args: unknown[]) => mockLoadSeoPipelineResult(...args),
  saveSeoPipelineResult: (...args: unknown[]) => mockSaveSeoPipelineResult(...args),
  downloadContentBriefXlsx: (...args: unknown[]) =>
    mockDownloadContentBriefXlsx(...args),
  downloadContentBriefReport: (...args: unknown[]) =>
    mockDownloadContentBriefReport(...args),
}));

const pipelineResult: SeoPipelineResult = {
  siteUrl: "https://example.com",
  checkedAt: "2026-07-27T00:00:00.000Z",
  clusterMeta: {
    sheetUrl: "pipeline://query-clustering",
    siteUrl: "https://example.com",
    checkedAt: "2026-07-27T00:00:00.000Z",
    urlSuggestions: [],
    unmatchedClusters: [],
    unmatchedPages: [],
    clusterAudits: [
      {
        clusterName: "диваны",
        url: "https://example.com/divany",
        topPhrases: [{ phrase: "купить диван", frequency: 100 }],
        audit: {
          url: "https://example.com/divany",
          snippet: {
            title: "Купить диван",
            description: "Описание",
            keywords: "диваны",
            h1: "Диваны",
          },
          h1Checks: {
            isEmpty: false,
            missingKeyQuery: false,
            tooLong: false,
            keyQuery: "купить диван",
          },
          phrases: [],
          unusedHighFrequency: [],
          quality: {
            score: 80,
            title: {
              score: 100,
              status: "good",
              keyQuery: "купить диван",
              hasKeyQuery: true,
            },
            description: {
              score: 80,
              status: "good",
              length: 90,
              matchedCount: 2,
              lengthStatus: "good",
              countStatus: "good",
            },
            content: {
              score: 50,
              status: "warning",
              wordCount: 10,
              matchedCount: 1,
              densityPer500: 50,
            },
          },
        },
      },
    ],
    summary: {
      totalClusters: 1,
      withUrl: 1,
      withoutUrl: 0,
      auditedCount: 1,
    },
  },
  clusterGaps: {
    clusters: [
      {
        clusterName: "диваны",
        url: "https://example.com/divany",
        gap: {
          url: "https://example.com/divany",
          snippet: {
            title: "Купить диван",
            description: "Описание",
            keywords: "диваны",
            h1: "Диваны",
          },
          missingPhrases: [
            { phrase: "диван недорого", frequency: 50, reasons: ["lemma"] },
          ],
        },
      },
    ],
    summary: {
      totalClusters: 1,
      withUrl: 1,
      auditedCount: 1,
      withGaps: 1,
      skippedNoPage: 0,
    },
  },
  contentBriefs: {
    clusters: [
      {
        clusterName: "диваны",
        url: "https://example.com/divany",
        topPhrases: [{ phrase: "купить диван", frequency: 100 }],
        recommendedH1: "Купить диван",
        titleLimits: { min: 30, max: 60 },
        descriptionLimits: { min: 70, max: 160 },
        currentMeta: {
          title: "Купить диван",
          description: "Описание",
          h1: "Диваны",
          titleLength: { length: 12, min: 30, max: 60, status: "too_short" },
          descriptionLength: { length: 8, min: 70, max: 160, status: "too_short" },
        },
      },
    ],
    summary: { totalClusters: 1, withCurrentMeta: 1 },
  },
};

describe("seo pipeline page", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window({ url: "https://localhost/seo-pipeline" });
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("localStorage", window.localStorage);
    vi.stubGlobal("sessionStorage", window.sessionStorage);
    window.localStorage.clear();
    window.sessionStorage.clear();
    container = window.document.createElement("div");
    window.document.body.appendChild(container);

    mockRunSeoPipeline.mockResolvedValue(pipelineResult);
    mockLoadSeoPipelineResult.mockReturnValue(null);
    mockSaveSeoPipelineResult.mockReset();
    mockDownloadContentBriefXlsx.mockResolvedValue(
      new Blob(["xlsx"], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    mockDownloadContentBriefReport.mockResolvedValue(
      new Blob(["%PDF"], { type: "application/pdf" }),
    );
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => "blob:test"),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.close();
    mockRunSeoPipeline.mockReset();
    mockLoadSeoPipelineResult.mockReset();
  });

  it("renders step 1 with imported clustering session", () => {
    window.localStorage.setItem(
      QUERY_CLUSTERING_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        clusters: [{ id: "cluster-1", name: "диваны", seeds: ["купить диван"] }],
        phrases: [],
        assignments: [
          {
            phrase: "купить диван",
            frequency: 100,
            source: "csv",
            clusterId: "cluster-1",
            clusterName: "диваны",
            score: 90,
            intent: "commercial",
            matchedSeed: "купить диван",
            isWeakMatch: false,
          },
        ],
        summaries: [],
        minusWords: [],
        sheetUrl: "",
        clusterUrls: { "cluster-1": "https://example.com/divany" },
        weakScoreThreshold: 35,
        includeClusterSheets: false,
        filteredByMinusWords: 0,
      }),
    );

    initSeoPipelinePage(container);

    expect(container.querySelector(SEO_PIPELINE_SELECTORS.root)).not.toBeNull();
    expect(
      container.querySelector(SEO_PIPELINE_SELECTORS.clustersPreview)?.textContent,
    ).toContain("диваны");
    expect(
      container.querySelector<HTMLInputElement>(SEO_PIPELINE_SELECTORS.siteUrl)?.value,
    ).toBe("");
  });

  it("runs pipeline and navigates wizard steps", async () => {
    window.localStorage.setItem(
      QUERY_CLUSTERING_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        clusters: [{ id: "cluster-1", name: "диваны", seeds: ["купить диван"] }],
        phrases: [],
        assignments: [
          {
            phrase: "купить диван",
            frequency: 100,
            source: "csv",
            clusterId: "cluster-1",
            clusterName: "диваны",
            score: 90,
            intent: "commercial",
            matchedSeed: "купить диван",
            isWeakMatch: false,
          },
        ],
        summaries: [],
        minusWords: [],
        sheetUrl: "",
        clusterUrls: { "cluster-1": "https://example.com/divany" },
        weakScoreThreshold: 35,
        includeClusterSheets: false,
        filteredByMinusWords: 0,
      }),
    );

    initSeoPipelinePage(container);

    container
      .querySelector<HTMLButtonElement>(SEO_PIPELINE_SELECTORS.importClusteringBtn)!
      .click();

    const siteUrlInput = container.querySelector<HTMLInputElement>(
      SEO_PIPELINE_SELECTORS.siteUrl,
    )!;
    siteUrlInput.value = "https://example.com";
    siteUrlInput.dispatchEvent(new window.Event("input", { bubbles: true }));

    const runBtn = container.querySelector<HTMLButtonElement>(
      SEO_PIPELINE_SELECTORS.runBtn,
    )!;
    expect(runBtn.disabled).toBe(false);
    runBtn.click();

    await vi.waitFor(() => {
      expect(mockRunSeoPipeline).toHaveBeenCalled();
      expect(container.querySelector(SEO_PIPELINE_SELECTORS.metaResults)).not.toBeNull();
    });

    expect(mockSaveSeoPipelineResult).toHaveBeenCalled();

    const nextBtn = container.querySelector<HTMLButtonElement>(
      SEO_PIPELINE_SELECTORS.nextStepBtn,
    )!;
    nextBtn.click();
    expect(container.querySelector(SEO_PIPELINE_SELECTORS.gapResults)).not.toBeNull();

    nextBtn.click();
    expect(container.querySelector(SEO_PIPELINE_SELECTORS.briefResults)).not.toBeNull();
    expect(
      container.querySelector(SEO_PIPELINE_SELECTORS.briefResults)?.textContent,
    ).toContain("Купить диван");
  });

  it("shows export buttons on brief step and downloads files", async () => {
    window.localStorage.setItem(
      QUERY_CLUSTERING_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        clusters: [{ id: "cluster-1", name: "диваны", seeds: ["купить диван"] }],
        phrases: [],
        assignments: [
          {
            phrase: "купить диван",
            frequency: 100,
            source: "csv",
            clusterId: "cluster-1",
            clusterName: "диваны",
            score: 90,
            intent: "commercial",
            matchedSeed: "купить диван",
            isWeakMatch: false,
          },
        ],
        summaries: [],
        minusWords: [],
        sheetUrl: "",
        clusterUrls: { "cluster-1": "https://example.com/divany" },
        weakScoreThreshold: 35,
        includeClusterSheets: false,
        filteredByMinusWords: 0,
      }),
    );

    initSeoPipelinePage(container);

    container
      .querySelector<HTMLButtonElement>(SEO_PIPELINE_SELECTORS.importClusteringBtn)!
      .click();

    const siteUrlInput = container.querySelector<HTMLInputElement>(
      SEO_PIPELINE_SELECTORS.siteUrl,
    )!;
    siteUrlInput.value = "https://example.com";
    siteUrlInput.dispatchEvent(new window.Event("input", { bubbles: true }));

    container
      .querySelector<HTMLButtonElement>(SEO_PIPELINE_SELECTORS.runBtn)!
      .click();

    await vi.waitFor(() => {
      expect(mockRunSeoPipeline).toHaveBeenCalled();
    });

    const nextBtn = container.querySelector<HTMLButtonElement>(
      SEO_PIPELINE_SELECTORS.nextStepBtn,
    )!;
    nextBtn.click();
    nextBtn.click();

    expect(
      container.querySelector(SEO_PIPELINE_SELECTORS.exportXlsxBtn),
    ).not.toBeNull();
    expect(
      container.querySelector(SEO_PIPELINE_SELECTORS.exportPdfBtn),
    ).not.toBeNull();

    container
      .querySelector<HTMLButtonElement>(SEO_PIPELINE_SELECTORS.exportXlsxBtn)!
      .click();
    container
      .querySelector<HTMLButtonElement>(SEO_PIPELINE_SELECTORS.exportPdfBtn)!
      .click();

    await vi.waitFor(() => {
      expect(mockDownloadContentBriefXlsx).toHaveBeenCalled();
      expect(mockDownloadContentBriefReport).toHaveBeenCalled();
    });
  });
});
