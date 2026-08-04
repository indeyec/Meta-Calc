import { assignPhrasesToClusters, assignPhrasesToClustersAsync } from "../core/query-clustering/assign";
import {
  EMPTY_ASSIGNMENT_FILTER,
  filterAssignments,
  type AssignmentFilter,
} from "./query-clustering-filter";
import { wireClusteringBindings } from "./query-clustering-bindings";
import { wireQueryClusteringEvents } from "./query-clustering-events";
import type {
  QueryClusteringPageElements,
  QueryClusteringPageRuntime,
} from "./query-clustering-page-runtime";
import {
  QUERY_CLUSTERING_SELECTORS,
  renderAssignmentsTable,
  renderClustersEditor,
  renderFilterClusterOptions,
  renderPhraseCount,
  renderSummary,
  renderUploadErrors,
} from "./query-clustering-render";
import { renderPageShell } from "./query-clustering-render-shell";
import {
  loadQueryClusteringSession,
  saveQueryClusteringSession,
} from "./query-clustering-session";
import { injectAppStyles } from "./styles";

export { QUERY_CLUSTERING_SELECTORS } from "./query-clustering-render";

function collectElements(container: HTMLElement): QueryClusteringPageElements {
  return {
    uploadInput: container.querySelector<HTMLInputElement>(
      QUERY_CLUSTERING_SELECTORS.uploadInput,
    ),
    uploadErrorsEl: container.querySelector<HTMLElement>(
      QUERY_CLUSTERING_SELECTORS.uploadErrors,
    ),
    phraseCountEl: container.querySelector<HTMLElement>(
      QUERY_CLUSTERING_SELECTORS.phraseCount,
    ),
    minusWordsEl: container.querySelector<HTMLTextAreaElement>(
      QUERY_CLUSTERING_SELECTORS.minusWords,
    ),
    sheetUrlEl: container.querySelector<HTMLInputElement>(
      QUERY_CLUSTERING_SELECTORS.sheetUrl,
    ),
    weakThresholdEl: container.querySelector<HTMLInputElement>(
      QUERY_CLUSTERING_SELECTORS.weakThreshold,
    ),
    includeClusterSheetsEl: container.querySelector<HTMLInputElement>(
      QUERY_CLUSTERING_SELECTORS.includeClusterSheets,
    ),
    clustersEl: container.querySelector<HTMLElement>(
      QUERY_CLUSTERING_SELECTORS.clusters,
    ),
    addClusterBtn: container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.addClusterBtn,
    ),
    summaryEl: container.querySelector<HTMLElement>(
      QUERY_CLUSTERING_SELECTORS.summary,
    ),
    filterTextEl: container.querySelector<HTMLInputElement>(
      QUERY_CLUSTERING_SELECTORS.filterText,
    ),
    filterClusterEl: container.querySelector<HTMLSelectElement>(
      QUERY_CLUSTERING_SELECTORS.filterCluster,
    ),
    filterWeakEl: container.querySelector<HTMLInputElement>(
      QUERY_CLUSTERING_SELECTORS.filterWeak,
    ),
    resultsTableEl: container.querySelector<HTMLElement>(
      QUERY_CLUSTERING_SELECTORS.resultsTable,
    ),
    exportXlsxBtn: container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.exportXlsxBtn,
    ),
    exportCsvBtn: container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.exportCsvBtn,
    ),
    transferClusterMetaBtn: container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.transferClusterMetaBtn,
    ),
    exportTemplateBtn: container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.exportTemplateBtn,
    ),
    importTemplateInput: container.querySelector<HTMLInputElement>(
      QUERY_CLUSTERING_SELECTORS.importTemplateInput,
    ),
    clearSessionBtn: container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.clearSessionBtn,
    ),
    backBtn: container.querySelector<HTMLButtonElement>(
      QUERY_CLUSTERING_SELECTORS.backBtn,
    ),
  };
}

