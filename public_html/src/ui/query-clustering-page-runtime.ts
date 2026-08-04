import type { AssignmentFilter } from "./query-clustering-filter";
import type { QueryClusteringSession } from "./query-clustering-session";

export interface QueryClusteringPageElements {
  uploadInput: HTMLInputElement | null;
  uploadErrorsEl: HTMLElement | null;
  phraseCountEl: HTMLElement | null;
  minusWordsEl: HTMLTextAreaElement | null;
  sheetUrlEl: HTMLInputElement | null;
  weakThresholdEl: HTMLInputElement | null;
  includeClusterSheetsEl: HTMLInputElement | null;
  clustersEl: HTMLElement | null;
  addClusterBtn: HTMLButtonElement | null;
  summaryEl: HTMLElement | null;
  filterTextEl: HTMLInputElement | null;
  filterClusterEl: HTMLSelectElement | null;
  filterWeakEl: HTMLInputElement | null;
  resultsTableEl: HTMLElement | null;
  exportXlsxBtn: HTMLButtonElement | null;
  exportCsvBtn: HTMLButtonElement | null;
  transferClusterMetaBtn: HTMLButtonElement | null;
  exportTemplateBtn: HTMLButtonElement | null;
  importTemplateInput: HTMLInputElement | null;
  clearSessionBtn: HTMLButtonElement | null;
  backBtn: HTMLButtonElement | null;
}

export interface QueryClusteringPageRuntime {
  session: QueryClusteringSession;
  filter: AssignmentFilter;
  uploadErrors: string[];
  draggedPhrase: string | null;
  elements: QueryClusteringPageElements;
  persist: () => void;
  persistNow: () => void;
  recomputeAssignments: () => void;
  scheduleRecompute: () => void;
  updateExportButtons: () => void;
  renderUploadPanel: () => void;
  renderClustersPanel: () => void;
  renderSummaryPanel: () => void;
  renderResults: () => void;
  renderAll: () => void;
  setPageBusy: (busy: boolean) => void;
}
