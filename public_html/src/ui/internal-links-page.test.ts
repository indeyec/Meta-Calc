import { describe, expect, it, vi } from "vitest";
import { initInternalLinksPage } from "./internal-links-page";
import { INTERNAL_LINKS_SELECTORS } from "./internal-links-render";

vi.mock("../api/internal-links-client", () => ({
  AuditApiError: class AuditApiError extends Error {},
  formatInternalLinksProgressMessage: (progress: { message: string }) =>
    progress.message,
  runInternalLinksAudit: vi.fn(async () => ({
    sheetUrl: "https://docs.google.com/spreadsheets/d/test/edit",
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
  })),
  downloadInternalLinksReport: vi.fn(async () => undefined),
}));

describe("internal-links-page", () => {
  it("renders form and shows results after submit", async () => {
    const container = document.createElement("div");
    initInternalLinksPage(container);

    const siteUrlInput = container.querySelector<HTMLInputElement>(
      INTERNAL_LINKS_SELECTORS.siteUrl,
    );
    const sheetUrlInput = container.querySelector<HTMLInputElement>(
      INTERNAL_LINKS_SELECTORS.sheetUrl,
    );
    const submitBtn = container.querySelector<HTMLButtonElement>(
      INTERNAL_LINKS_SELECTORS.submitBtn,
    );

    expect(siteUrlInput).not.toBeNull();
    expect(sheetUrlInput).not.toBeNull();
    expect(submitBtn).not.toBeNull();

    siteUrlInput!.value = "https://example.com";
    sheetUrlInput!.value =
      "https://docs.google.com/spreadsheets/d/test/edit#gid=0";
    submitBtn!.click();

    await vi.waitFor(() => {
      const results = container.querySelector(
        INTERNAL_LINKS_SELECTORS.results,
      );
      expect(results?.hasAttribute("hidden")).toBe(false);
    });

    const pageRankTable = container.querySelector(
      INTERNAL_LINKS_SELECTORS.pageRankTable,
    );
    const recommendationsTable = container.querySelector(
      INTERNAL_LINKS_SELECTORS.recommendationsTable,
    );

    expect(pageRankTable?.hasAttribute("hidden")).toBe(false);
    expect(recommendationsTable?.hasAttribute("hidden")).toBe(false);
    expect(pageRankTable?.textContent).toContain("https://example.com/");
    expect(recommendationsTable?.textContent).toContain("купить диван");
  });
});
