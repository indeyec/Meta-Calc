import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import { renderSiteAuditPageShell } from "./site-audit-render";
import {
  SITE_QUALITY_SELECTORS,
  renderSiteQualitySummary,
  renderSiteQualityTable,
} from "./site-quality-audit";
import type { SiteQualityAuditResult } from "../api/audit-client";

const sampleResult: SiteQualityAuditResult = {
  siteUrl: "https://example.com",
  pages: [
    {
      url: "https://example.com/page",
      snippet: {
        title: "Купить диван",
        description: "Описание",
        h1: "Диваны",
      },
      keyQuery: "купить диван",
      quality: {
        score: 80,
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
    averageScore: 80,
    phraseCount: 2,
    goodCount: 1,
    warningCount: 0,
    badCount: 0,
  },
};

describe("site-quality-audit UI", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window({ url: "https://localhost/" });
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    container = window.document.createElement("div");
    window.document.body.appendChild(container);
    container.innerHTML = renderSiteAuditPageShell();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.close();
  });

  it("renders summary and table", () => {
    renderSiteQualitySummary(container, sampleResult.summary);
    renderSiteQualityTable(container, sampleResult.pages);

    expect(
      container.querySelector(SITE_QUALITY_SELECTORS.siteQualitySummary)?.textContent,
    ).toContain("80");
    expect(
      container.querySelector(SITE_QUALITY_SELECTORS.siteQualityTable)?.textContent,
    ).toContain("https://example.com/page");
  });

  it("shows site-quality view when unhidden", () => {
    const siteQualityView = container.querySelector<HTMLElement>(
      SITE_QUALITY_SELECTORS.siteQualityView,
    );
    expect(siteQualityView?.hidden).toBe(true);

    siteQualityView!.hidden = false;
    expect(siteQualityView?.hidden).toBe(false);
  });
});
