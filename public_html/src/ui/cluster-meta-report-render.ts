import type { ClusterMetaAuditResult, ClusterMetaProgress } from "../../shared/cluster-meta/types";
import { renderClusterAuditBlock } from "./page-audit-render";

export const CLUSTER_URL_MATCH_PHRASE_LIMIT = 20;

export const CLUSTER_META_REPORT_SELECTORS = {
  root: '[data-testid="cluster-meta-report-page"]',
  subtitle: '[data-testid="cluster-meta-report-subtitle"]',
  progress: '[data-testid="cluster-meta-report-progress"]',
  progressStatus: '[data-testid="cluster-meta-report-progress-status"]',
  error: '[data-testid="cluster-meta-report-error"]',
  empty: '[data-testid="cluster-meta-report-empty"]',
  summary: '[data-testid="cluster-meta-report-summary"]',
  suggestions: '[data-testid="cluster-meta-report-suggestions"]',
  clusters: '[data-testid="cluster-meta-report-clusters"]',
  backBtn: '[data-testid="cluster-meta-report-back-btn"]',
  emptyHomeBtn: '[data-testid="cluster-meta-report-empty-home-btn"]',
  errorHomeBtn: '[data-testid="cluster-meta-report-error-home-btn"]',
} as const;

export const PROGRESS_STEPS = [
  "Загрузка таблицы",
  "Анализ страниц с URL",
  "Подбор URL",
  "Формирование отчёта",
] as const;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function resolveSubtitle(siteUrl: string | null): string {
  if (siteUrl) {
    return `Отчёт по сайту: ${escapeHtml(siteUrl)}`;
  }
  return "Отчёт по Google Таблице";
}

export function stepIndexFromMessage(message: string): number {
  const lower = message.toLowerCase();
  if (lower.includes("форм")) {
    return 3;
  }
  if (lower.includes("подбор") || lower.includes("обход")) {
    return 2;
  }
  if (lower.includes("анализ") || lower.includes("загрузка страниц")) {
    return 1;
  }
  return 0;
}

export function formatProgressStatus(progress: ClusterMetaProgress): string {
  const parts: string[] = [];

  if (progress.pagesTotal !== undefined && progress.pagesTotal > 0) {
    parts.push(
      `в анализе ${progress.pagesAnalyzed ?? 0} из ${progress.pagesTotal} страниц`,
    );
  }

  if (progress.clustersTotal !== undefined && progress.clustersTotal > 0) {
    parts.push(
      `кластеры соотнесены ${progress.clustersMatched ?? 0} из ${progress.clustersTotal}`,
    );
  }

  if (parts.length > 0) {
    return parts.join(". ");
  }

  return progress.message;
}

type ClusterMatchRow = {
  clusterName: string;
  url: string;
  sortScore: number;
  topPhrases: ClusterMetaAuditResult["clusterAudits"][number]["topPhrases"];
  audit?: ClusterMetaAuditResult["clusterAudits"][number]["audit"];
  matchedPhrasesCount?: number;
  isSuggested: boolean;
};

function buildSortedMatchRows(result: ClusterMetaAuditResult): ClusterMatchRow[] {
  const rows: ClusterMatchRow[] = [];

  for (const entry of result.clusterAudits) {
    rows.push({
      clusterName: entry.clusterName,
      url: entry.url,
      topPhrases: entry.topPhrases,
      audit: entry.audit,
      sortScore: entry.audit.quality.score,
      isSuggested: false,
    });
  }

  for (const suggestion of result.urlSuggestions) {
    rows.push({
      clusterName: suggestion.clusterName,
      url: suggestion.suggestedUrl,
      topPhrases: [],
      sortScore: Math.min(
        100,
        (suggestion.matchedPhrasesCount / CLUSTER_URL_MATCH_PHRASE_LIMIT) * 100,
      ),
      matchedPhrasesCount: suggestion.matchedPhrasesCount,
      isSuggested: true,
    });
  }

  return rows.sort((left, right) => right.sortScore - left.sortScore);
}

