import type { Intent } from "../core/intent";
import type {
  ClusterSummary,
  PhraseAssignment,
  QueryCluster,
} from "../../shared/query-clustering/types";

export const QUERY_CLUSTERING_SELECTORS = {
  root: '[data-testid="query-clustering-page"]',
  uploadInput: '[data-testid="query-clustering-upload"]',
  uploadErrors: '[data-testid="query-clustering-upload-errors"]',
  phraseCount: '[data-testid="query-clustering-phrase-count"]',
  minusWords: '[data-testid="query-clustering-minus-words"]',
  sheetUrl: '[data-testid="query-clustering-sheet-url"]',
  weakThreshold: '[data-testid="query-clustering-weak-threshold"]',
  includeClusterSheets: '[data-testid="query-clustering-include-cluster-sheets"]',
  clusters: '[data-testid="query-clustering-clusters"]',
  addClusterBtn: '[data-testid="query-clustering-add-cluster-btn"]',
  summary: '[data-testid="query-clustering-summary"]',
  filterText: '[data-testid="query-clustering-filter-text"]',
  filterCluster: '[data-testid="query-clustering-filter-cluster"]',
  filterWeak: '[data-testid="query-clustering-filter-weak"]',
  resultsTable: '[data-testid="query-clustering-results-table"]',
  exportXlsxBtn: '[data-testid="query-clustering-export-xlsx-btn"]',
  exportCsvBtn: '[data-testid="query-clustering-export-csv-btn"]',
  transferClusterMetaBtn: '[data-testid="query-clustering-transfer-cluster-meta-btn"]',
  exportTemplateBtn: '[data-testid="query-clustering-export-template-btn"]',
  importTemplateInput: '[data-testid="query-clustering-import-template"]',
  clearSessionBtn: '[data-testid="query-clustering-clear-session-btn"]',
  backBtn: '[data-testid="query-clustering-back-btn"]',
} as const;

