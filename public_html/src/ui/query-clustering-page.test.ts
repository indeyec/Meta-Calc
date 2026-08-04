import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import {
  QUERY_CLUSTERING_SELECTORS,
  initQueryClusteringPage,
} from "./query-clustering-page";
import {
  QUERY_CLUSTERING_STORAGE_KEY,
  type QueryClusteringSession,
} from "./query-clustering-session";

function seedSession(window: Window, session: Partial<QueryClusteringSession>): void {
  const payload: QueryClusteringSession = {
    version: 1,
    clusters: [
      {
        id: "cluster-1",
        name: "Диваны",
        seeds: ["купить диван"],
      },
    ],
    phrases: [
      {
        phrase: "купить диван недорого",
        frequency: 100,
        source: "phrases.csv",
      },
    ],
    assignments: [
      {
        phrase: "купить диван недорого",
        frequency: 100,
        source: "phrases.csv",
        clusterId: "cluster-1",
        clusterName: "Диваны",
        score: 88,
        intent: "commercial",
        matchedSeed: "купить диван",
        isWeakMatch: false,
      },
    ],
    summaries: [
      {
        clusterId: "cluster-1",
        clusterName: "Диваны",
        phraseCount: 1,
        totalFrequency: 100,
      },
    ],
    minusWords: [],
    sheetUrl: "",
    clusterUrls: {
      "cluster-1": "https://example.com/divany",
    },
    weakScoreThreshold: 35,
    includeClusterSheets: false,
    filteredByMinusWords: 0,
    ...session,
  };

  window.localStorage.setItem(QUERY_CLUSTERING_STORAGE_KEY, JSON.stringify(payload));
}

function setFileInput(input: HTMLInputElement, file: File): void {
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(file);
  input.files = dataTransfer.files;
}

describe("query clustering page", () => {
  let window: Window;
  let container: HTMLElement;
  let assignSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    window = new Window({ url: "https://localhost/query-clustering" });
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("localStorage", window.localStorage);
    window.localStorage.clear();
    container = window.document.createElement("div");
    window.document.body.appendChild(container);
    assignSpy = vi.spyOn(window.location, "assign").mockImplementation(() => undefined);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:query-clustering");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.close();
  });

  it("renders empty page shell with phrase count and empty clusters hint", () => {
    initQueryClusteringPage(container);

    expect(
      container.querySelector(QUERY_CLUSTERING_SELECTORS.root),
    ).not.toBeNull();
    expect(
      container.querySelector(".page-header__title")?.textContent,
    ).toBe("Кластеризация запросов");
    expect(
      container.querySelector(QUERY_CLUSTERING_SELECTORS.phraseCount)?.textContent,
    ).toBe("Загружено фраз: 0");
    expect(
      container.querySelector(QUERY_CLUSTERING_SELECTORS.clusters)?.textContent,
    ).toContain("Добавьте кластер");
    expect(
      container.querySelector(QUERY_CLUSTERING_SELECTORS.summary)?.hasAttribute("hidden"),
    ).toBe(true);
  });

  it("keeps export buttons disabled until assignments exist", () => {
    initQueryClusteringPage(container);

    const exportXlsxBtn = container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.exportXlsxBtn,
    );
    const exportCsvBtn = container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.exportCsvBtn,
    );
    const transferBtn = container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.transferClusterMetaBtn,
    );
    const exportTemplateBtn = container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.exportTemplateBtn,
    );

    expect(exportXlsxBtn?.disabled).toBe(true);
    expect(exportCsvBtn?.disabled).toBe(true);
    expect(transferBtn?.disabled).toBe(true);
    expect(exportTemplateBtn?.disabled).toBe(true);
  });

  it("adds, edits and removes clusters", async () => {
    initQueryClusteringPage(container);

    const addClusterBtn = container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.addClusterBtn,
    );
    addClusterBtn!.click();

    const clusterCard = container.querySelector('[data-cluster-id="cluster-1"]');
    expect(clusterCard).not.toBeNull();

    const nameInput = clusterCard!.querySelector<HTMLInputElement>('[data-field="name"]');
    const seedsInput = clusterCard!.querySelector<HTMLTextAreaElement>('[data-field="seeds"]');
    expect(nameInput?.value).toBe("Кластер 1");

    nameInput!.value = "Диваны";
    nameInput!.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(nameInput.value).toBe("Диваны");

    const uploadInput = container.querySelector<HTMLInputElement>(
      QUERY_CLUSTERING_SELECTORS.uploadInput,
    )!;
    setFileInput(
      uploadInput,
      new window.File(["купить диван,120"], "phrases.csv", { type: "text/csv" }),
    );
    uploadInput.dispatchEvent(new window.Event("change", { bubbles: true }));

    await vi.waitFor(() => {
      expect(
        container.querySelector(QUERY_CLUSTERING_SELECTORS.phraseCount)?.textContent,
      ).toBe("Загружено фраз: 1");
    });

    seedsInput!.value = "купить диван";
    seedsInput!.dispatchEvent(new window.Event("change", { bubbles: true }));

    await vi.waitFor(() => {
      expect(
        container.querySelector(QUERY_CLUSTERING_SELECTORS.resultsTable)?.textContent,
      ).toContain("купить диван");
      expect(
        container.querySelector<HTMLButtonElement>(
          QUERY_CLUSTERING_SELECTORS.exportXlsxBtn,
        )?.disabled,
      ).toBe(false);
    });

    container
      .querySelector<HTMLButtonElement>('[data-cluster-id="cluster-1"] [data-action="remove-cluster"]')!
      .click();

    expect(container.querySelector('[data-cluster-id="cluster-1"]')).toBeNull();
    expect(
      container.querySelector(QUERY_CLUSTERING_SELECTORS.clusters)?.textContent,
    ).toContain("Добавьте кластер");

    await vi.waitFor(() => {
      expect(
        container.querySelector<HTMLButtonElement>(
          QUERY_CLUSTERING_SELECTORS.exportXlsxBtn,
        )?.disabled,
      ).toBe(true);
    });
  });

  it("disables transfer button until sheet URL and assignments exist", () => {
    seedSession(window, { assignments: [], summaries: [] });
    initQueryClusteringPage(container);

    const transferBtn = container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.transferClusterMetaBtn,
    );
    expect(transferBtn?.disabled).toBe(true);

    const sheetUrlInput = container.querySelector<HTMLInputElement>(
      QUERY_CLUSTERING_SELECTORS.sheetUrl,
    );
    sheetUrlInput!.value = "https://docs.google.com/spreadsheets/d/abc123/edit";
    sheetUrlInput!.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(transferBtn?.disabled).toBe(true);
  });

  it("downloads CSV and navigates to cluster-meta-report with sheet and site", () => {
    seedSession(window, {
      sheetUrl: "https://docs.google.com/spreadsheets/d/abc123/edit",
    });
    initQueryClusteringPage(container);

    const transferBtn = container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.transferClusterMetaBtn,
    );
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click");

    expect(transferBtn?.disabled).toBe(false);
    transferBtn!.click();

    expect(clickSpy).toHaveBeenCalled();
    expect(assignSpy).toHaveBeenCalledWith(
      "/cluster-meta-report?sheet=https%3A%2F%2Fdocs.google.com%2Fspreadsheets%2Fd%2Fabc123%2Fedit",
    );
  });
});