function renderSuggestedClusterCard(row: ClusterMatchRow): string {
  return `
    <article class="cluster-meta-report__cluster card">
      <header class="cluster-meta-report__cluster-head">
        <h2 class="cluster-meta-report__cluster-title">${escapeHtml(row.clusterName)}</h2>
        <a class="cluster-meta-report__cluster-url" href="${escapeHtml(row.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(row.url)}</a>
      </header>
      <p class="cluster-meta-report__section-intro">
        URL подобран автоматически (не указан в таблице).
        Соотнесено фраз: ${row.matchedPhrasesCount ?? 0}.
      </p>
    </article>
  `;
}

export function renderProgressSteps(activeIndex: number): string {
  return PROGRESS_STEPS.map((label, index) => {
    const state =
      index < activeIndex ? "done" : index === activeIndex ? "active" : "pending";
    return `
      <li class="cluster-meta-report__step cluster-meta-report__step--${state}" data-step="${index}">
        <span class="cluster-meta-report__step-index">${index + 1}</span>
        <span class="cluster-meta-report__step-label">${label}</span>
      </li>
    `;
  }).join("");
}

function renderSummary(result: ClusterMetaAuditResult): string {
  const { summary } = result;
  return `
    <div class="cluster-meta-report__summary-grid">
      <div class="cluster-meta-report__summary-item">
        <span class="cluster-meta-report__summary-value">${summary.totalClusters}</span>
        <span class="cluster-meta-report__summary-label">Кластеров</span>
      </div>
      <div class="cluster-meta-report__summary-item cluster-meta-report__summary-item--with-url">
        <span class="cluster-meta-report__summary-value">${summary.withUrl}</span>
        <span class="cluster-meta-report__summary-label">С URL</span>
      </div>
      <div class="cluster-meta-report__summary-item cluster-meta-report__summary-item--without-url">
        <span class="cluster-meta-report__summary-value">${summary.withoutUrl}</span>
        <span class="cluster-meta-report__summary-label">Без URL</span>
      </div>
      <div class="cluster-meta-report__summary-item cluster-meta-report__summary-item--audited">
        <span class="cluster-meta-report__summary-value">${summary.auditedCount}</span>
        <span class="cluster-meta-report__summary-label">Проаудировано</span>
      </div>
    </div>
    <p class="cluster-meta-report__meta">
      Сайт: ${escapeHtml(result.siteUrl)} · Проверено: ${new Date(result.checkedAt).toLocaleString("ru-RU")}
    </p>
  `;
}

