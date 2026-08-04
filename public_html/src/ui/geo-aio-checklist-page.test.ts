import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import { GEO_AIO_SELECTORS, initGeoAioChecklistPage } from "./geo-aio-checklist-page";

const mockRunGeoAioAudit = vi.fn();
const mockDownloadGeoAioReport = vi.fn();

vi.mock("../api/geo-aio-client", () => ({
  GeoAioApiError: class GeoAioApiError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "GeoAioApiError";
    }
  },
  runGeoAioAudit: (...args: unknown[]) => mockRunGeoAioAudit(...args),
  downloadGeoAioReport: (...args: unknown[]) => mockDownloadGeoAioReport(...args),
  generateLlmsTxtTemplate: (siteUrl: string, links: string[] = []) =>
    `# ${siteUrl}\n${links.join("\n")}`,
  generateAiDataJsonTemplate: (siteUrl: string) => `{"name":"${siteUrl}"}`,
  generateLlmsFullTxtTemplate: (siteUrl: string) => `# full ${siteUrl}`,
}));

describe("geo-aio checklist page", () => {
  let window: Window;
  let container: HTMLElement;

  beforeEach(() => {
    window = new Window({
      url: "https://localhost/geo-aio-checklist?url=https%3A%2F%2Fexample.com",
    });
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("localStorage", window.localStorage);
    container = window.document.createElement("div");
    window.document.body.appendChild(container);

    mockRunGeoAioAudit.mockResolvedValue({
      siteUrl: "https://example.com/",
      checkedAt: "2026-01-01T00:00:00.000Z",
      pagesChecked: 3,
      pageUrls: ["https://example.com/", "https://example.com/about"],
      markdownMirrors: [
        { pageUrl: "https://example.com/", mirrorUrl: null, found: false },
        {
          pageUrl: "https://example.com/about",
          mirrorUrl: "https://example.com/about.md",
          found: true,
        },
      ],
      summary: { pass: 20, fail: 2, warning: 5, manual: 18, total: 45 },
      autoScore: { earned: 40, max: 80, grade: "medium" },
      totalScoreMax: { earned: 40, max: 118, grade: "critical" },
      p0Issues: [{ id: "TECH-05", label: "SPA", status: "fail" }],
      sections: [
        {
          id: "tech",
          title: "A. Технический фундамент",
          items: [
            {
              id: "TECH-03",
              label: "HTTPS",
              priority: "P0",
              automation: "auto",
              status: "pass",
              weight: 3,
              earnedPoints: 3,
            },
            {
              id: "OFF-01",
              label: "Яндекс Бизнес",
              priority: "P1",
              automation: "manual",
              status: "manual",
              weight: 2,
              earnedPoints: 0,
            },
          ],
        },
      ],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("renders page and runs audit from query", async () => {
    initGeoAioChecklistPage(container);

    expect(container.querySelector(GEO_AIO_SELECTORS.root)).toBeTruthy();

    await vi.waitFor(() => {
      expect(mockRunGeoAioAudit).toHaveBeenCalledWith("https://example.com");
    });

    const summary = container.querySelector(GEO_AIO_SELECTORS.summary);
    expect(summary?.textContent).toContain("Auto-балл");
    expect(summary?.textContent).toContain("Общий балл");
    expect(container.querySelector(GEO_AIO_SELECTORS.llmFiles)).toBeTruthy();
    expect(container.querySelector(GEO_AIO_SELECTORS.downloadLlmsBtn)).toBeTruthy();
    expect(container.querySelector(GEO_AIO_SELECTORS.downloadAiDataBtn)).toBeTruthy();
    expect(container.querySelector(GEO_AIO_SELECTORS.markdownMirrors)?.textContent).toContain(
      "about.md",
    );
  });

  it("downloads llms.txt template when section B button is clicked", async () => {
    const createObjectURL = vi.fn(() => "blob:test");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });

    initGeoAioChecklistPage(container);

    await vi.waitFor(() => {
      expect(container.querySelector(GEO_AIO_SELECTORS.downloadLlmsBtn)).toBeTruthy();
    });

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    container
      .querySelector<HTMLButtonElement>(GEO_AIO_SELECTORS.downloadLlmsBtn)
      ?.click();

    expect(createObjectURL).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();

    clickSpy.mockRestore();
  });
});
