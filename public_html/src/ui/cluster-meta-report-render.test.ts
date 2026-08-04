import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import type { ClusterMetaAuditResult } from "../../shared/cluster-meta/types";
import { renderReport } from "./cluster-meta-report-render";

const baseResult: ClusterMetaAuditResult = {
  sheetUrl: "https://docs.google.com/spreadsheets/d/test/edit",
  siteUrl: "https://example.com",
  checkedAt: "2026-07-29T00:00:00.000Z",
  urlSuggestions: [],
  clusterAudits: [],
  unmatchedClusters: [],
  unmatchedPages: [],
  summary: {
    totalClusters: 0,
    withUrl: 0,
    withoutUrl: 0,
    auditedCount: 0,
  },
};

function renderShell(): string {
  return `
    <div data-testid="cluster-meta-report-page">
      <p data-testid="cluster-meta-report-subtitle"></p>
      <div data-testid="cluster-meta-report-summary" hidden></div>
      <div data-testid="cluster-meta-report-suggestions" hidden></div>
      <div data-testid="cluster-meta-report-clusters" hidden></div>
    </div>
  `;
}

describe("cluster-meta-report render", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window();
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    container = window.document.createElement("div");
    container.innerHTML = renderShell();
    window.document.body.appendChild(container);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.close();
  });

  it("renders unmatched pages and clusters in two tables after matched section", () => {
    renderReport(container, {
      ...baseResult,
      clusterAudits: [
        {
          clusterName: "Диваны",
          url: "https://example.com/divany",
          topPhrases: [{ phrase: "диваны", frequency: 100 }],
          audit: {
            url: "https://example.com/divany",
            snippet: {
              title: "Диваны",
              description: "desc",
              keywords: "диваны",
              h1: "Диваны",
            },
            h1Checks: {
              isEmpty: false,
              missingKeyQuery: false,
              tooLong: false,
              keyQuery: "диваны",
            },
            phrases: [],
            unusedHighFrequency: [],
            quality: {
              score: 90,
              title: {
                score: 100,
                status: "good",
                keyQuery: "диваны",
                hasKeyQuery: true,
              },
              description: {
                score: 80,
                status: "good",
                length: 100,
                matchedCount: 1,
                lengthStatus: "good",
                countStatus: "good",
              },
              content: {
                score: 70,
                status: "good",
                wordCount: 200,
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
          url: "https://example.com/about",
          title: "О компании",
        },
      ],
      summary: {
        totalClusters: 2,
        withUrl: 1,
        withoutUrl: 1,
        auditedCount: 1,
      },
    });

    const unmatched = container.querySelector(
      '[data-testid="cluster-meta-report-unmatched"]',
    );
    expect(unmatched).not.toBeNull();
    expect(unmatched?.textContent).toContain("Страницы");
    expect(unmatched?.textContent).toContain("Кластеры");
    expect(unmatched?.textContent).toContain("https://example.com/about");
    expect(unmatched?.textContent).toContain("О компании");
    expect(unmatched?.textContent).toContain("Шкафы");

    const section = container.querySelector(".cluster-meta-report__clusters-section");
    const clusterList = section?.querySelector(".cluster-meta-report__cluster-list");
    const unmatchedBlock = section?.querySelector(
      ".cluster-meta-report__unmatched",
    );
    expect(clusterList?.compareDocumentPosition(unmatchedBlock!)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("hides unmatched block when both lists are empty", () => {
    renderReport(container, baseResult);

    expect(
      container.querySelector('[data-testid="cluster-meta-report-unmatched"]'),
    ).toBeNull();
  });
});
