import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import { initClusterMetaPage } from "./cluster-meta-page";
import { CLUSTER_META_PAGE_SELECTORS } from "./cluster-meta-page";
import { CLUSTER_META_SHEET_GUIDE_SELECTORS } from "./cluster-meta-sheet-guide";
import { initSiteAuditPage } from "./site-audit-page";
import { SITE_AUDIT_SELECTORS } from "./site-audit-render";
import { PAGE_AUDIT_SELECTORS } from "./page-audit";
import { GAP_AUDIT_SELECTORS } from "./gap-audit";

vi.mock("../api/audit-client", () => ({
  AuditApiError: class AuditApiError extends Error {},
  runPageAudit: vi.fn(async () => ({
    url: "https://example.com/page",
    snippet: {
      title: "Купить диван",
      description: "Описание",
      keywords: "диван",
      h1: "Купить диван",
    },
    h1Checks: {
      isEmpty: false,
      missingKeyQuery: false,
      tooLong: false,
      keyQuery: "диван",
    },
    phrases: [
      {
        phrase: "диван",
        frequency: 100,
        marks: { title: true, description: false, keywords: true },
        used: true,
      },
    ],
    unusedHighFrequency: [],
    quality: {
      score: 75,
      title: {
        score: 100,
        status: "good",
        keyQuery: "диван",
        hasKeyQuery: true,
      },
      description: {
        score: 50,
        status: "warning",
        length: 9,
        matchedCount: 0,
        lengthStatus: "bad",
        countStatus: "bad",
      },
      content: {
        score: 0,
        status: "bad",
        wordCount: 0,
        matchedCount: 0,
        densityPer500: 0,
      },
    },
  })),
  runGapAudit: vi.fn(async () => ({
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
    summary: { pageCount: 2, pagesWithGaps: 1, phraseCount: 1 },
  })),
  downloadGapAuditReport: vi.fn(async () => new Blob(["%PDF"], { type: "application/pdf" })),
}));