const INTENT_LABELS: Record<Intent, string> = {
  commercial: "Коммерческий",
  informational: "Информационный",
  navigational: "Навигационный",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatFrequency(value: number | null): string {
  if (value === null) {
    return "—";
  }
  return value.toLocaleString("ru-RU");
}

export function renderClusterEditor(
  cluster: QueryCluster,
  clusterUrl: string,
): string {
  const seeds = cluster.seeds.join("\n");

  return `
    <article class="query-clustering__cluster" data-cluster-id="${escapeHtml(cluster.id)}">
      <div class="query-clustering__cluster-head">
        <input
          type="text"
          class="field"
          value="${escapeHtml(cluster.name)}"
          placeholder="Название кластера"
          data-field="name"
          aria-label="Название кластера"
        />
        <button type="button" class="btn btn--ghost btn--sm" data-action="remove-cluster" aria-label="Удалить кластер">Удалить</button>
      </div>
      <label class="field-label">
        <span class="field-label__text">Seed-фразы (по одной на строку)</span>
        <textarea class="field field--textarea" rows="3" data-field="seeds" placeholder="купить диван">${escapeHtml(seeds)}</textarea>
      </label>
      <label class="field-label">
        <span class="field-label__text">URL кластера (для cluster-meta)</span>
        <input
          type="url"
          class="field"
          value="${escapeHtml(clusterUrl)}"
          placeholder="https://example.com/catalog/divany"
          data-field="url"
        />
      </label>
      <div class="query-clustering__dropzone" data-dropzone-for="${escapeHtml(cluster.id)}">
        Перетащите сюда фразу для переназначения
      </div>
    </article>
  `;
}

export function renderClustersEditor(
  clusters: QueryCluster[],
  clusterUrls: Record<string, string>,
): string {
  if (clusters.length === 0) {
    return '<p class="query-clustering__empty">Добавьте кластер с Seed-фразами (seed keywords) в SEO — это базовые, широкие ключевые слова или словосочетания (обычно из 1–2 слов), которые отражают основную тему вашего бизнеса.</p>';
  }

  return clusters
    .map((cluster) => renderClusterEditor(cluster, clusterUrls[cluster.id] ?? ""))
    .join("");
}

export function renderSummary(
  summaries: ClusterSummary[],
  phraseCount: number,
  filteredByMinusWords: number,
): string {
  const totalPhrases = summaries.reduce((sum, item) => sum + item.phraseCount, 0);
  const totalFrequency = summaries.reduce((sum, item) => sum + item.totalFrequency, 0);

  const cards = summaries
    .map(
      (summary) => `
        <div class="query-clustering__summary-card" data-summary-cluster="${escapeHtml(summary.clusterId)}">
          <span class="query-clustering__summary-value">${summary.phraseCount}</span>
          <span class="query-clustering__summary-label">${escapeHtml(summary.clusterName)}</span>
          <span class="query-clustering__summary-freq">Σ ${formatFrequency(summary.totalFrequency)}</span>
        </div>
      `,
    )
    .join("");

  return `
    <header class="query-clustering__panel-head">
      <h2 class="query-clustering__panel-title">Сводка</h2>
    </header>
    <div class="query-clustering__summary-grid">${cards}</div>
    <p class="query-clustering__meta">
      Загружено: ${phraseCount} · Распределено: ${totalPhrases} · Сумма частотности: ${formatFrequency(totalFrequency)}
      ${filteredByMinusWords > 0 ? ` · Отфильтровано минус-словами: ${filteredByMinusWords}` : ""}
    </p>
  `;
}

export const MAX_ASSIGNMENTS_TABLE_ROWS = 500;

export function renderAssignmentsTable(
  assignments: PhraseAssignment[],
  clusters: QueryCluster[],
): string {
  if (assignments.length === 0) {
    return '<p class="query-clustering__empty">Загрузите CSV и добавьте кластеры, чтобы увидеть распределение.</p>';
  }

  const visibleAssignments = assignments.slice(0, MAX_ASSIGNMENTS_TABLE_ROWS);
  const truncated = assignments.length > visibleAssignments.length;
  const clusterOptionEntries = clusters.map((cluster) => ({
    id: cluster.id,
    label: escapeHtml(cluster.name),
  }));
  const buildClusterOptions = (selectedClusterId: string): string =>
    clusterOptionEntries
      .map(
        (cluster) =>
          `<option value="${cluster.id}"${cluster.id === selectedClusterId ? " selected" : ""}>${cluster.label}</option>`,
      )
      .join("");

  const rows = visibleAssignments
    .map((assignment) => {
      const weakClass = assignment.isWeakMatch ? " query-clustering__row--weak" : "";
      const clusterOptions = buildClusterOptions(assignment.clusterId);

      return `
        <tr class="query-clustering__row${weakClass}" draggable="true" data-phrase="${escapeHtml(assignment.phrase)}">
          <td>${escapeHtml(assignment.phrase)}</td>
          <td>${formatFrequency(assignment.frequency)}</td>
          <td>
            <select class="field field--compact" data-reassign-for="${escapeHtml(assignment.phrase)}">
              ${clusterOptions}
            </select>
          </td>
          <td>${assignment.score}</td>
          <td>${INTENT_LABELS[assignment.intent]}</td>
          <td>${escapeHtml(assignment.source)}</td>
          <td>${assignment.matchedSeed ? escapeHtml(assignment.matchedSeed) : "—"}</td>
        </tr>
      `;
    })
    .join("");

  const truncationNote = truncated
    ? `<p class="query-clustering__meta query-clustering__meta--warn">Показаны первые ${visibleAssignments.length.toLocaleString("ru-RU")} из ${assignments.length.toLocaleString("ru-RU")}. Уточните фильтр, чтобы сузить список.</p>`
    : "";

  return `
    <table class="query-clustering__table">
      <thead>
        <tr>
          <th>Запрос</th>
          <th>Частотность</th>
          <th>Кластер</th>
          <th>Score</th>
          <th>Интент</th>
          <th>Источник</th>
          <th>Seed</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="query-clustering__meta">Показано: ${visibleAssignments.length.toLocaleString("ru-RU")}</p>
    ${truncationNote}
  `;
}

export function renderUploadErrors(errors: string[]): string {
  if (errors.length === 0) {
    return "";
  }

  const items = errors.map((error) => `<li>${escapeHtml(error)}</li>`).join("");
  return `<ul class="query-clustering__error-list">${items}</ul>`;
}

export function renderPhraseCount(count: number): string {
  return `Загружено фраз: ${count.toLocaleString("ru-RU")}`;
}

export function renderFilterClusterOptions(clusters: QueryCluster[]): string {
  const options = clusters
    .map(
      (cluster) =>
        `<option value="${escapeHtml(cluster.id)}">${escapeHtml(cluster.name)}</option>`,
    )
    .join("");

  return `<option value="all">Все</option>${options}`;
}

export function parseMinusWordsInput(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseSeedsInput(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

