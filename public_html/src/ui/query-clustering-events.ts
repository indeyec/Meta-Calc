import { buildClusterMetaReportPath } from "../api/cluster-meta-client";
import { exportClusterTemplate, importClusterTemplate } from "../core/query-clustering/cluster-template";
import { exportClusteringSheetCsv } from "../core/query-clustering/export-sheet-csv";
import { exportClusteringXlsx } from "../core/query-clustering/export-xlsx";
import { parsePhrasesCsv } from "../core/query-clustering/parse-csv";
import type { QueryCluster } from "../../shared/query-clustering/types";
import {
  EMPTY_ASSIGNMENT_FILTER,
  type AssignmentFilter,
} from "./query-clustering-filter";
import {
  downloadBlob,
  downloadText,
  nextClusterId,
} from "./query-clustering-helpers";
import { parseMinusWordsInput } from "./query-clustering-render";
import type { QueryClusteringPageRuntime } from "./query-clustering-page-runtime";
import {
  clearQueryClusteringSession,
  createEmptySession,
} from "./query-clustering-session";

export function wireQueryClusteringEvents(runtime: QueryClusteringPageRuntime): void {
  const {
    uploadInput,
    minusWordsEl,
    sheetUrlEl,
    weakThresholdEl,
    includeClusterSheetsEl,
    addClusterBtn,
    filterTextEl,
    filterClusterEl,
    filterWeakEl,
    exportXlsxBtn,
    exportCsvBtn,
    transferClusterMetaBtn,
    exportTemplateBtn,
    importTemplateInput,
    clearSessionBtn,
    backBtn,
  } = runtime.elements;

  uploadInput?.addEventListener("change", async () => {
    const files = uploadInput.files;
    if (!files || files.length === 0) {
      return;
    }

    runtime.setPageBusy(true);
    runtime.uploadErrors = [];
    const imported = [...runtime.session.phrases];

    try {
      for (const file of Array.from(files)) {
        const text = await file.text();
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 0);
        });
        const result = parsePhrasesCsv(text, {
          sourceName: file.name,
          minusWords: runtime.session.minusWords,
        });
        runtime.uploadErrors.push(...result.errors);
        if (result.filteredByMinusWords > 0) {
          runtime.uploadErrors.push(
            `${file.name}: отфильтровано минус-фразами — ${result.filteredByMinusWords}`,
          );
        }
        imported.push(...result.rows);
        runtime.session.phrases = imported;
        runtime.renderUploadPanel();
      }

      runtime.session.phrases = imported;
      uploadInput.value = "";
      runtime.renderUploadPanel();
      runtime.persist();

      if (runtime.session.clusters.length > 0) {
        runtime.scheduleRecompute();
        return;
      }

      runtime.renderResults();
      runtime.persistNow();
      runtime.setPageBusy(false);
    } catch {
      runtime.uploadErrors.push("Не удалось обработать загруженный файл.");
      runtime.renderUploadPanel();
      runtime.setPageBusy(false);
    }
  });

  minusWordsEl?.addEventListener("change", () => {
    runtime.session.minusWords = parseMinusWordsInput(minusWordsEl.value);
    runtime.persist();
    if (runtime.session.phrases.length === 0 || runtime.session.clusters.length === 0) {
      return;
    }
    runtime.scheduleRecompute();
  });

  sheetUrlEl?.addEventListener("change", () => {
    runtime.session.sheetUrl = sheetUrlEl.value.trim();
    runtime.persist();
    runtime.updateExportButtons();
  });

  weakThresholdEl?.addEventListener("change", () => {
    const value = Number.parseInt(weakThresholdEl.value, 10);
    runtime.session.weakScoreThreshold = Number.isNaN(value) ? 35 : value;
    runtime.persist();
    if (runtime.session.phrases.length === 0 || runtime.session.clusters.length === 0) {
      return;
    }
    runtime.scheduleRecompute();
  });

  includeClusterSheetsEl?.addEventListener("change", () => {
    runtime.session.includeClusterSheets = includeClusterSheetsEl.checked;
    runtime.persist();
  });

  addClusterBtn?.addEventListener("click", () => {
    const id = nextClusterId(runtime.session.clusters);
    const cluster: QueryCluster = {
      id,
      name: `Кластер ${runtime.session.clusters.length + 1}`,
      seeds: [],
    };
    runtime.session.clusters.push(cluster);
    runtime.persist();
    runtime.renderClustersPanel();

    if (runtime.session.phrases.length === 0) {
      return;
    }

    runtime.scheduleRecompute();
  });

  filterTextEl?.addEventListener("input", () => {
    runtime.filter.text = filterTextEl.value;
    runtime.renderResults();
  });

  filterClusterEl?.addEventListener("change", () => {
    runtime.filter.clusterId = filterClusterEl.value as AssignmentFilter["clusterId"];
    runtime.renderResults();
  });

  filterWeakEl?.addEventListener("change", () => {
    runtime.filter.weakOnly = filterWeakEl.checked;
    runtime.renderResults();
  });

  exportXlsxBtn?.addEventListener("click", () => {
    const buffer = exportClusteringXlsx(
      runtime.session.assignments,
      runtime.session.summaries,
      {
        includeClusterSheets: runtime.session.includeClusterSheets,
      },
    );
    downloadBlob(
      new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      "query-clustering.xlsx",
    );
  });

  exportCsvBtn?.addEventListener("click", () => {
    const csv = exportClusteringSheetCsv(
      runtime.session.assignments,
      runtime.session.summaries,
      runtime.session.clusters,
      { clusterUrls: runtime.session.clusterUrls },
    );
    downloadText(csv, "query-clustering-cluster-meta.csv", "text/csv;charset=utf-8");
  });

  transferClusterMetaBtn?.addEventListener("click", () => {
    const sheetUrl = runtime.session.sheetUrl.trim();
    if (!sheetUrl || runtime.session.assignments.length === 0) {
      return;
    }

    const csv = exportClusteringSheetCsv(
      runtime.session.assignments,
      runtime.session.summaries,
      runtime.session.clusters,
      { clusterUrls: runtime.session.clusterUrls },
    );
    downloadText(csv, "query-clustering-cluster-meta.csv", "text/csv;charset=utf-8");
    window.location.assign(buildClusterMetaReportPath(sheetUrl));
  });

  exportTemplateBtn?.addEventListener("click", () => {
    const json = exportClusterTemplate(runtime.session.clusters);
    downloadText(json, "query-clusters-template.json", "application/json;charset=utf-8");
  });

  importTemplateInput?.addEventListener("change", async () => {
    const file = importTemplateInput.files?.[0];
    if (!file) {
      return;
    }

    const text = await file.text();
    const result = importClusterTemplate(text);
    runtime.uploadErrors = result.errors;

    if (result.clusters.length > 0) {
      runtime.session.clusters = result.clusters;
      runtime.session.clusterUrls = {};
      runtime.persist();
      runtime.renderClustersPanel();
      if (runtime.session.phrases.length > 0) {
        runtime.scheduleRecompute();
        return;
      }
    }

    importTemplateInput.value = "";
    runtime.renderUploadPanel();
    runtime.renderResults();
  });

  clearSessionBtn?.addEventListener("click", () => {
    runtime.session = createEmptySession();
    runtime.filter = { ...EMPTY_ASSIGNMENT_FILTER };
    runtime.uploadErrors = [];
    clearQueryClusteringSession();
    runtime.renderAll();
  });

  backBtn?.addEventListener("click", () => {
    window.location.assign("/");
  });
}
