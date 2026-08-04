import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Window } from "happy-dom";
import type { PageAuditResult } from "../api/audit-client";
import {
  PAGE_AUDIT_SELECTORS,
  renderPageAuditResults,
} from "./page-audit";

const sampleResult: PageAuditResult = {
  url: "https://example.com/page",
  snippet: {
    title: "диван купить",
    description:
      "Купить диван недорого в нашем магазине. Угловые диваны и диван-кровать с доставкой по городу. Широкий выбор мебели для дома.",
    keywords: "диван",
    h1: "Купить диван",
  },
  h1Checks: {
    isEmpty: false,
    missingKeyQuery: false,
    tooLong: false,
    keyQuery: "купить диван",
  },
  phrases: [
    {
      phrase: "купить диван",
      frequency: 100,
      marks: { title: true, description: true, keywords: false },
      used: true,
    },
    {
      phrase: "диван",
      frequency: 50,
      marks: { title: true, description: true, keywords: true },
      used: true,
    },
  ],
  unusedHighFrequency: [],
  quality: {
    score: 82,
    title: {
      score: 100,
      status: "good",
      keyQuery: "купить диван",
      hasKeyQuery: true,
    },
    description: {
      score: 85,
      status: "good",
      length: 140,
      matchedCount: 4,
      lengthStatus: "good",
      countStatus: "good",
    },
    content: {
      score: 60,
      status: "warning",
      wordCount: 500,
      matchedCount: 2,
      densityPer500: 2,
    },
  },
};

describe("page audit UI", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window();
    document.body.innerHTML = "";
    container = document.createElement("div");
    container.innerHTML = `
      <div data-testid="page-audit-results" class="page-audit-results" hidden></div>
    `;
    document.body.appendChild(container);
  });

  afterEach(() => {
    window.close();
  });

  it("renders highlighted snippet and quality block", () => {
    renderPageAuditResults(container, sampleResult);

    const results = container.querySelector<HTMLElement>(
      PAGE_AUDIT_SELECTORS.pageAuditResults,
    );

    expect(results?.hidden).toBe(false);
    expect(results?.querySelector(".page-audit-top-row")).not.toBeNull();
    expect(results?.querySelector(".page-audit-highlight")).not.toBeNull();
    expect(
      results?.querySelector('[data-testid="page-audit-quality-score"]')
        ?.textContent,
    ).toBe("82");
    expect(results?.textContent).toContain("Качество заполнения title");
    expect(results?.textContent).toContain("Качество контента");
  });

  it("renders scrollable phrase coverage list", () => {
    renderPageAuditResults(container, sampleResult);

    const list = container.querySelector(".page-audit-phrase-list");
    expect(list).not.toBeNull();
    expect(list?.classList.contains("page-audit-phrase-list")).toBe(true);
    expect(list?.querySelectorAll(".page-audit-phrase")).toHaveLength(2);
  });
});
