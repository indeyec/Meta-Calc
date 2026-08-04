import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Window } from "happy-dom";
import type { GapAuditResult } from "../api/audit-client";
import {
  GAP_AUDIT_SELECTORS,
  renderGapAuditResults,
  renderGapAuditSummary,
} from "./gap-audit";
import { renderSiteAuditPageShell } from "./site-audit-render";

const sampleResult: GapAuditResult = {
  siteUrl: "https://example.com",
  pages: [
    {
      url: "https://example.com/catalog",
      snippet: {
        title: "Каталог",
        description: "Описание",
        keywords: "мебель",
        h1: "Каталог мебели",
      },
      missingPhrases: [
        {
          phrase: "купить диван",
          frequency: 694225,
          reasons: ["lemma", "intent"],
        },
      ],
    },
  ],
  summary: {
    pageCount: 5,
    pagesWithGaps: 1,
    phraseCount: 10,
  },
};

describe("gap-audit UI", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window();
    document.body.innerHTML = "";
    container = document.createElement("div");
    document.body.appendChild(container);
    container.innerHTML = renderSiteAuditPageShell();
  });

  afterEach(() => {
    window.close();
  });

  it("renders summary and two-column gap rows", () => {
    renderGapAuditSummary(container, sampleResult.summary);
    renderGapAuditResults(container, sampleResult);

    const summary = container.querySelector(GAP_AUDIT_SELECTORS.gapAuditSummary);
    const results = container.querySelector(GAP_AUDIT_SELECTORS.gapAuditResults);

    expect(summary?.hasAttribute("hidden")).toBe(false);
    expect(summary?.textContent).toContain("5");
    expect(results?.hasAttribute("hidden")).toBe(false);
    expect(container.querySelector(".gap-audit-row")).not.toBeNull();
    expect(container.querySelector(".gap-audit-row__page")).not.toBeNull();
    expect(container.querySelector(".gap-audit-row__gaps")).not.toBeNull();
    expect(container.querySelector(".gap-audit-phrase__text")?.textContent).toBe(
      "купить диван",
    );
  });

  it("shows empty state when no pages with gaps", () => {
    renderGapAuditResults(container, {
      ...sampleResult,
      pages: [],
      summary: { pageCount: 3, pagesWithGaps: 0, phraseCount: 5 },
    });

    expect(container.querySelector(".gap-audit-empty")).not.toBeNull();
  });
});