export function initQueryClusteringPage(container: HTMLElement): void {
  injectAppStyles();
  container.innerHTML = renderPageShell();

  const state = {
    session: loadQueryClusteringSession(),
    filter: { ...EMPTY_ASSIGNMENT_FILTER } as AssignmentFilter,
    uploadErrors: [] as string[],
    draggedPhrase: null as string | null,
    isProcessing: false,
    processingLabel: null as string | null,
  };

  const elements = collectElements(container);
  let recomputeTimer: ReturnType<typeof setTimeout> | null = null;
  let recomputeGeneration = 0;
  let persistTimer: ReturnType<typeof setTimeout> | null = null;

  const flushPersist = (): void => {
    try {
      saveQueryClusteringSession(state.session);
    } catch {
      state.uploadErrors = [
        ...state.uploadErrors,
        "Не удалось сохранить сессию в браузере (превышен лимит localStorage).",
      ];
      runtime.renderUploadPanel();
    }
  };

  const runtime: QueryClusteringPageRuntime = {
    get session() {
      return state.session;
    },
    set session(value) {
      state.session = value;
    },
    get filter() {
      return state.filter;
    },
    set filter(value) {
      state.filter = value;
    },
    get uploadErrors() {
      return state.uploadErrors;
    },
    set uploadErrors(value) {
      state.uploadErrors = value;
    },
    get draggedPhrase() {
      return state.draggedPhrase;
    },
    set draggedPhrase(value) {
      state.draggedPhrase = value;
    },
    elements,
    persist: () => {
      if (persistTimer !== null) {
        clearTimeout(persistTimer);
      }
      persistTimer = setTimeout(() => {
        persistTimer = null;
        flushPersist();
      }, 400);
    },
    persistNow: () => {
      if (persistTimer !== null) {
        clearTimeout(persistTimer);
        persistTimer = null;
      }
      flushPersist();
    },
    recomputeAssignments: () => {
      const result = assignPhrasesToClusters(state.session.phrases, state.session.clusters, {
        dedupeMode: "sum",
        minusWords: state.session.minusWords,
        weakScoreThreshold: state.session.weakScoreThreshold,
      });
      state.session.assignments = result.assignments;
      state.session.summaries = result.summaries;
      state.session.filteredByMinusWords = result.filteredByMinusWords;
      runtime.persist();
    },
    scheduleRecompute: () => {
      if (recomputeTimer !== null) {
        clearTimeout(recomputeTimer);
      }

      const generation = recomputeGeneration + 1;
      recomputeGeneration = generation;
      runtime.setPageBusy(true);

      recomputeTimer = setTimeout(() => {
        recomputeTimer = null;

        void assignPhrasesToClustersAsync(
          state.session.phrases,
          state.session.clusters,
          {
            dedupeMode: "sum",
            minusWords: state.session.minusWords,
            weakScoreThreshold: state.session.weakScoreThreshold,
          },
          (processed, total) => {
            if (generation !== recomputeGeneration) {
              return;
            }
            state.processingLabel = `Распределение: ${processed.toLocaleString("ru-RU")} / ${total.toLocaleString("ru-RU")}`;
            runtime.renderUploadPanel();
          },
        ).then((result) => {
          if (generation !== recomputeGeneration) {
            return;
          }

          state.session.assignments = result.assignments;
          state.session.summaries = result.summaries;
          state.session.filteredByMinusWords = result.filteredByMinusWords;
          state.processingLabel = null;
          runtime.renderUploadPanel();
          runtime.renderSummaryPanel();
          runtime.renderResults();
          runtime.persistNow();
          runtime.setPageBusy(false);
        }).catch(() => {
          if (generation !== recomputeGeneration) {
            return;
          }

          state.uploadErrors = [
            ...state.uploadErrors,
            "Не удалось распределить фразы по кластерам.",
          ];
          state.processingLabel = null;
          runtime.renderUploadPanel();
          runtime.setPageBusy(false);
        });
      }, 0);
    },
    setPageBusy: (busy: boolean) => {
      state.isProcessing = busy;
      if (!busy) {
        state.processingLabel = null;
      }
      if (elements.addClusterBtn) {
        elements.addClusterBtn.disabled = busy;
      }
      if (elements.uploadInput) {
        elements.uploadInput.disabled = busy;
      }
      runtime.renderUploadPanel();
    },
    updateExportButtons: () => {
      const hasAssignments = state.session.assignments.length > 0;
      const hasSheetUrl = state.session.sheetUrl.trim() !== "";
      if (elements.exportXlsxBtn) {
        elements.exportXlsxBtn.disabled = !hasAssignments;
      }
      if (elements.exportCsvBtn) {
        elements.exportCsvBtn.disabled = !hasAssignments;
      }
      if (elements.transferClusterMetaBtn) {
        elements.transferClusterMetaBtn.disabled = !hasAssignments || !hasSheetUrl;
      }
      if (elements.exportTemplateBtn) {
        elements.exportTemplateBtn.disabled = state.session.clusters.length === 0;
      }
    },
    renderUploadPanel: () => {
      if (elements.phraseCountEl) {
        let phraseCountText = renderPhraseCount(state.session.phrases.length);
        if (state.processingLabel) {
          phraseCountText += ` · ${state.processingLabel}`;
        } else if (state.isProcessing) {
          phraseCountText += " · Обработка…";
        }
        elements.phraseCountEl.textContent = phraseCountText;
      }

      if (elements.uploadErrorsEl) {
        const html = renderUploadErrors(state.uploadErrors);
        elements.uploadErrorsEl.innerHTML = html;
        elements.uploadErrorsEl.hidden = state.uploadErrors.length === 0;
      }
    },
    renderClustersPanel: () => {
      if (elements.clustersEl) {
        elements.clustersEl.innerHTML = renderClustersEditor(
          state.session.clusters,
          state.session.clusterUrls,
        );
      }

      if (elements.filterClusterEl) {
        const current = elements.filterClusterEl.value;
        elements.filterClusterEl.innerHTML = renderFilterClusterOptions(state.session.clusters);
        elements.filterClusterEl.value = state.session.clusters.some((item) => item.id === current)
          ? current
          : "all";
        state.filter.clusterId = elements.filterClusterEl.value as AssignmentFilter["clusterId"];
      }

      runtime.updateExportButtons();
    },
    renderSummaryPanel: () => {
      if (!elements.summaryEl) {
        return;
      }

      const hasData = state.session.assignments.length > 0;
      elements.summaryEl.hidden = !hasData;
      if (hasData) {
        elements.summaryEl.innerHTML = renderSummary(
          state.session.summaries,
          state.session.phrases.length,
          state.session.filteredByMinusWords,
        );
      }
    },
    renderResults: () => {
      const visibleAssignments = filterAssignments(state.session.assignments, state.filter);
      if (elements.resultsTableEl) {
        elements.resultsTableEl.innerHTML = renderAssignmentsTable(
          visibleAssignments,
          state.session.clusters,
        );
      }
      runtime.updateExportButtons();
    },
    renderAll: () => {
      if (elements.minusWordsEl) {
        elements.minusWordsEl.value = state.session.minusWords.join("\n");
      }
      if (elements.sheetUrlEl) {
        elements.sheetUrlEl.value = state.session.sheetUrl;
      }
      if (elements.weakThresholdEl) {
        elements.weakThresholdEl.value = String(state.session.weakScoreThreshold);
      }
      if (elements.includeClusterSheetsEl) {
        elements.includeClusterSheetsEl.checked = state.session.includeClusterSheets;
      }

      runtime.renderUploadPanel();
      runtime.renderClustersPanel();
      runtime.renderSummaryPanel();

      if (elements.filterTextEl) {
        elements.filterTextEl.value = state.filter.text;
      }
      if (elements.filterWeakEl) {
        elements.filterWeakEl.checked = state.filter.weakOnly;
      }

      runtime.renderResults();
    },
  };

  wireQueryClusteringEvents(runtime);
  wireClusteringBindings(runtime);

  runtime.renderUploadPanel();
  if (elements.minusWordsEl) {
    elements.minusWordsEl.value = state.session.minusWords.join("\n");
  }
  if (elements.sheetUrlEl) {
    elements.sheetUrlEl.value = state.session.sheetUrl;
  }
  if (elements.weakThresholdEl) {
    elements.weakThresholdEl.value = String(state.session.weakScoreThreshold);
  }
  if (elements.includeClusterSheetsEl) {
    elements.includeClusterSheetsEl.checked = state.session.includeClusterSheets;
  }
  runtime.renderClustersPanel();

  const shouldDeferHeavyRender =
    state.session.assignments.length > 500 || state.session.phrases.length > 2_000;

  if (shouldDeferHeavyRender) {
    runtime.setPageBusy(true);
    setTimeout(() => {
      try {
        runtime.renderSummaryPanel();
        runtime.renderResults();
        if (elements.filterTextEl) {
          elements.filterTextEl.value = state.filter.text;
        }
        if (elements.filterWeakEl) {
          elements.filterWeakEl.checked = state.filter.weakOnly;
        }
      } finally {
        runtime.setPageBusy(false);
      }
    }, 0);
  } else {
    runtime.renderSummaryPanel();
    if (elements.filterTextEl) {
      elements.filterTextEl.value = state.filter.text;
    }
    if (elements.filterWeakEl) {
      elements.filterWeakEl.checked = state.filter.weakOnly;
    }
    runtime.renderResults();
  }
}