function renderUnmatchedSection(result: ClusterMetaAuditResult): string {
  const unmatchedClusters = result.unmatchedClusters ?? [];
  const unmatchedPages = result.unmatchedPages ?? [];

  if (unmatchedClusters.length === 0 && unmatchedPages.length === 0) {
    return "";
  }

  const clusterRows =
    unmatchedClusters.length > 0
      ? unmatchedClusters
          .map(
            (cluster) => `
              <tr>
                <td>${escapeHtml(cluster.clusterName)}</td>
              </tr>
            `,
          )
          .join("")
      : `<tr><td class="cluster-meta-report__table-empty">—</td></tr>`;

  const pageRows =
    unmatchedPages.length > 0
      ? unmatchedPages
          .map(
            (page) => `
              <tr>
                <td>
                  <a class="cluster-meta-report__cluster-url" href="${escapeHtml(page.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(page.url)}</a>
                  ${page.title ? `<span class="cluster-meta-report__page-title">${escapeHtml(page.title)}</span>` : ""}
                </td>
              </tr>
            `,
          )
          .join("")
      : `<tr><td class="cluster-meta-report__table-empty">—</td></tr>`;

  return `
    <section class="cluster-meta-report__unmatched" data-testid="cluster-meta-report-unmatched">
      <header class="cluster-meta-report__section-head">
        <h3 class="cluster-meta-report__unmatched-title">Без соответствия</h3>
        <span class="cluster-meta-report__section-count">${unmatchedPages.length + unmatchedClusters.length}</span>
      </header>
      <p class="cluster-meta-report__section-intro">
        Страницы сайта и кластеры из таблицы, для которых не найдена пара.
      </p>
      <div class="cluster-meta-report__unmatched-grid">
        <div class="cluster-meta-report__unmatched-col">
          <h4 class="cluster-meta-report__unmatched-col-title">Страницы</h4>
          <div class="cluster-meta-report__table-wrap">
            <table class="cluster-meta-report__table">
              <thead>
                <tr>
                  <th scope="col">URL</th>
                </tr>
              </thead>
              <tbody>${pageRows}</tbody>
            </table>
          </div>
        </div>
        <div class="cluster-meta-report__unmatched-col">
          <h4 class="cluster-meta-report__unmatched-col-title">Кластеры</h4>
          <div class="cluster-meta-report__table-wrap">
            <table class="cluster-meta-report__table">
              <thead>
                <tr>
                  <th scope="col">Название</th>
                </tr>
              </thead>
              <tbody>${clusterRows}</tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderClusters(result: ClusterMetaAuditResult): string {
  const rows = buildSortedMatchRows(result);

  if (rows.length === 0) {
    const unmatched = renderUnmatchedSection(result);
    return `
      <section class="cluster-meta-report__clusters-section">
        <header class="cluster-meta-report__section-head">
          <h2 class="cluster-meta-report__section-title">Сопоставление кластеров со страницами</h2>
          <span class="cluster-meta-report__section-count">0</span>
        </header>
        <p class="cluster-meta-report__empty">Нет сопоставленных кластеров и страниц.</p>
        ${unmatched}
      </section>
    `;
  }

  const cards = rows
    .map((row) => {
      if (row.audit) {
        return renderClusterAuditBlock(
          row.clusterName,
          row.url,
          row.topPhrases,
          row.audit,
        );
      }
      return renderSuggestedClusterCard(row);
    })
    .join("");

  return `
    <section class="cluster-meta-report__clusters-section">
      <header class="cluster-meta-report__section-head">
        <h2 class="cluster-meta-report__section-title">Сопоставление кластеров со страницами</h2>
        <span class="cluster-meta-report__section-count">${rows.length}</span>
      </header>
      <p class="cluster-meta-report__section-intro">
        Страницы отсортированы от наиболее заполненной meta до наименее подходящей.
      </p>
      <div class="cluster-meta-report__cluster-list">${cards}</div>
      ${renderUnmatchedSection(result)}
    </section>
  `;
}

export function renderReport(container: HTMLElement, result: ClusterMetaAuditResult): void {
  const subtitleEl = container.querySelector<HTMLElement>(
    CLUSTER_META_REPORT_SELECTORS.subtitle,
  );
  const summaryEl = container.querySelector<HTMLElement>(
    CLUSTER_META_REPORT_SELECTORS.summary,
  );
  const suggestionsEl = container.querySelector<HTMLElement>(
    CLUSTER_META_REPORT_SELECTORS.suggestions,
  );
  const clustersEl = container.querySelector<HTMLElement>(
    CLUSTER_META_REPORT_SELECTORS.clusters,
  );

  if (subtitleEl) {
    subtitleEl.textContent = `Отчёт по сайту: ${result.siteUrl}`;
  }
  if (summaryEl) {
    summaryEl.innerHTML = renderSummary(result);
    summaryEl.hidden = false;
  }
  if (suggestionsEl) {
    suggestionsEl.innerHTML = "";
    suggestionsEl.hidden = true;
  }
  if (clustersEl) {
    clustersEl.innerHTML = renderClusters(result);
    clustersEl.hidden = false;
  }
}
