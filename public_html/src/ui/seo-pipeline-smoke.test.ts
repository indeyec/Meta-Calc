import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "happy-dom";
import {
  initSeoPipelinePage,
  SEO_PIPELINE_SELECTORS,
} from "./seo-pipeline-page";
import { QUERY_CLUSTERING_STORAGE_KEY } from "./query-clustering-session";

describe("seo pipeline smoke e2e", () => {
  let window: Window;
  let pageContainer: HTMLElement;

  beforeEach(() => {
    window = new Window({ url: "https://localhost/seo-pipeline" });
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("localStorage", window.localStorage);
    vi.stubGlobal("sessionStorage", window.sessionStorage);
    window.localStorage.clear();
    window.sessionStorage.clear();
    pageContainer = window.document.createElement("div");
    window.document.body.append(pageContainer);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.close();
  });

  it("shows clustering import on seo-pipeline page", () => {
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

    initSeoPipelinePage(pageContainer);

    expect(pageContainer.querySelector(SEO_PIPELINE_SELECTORS.root)).not.toBeNull();
    expect(
      pageContainer.querySelector('[data-testid="seo-pipeline-intro"]')?.textContent,
    ).toContain("SEO-конвейер");
    expect(
      pageContainer.querySelector(SEO_PIPELINE_SELECTORS.clustersPreview)?.textContent,
    ).toContain("диваны");
    expect(pageContainer.querySelector('[data-testid="site-nav"]')).not.toBeNull();
  });
});
