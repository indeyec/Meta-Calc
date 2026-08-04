import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import {
  QUERY_CLUSTERING_SELECTORS,
  initQueryClusteringPage,
} from "./query-clustering-page";
import { QUERY_CLUSTERING_STORAGE_KEY } from "./query-clustering-session";

function setFileInput(input: HTMLInputElement, file: File): void {
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(file);
  input.files = dataTransfer.files;
}

describe("query clustering smoke e2e", () => {
  let window: Window;
  let pageContainer: HTMLElement;

  beforeEach(() => {
    window = new Window({ url: "https://localhost/query-clustering" });
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("localStorage", window.localStorage);
    window.localStorage.clear();
    pageContainer = window.document.createElement("div");
    window.document.body.append(pageContainer);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:query-clustering");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.close();
  });

  it("completes upload → cluster → export workflow", async () => {
    initQueryClusteringPage(pageContainer);

    expect(pageContainer.querySelector('[data-testid="site-nav"]')).not.toBeNull();

    const uploadInput = pageContainer.querySelector<HTMLInputElement>(
      QUERY_CLUSTERING_SELECTORS.uploadInput,
    )!;
    setFileInput(
      uploadInput,
      new window.File(
        ["купить диван,120\nдиван угловой,80"],
        "phrases.csv",
        { type: "text/csv" },
      ),
    );
    uploadInput.dispatchEvent(new window.Event("change", { bubbles: true }));

    await vi.waitFor(() => {
      expect(
        pageContainer.querySelector(QUERY_CLUSTERING_SELECTORS.phraseCount)?.textContent,
      ).toBe("Загружено фраз: 2");
    });

    pageContainer
      .querySelector<HTMLButtonElement>(QUERY_CLUSTERING_SELECTORS.addClusterBtn)!
      .click();

    const seedsInput = pageContainer.querySelector<HTMLTextAreaElement>(
      '[data-cluster-id="cluster-1"] [data-field="seeds"]',
    )!;
    seedsInput.value = "купить диван";
    seedsInput.dispatchEvent(new window.Event("change", { bubbles: true }));

    await vi.waitFor(() => {
      const table = pageContainer.querySelector(
        QUERY_CLUSTERING_SELECTORS.resultsTable,
      );
      expect(table?.textContent).toContain("купить диван");
      expect(table?.textContent).toContain("диван угловой");
    });

    const exportXlsxBtn = pageContainer.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.exportXlsxBtn,
    )!;
    expect(exportXlsxBtn.disabled).toBe(false);

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click");
    exportXlsxBtn.click();
    expect(clickSpy).toHaveBeenCalled();

    const stored = window.localStorage.getItem(QUERY_CLUSTERING_STORAGE_KEY);
    expect(stored).not.toBeNull();
    expect(stored).toContain("купить диван");
  });
});