describe("site audit flow", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window();
    document.body.innerHTML = "";
    container = document.createElement("div");
    document.body.appendChild(container);
    localStorage.clear();
  });

  afterEach(() => {
    window.close();
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("disables audit buttons until audit phrases and URLs are provided", () => {
    initSiteAuditPage(container);

    const gapAuditBtn = container.querySelector<HTMLButtonElement>(
      SITE_AUDIT_SELECTORS.gapAuditBtn,
    );
    const pageAuditBtn = container.querySelector<HTMLButtonElement>(
      SITE_AUDIT_SELECTORS.pageAuditBtn,
    );
    const auditPhraseInput = container.querySelector<HTMLTextAreaElement>(
      SITE_AUDIT_SELECTORS.auditPhraseInput,
    );
    const siteUrl = container.querySelector<HTMLInputElement>(
      SITE_AUDIT_SELECTORS.siteUrl,
    );
    const pageUrl = container.querySelector<HTMLInputElement>(
      SITE_AUDIT_SELECTORS.pageUrl,
    );

    expect(gapAuditBtn?.disabled).toBe(true);
    expect(pageAuditBtn?.disabled).toBe(true);

    auditPhraseInput!.value = "диван\t100";
    auditPhraseInput!.dispatchEvent(new Event("input", { bubbles: true }));
    expect(gapAuditBtn?.disabled).toBe(true);
    expect(pageAuditBtn?.disabled).toBe(true);

    siteUrl!.value = "https://example.com";
    siteUrl!.dispatchEvent(new Event("input", { bubbles: true }));
    expect(gapAuditBtn?.disabled).toBe(false);
    expect(pageAuditBtn?.disabled).toBe(true);

    pageUrl!.value = "https://example.com/page";
    pageUrl!.dispatchEvent(new Event("input", { bubbles: true }));
    expect(pageAuditBtn?.disabled).toBe(false);
  });

  it("shows page audit results after successful run", async () => {
    initSiteAuditPage(container);

    const auditPhraseInput = container.querySelector<HTMLTextAreaElement>(
      SITE_AUDIT_SELECTORS.auditPhraseInput,
    );
    const pageUrl = container.querySelector<HTMLInputElement>(
      SITE_AUDIT_SELECTORS.pageUrl,
    );
    const pageAuditBtn = container.querySelector<HTMLButtonElement>(
      SITE_AUDIT_SELECTORS.pageAuditBtn,
    );

    auditPhraseInput!.value = "диван\t100";
    auditPhraseInput!.dispatchEvent(new Event("input", { bubbles: true }));
    pageUrl!.value = "https://example.com/page";
    pageUrl!.dispatchEvent(new Event("input", { bubbles: true }));

    pageAuditBtn!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(
      container.querySelector(PAGE_AUDIT_SELECTORS.pageAuditView)?.hasAttribute("hidden"),
    ).toBe(false);
    expect(container.querySelector(".page-audit-snippet")).not.toBeNull();
  });

  it("shows gap audit results after successful run", async () => {
    initSiteAuditPage(container);

    const auditPhraseInput = container.querySelector<HTMLTextAreaElement>(
      SITE_AUDIT_SELECTORS.auditPhraseInput,
    );
    const siteUrl = container.querySelector<HTMLInputElement>(
      SITE_AUDIT_SELECTORS.siteUrl,
    );
    const gapAuditBtn = container.querySelector<HTMLButtonElement>(
      SITE_AUDIT_SELECTORS.gapAuditBtn,
    );

    auditPhraseInput!.value = "диван\t100";
    auditPhraseInput!.dispatchEvent(new Event("input", { bubbles: true }));
    siteUrl!.value = "https://example.com";
    siteUrl!.dispatchEvent(new Event("input", { bubbles: true }));

    gapAuditBtn!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(
      container.querySelector(GAP_AUDIT_SELECTORS.gapAuditView)?.hasAttribute("hidden"),
    ).toBe(false);
    expect(container.querySelector(".gap-audit-row")).not.toBeNull();
  });
});

describe("cluster meta page flow", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window();
    document.body.innerHTML = "";
    container = document.createElement("div");
    document.body.appendChild(container);
    localStorage.clear();
  });

  afterEach(() => {
    window.close();
    localStorage.clear();
  });

  it("shows Google Sheet format guide", () => {
    initClusterMetaPage(container);

    const guide = container.querySelector(CLUSTER_META_SHEET_GUIDE_SELECTORS.root);
    expect(guide).not.toBeNull();
    expect(guide?.textContent).toContain("Кластер");
    expect(guide?.textContent).toContain("Частотность");
    expect(guide?.textContent).toContain("URL");
    expect(guide?.textContent).toContain("диваны");
  });

  it("navigates to cluster-meta-report when form is submitted", () => {
    const assignSpy = vi
      .spyOn(globalThis.location, "assign")
      .mockImplementation(() => undefined);

    initClusterMetaPage(container);

    const sheetUrl = container.querySelector<HTMLInputElement>(
      CLUSTER_META_PAGE_SELECTORS.sheetUrl,
    );
    const siteUrl = container.querySelector<HTMLInputElement>(
      CLUSTER_META_PAGE_SELECTORS.siteUrl,
    );
    const submitBtn = container.querySelector<HTMLButtonElement>(
      CLUSTER_META_PAGE_SELECTORS.submitBtn,
    );

    sheetUrl!.value = "https://docs.google.com/spreadsheets/d/abc123/edit";
    sheetUrl!.dispatchEvent(new Event("input", { bubbles: true }));
    siteUrl!.value = "https://example.com";
    siteUrl!.dispatchEvent(new Event("input", { bubbles: true }));

    submitBtn!.click();

    expect(assignSpy).toHaveBeenCalledWith(
      "/cluster-meta-report?sheet=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2Fabc123%2Fedit&site=https%3A%2F%2Fexample.com",
    );

    assignSpy.mockRestore();
  });
});
