import type { SeoPipelineClusterInput } from "../../shared/seo-pipeline/types";
import { renderPageShell as renderAppPageShell } from "./page-shell";

export const SEO_PIPELINE_SELECTORS = {
  root: '[data-testid="seo-pipeline-page"]',
  subtitle: '[data-testid="seo-pipeline-subtitle"]',
  steps: '[data-testid="seo-pipeline-steps"]',
  progress: '[data-testid="seo-pipeline-progress"]',
  progressStatus: '[data-testid="seo-pipeline-progress-status"]',
  error: '[data-testid="seo-pipeline-error"]',
  stepPanel: '[data-testid="seo-pipeline-step-panel"]',
  siteUrl: '[data-testid="seo-pipeline-site-url"]',
  clustersPreview: '[data-testid="seo-pipeline-clusters-preview"]',
  importClusteringBtn: '[data-testid="seo-pipeline-import-clustering-btn"]',
  runBtn: '[data-testid="seo-pipeline-run-btn"]',
  backBtn: '[data-testid="seo-pipeline-back-btn"]',
  prevStepBtn: '[data-testid="seo-pipeline-prev-step-btn"]',
  nextStepBtn: '[data-testid="seo-pipeline-next-step-btn"]',
  metaResults: '[data-testid="seo-pipeline-meta-results"]',
  gapResults: '[data-testid="seo-pipeline-gap-results"]',
  briefResults: '[data-testid="seo-pipeline-brief-results"]',
  exportXlsxBtn: '[data-testid="seo-pipeline-export-xlsx-btn"]',
  exportPdfBtn: '[data-testid="seo-pipeline-export-pdf-btn"]',
} as const;

export const WIZARD_STEPS = [
  "Кластеризация",
  "Meta-аудит",
  "Gap-аудит",
  "Контент-бриф",
] as const;

export type WizardStepIndex = 0 | 1 | 2 | 3;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderWizardSteps(
  activeIndex: number,
  completedThrough: number,
): string {
  return WIZARD_STEPS.map((label, index) => {
    const state =
      index < completedThrough
        ? "done"
        : index === activeIndex
          ? "active"
          : "pending";
    return `
      <li class="cluster-meta-report__step cluster-meta-report__step--${state}" data-step="${index}">
        <span class="cluster-meta-report__step-index">${index + 1}</span>
        <span class="cluster-meta-report__step-label">${label}</span>
      </li>
    `;
  }).join("");
}

export function renderClustersPreview(clusters: SeoPipelineClusterInput[]): string {
  if (clusters.length === 0) {
    return `
      <p class="seo-pipeline__empty">
        Нет кластеров. Загрузите данные из кластеризации или вернитесь на
        <a href="/query-clustering">страницу кластеризации</a>.
      </p>
    `;
  }

  const rows = clusters
    .map(
      (cluster) => `
        <tr>
          <td>${escapeHtml(cluster.name)}</td>
          <td>${cluster.url ? escapeHtml(cluster.url) : "—"}</td>
          <td>${cluster.phrases.length}</td>
        </tr>
      `,
    )
    .join("");

  return `
    <table class="seo-pipeline__table">
      <thead>
        <tr>
          <th>Кластер</th>
          <th>URL</th>
          <th>Фраз</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="seo-pipeline__meta">Кластеров: ${clusters.length}</p>
  `;
}

export function renderStep1Panel(clusters: SeoPipelineClusterInput[]): string {
  return `
    <section class="seo-pipeline__step card">
      <header class="seo-pipeline__step-head">
        <h2>Шаг 1. Кластеризация</h2>
        <p class="seo-pipeline__meta">Подготовьте кластеры с фразами и URL страниц.</p>
      </header>
      <label class="field-label">
        <span class="field-label__text">URL сайта</span>
        <input
          class="field"
          type="url"
          inputmode="url"
          autocomplete="url"
          placeholder="https://example.com"
          data-testid="seo-pipeline-site-url"
        />
      </label>
      <div class="seo-pipeline__actions">
        <button type="button" class="btn btn--ghost" data-testid="seo-pipeline-import-clustering-btn">
          Загрузить из кластеризации
        </button>
      </div>
      <div data-testid="seo-pipeline-clusters-preview">${renderClustersPreview(clusters)}</div>
      <div class="seo-pipeline__actions">
        <button type="button" class="btn btn--primary" data-testid="seo-pipeline-run-btn" disabled>
          Запустить pipeline
        </button>
      </div>
    </section>
  `;
}

export const SEO_PIPELINE_INTRO =
  "SEO Pipeline (SEO-конвейер) — это структурированная последовательность этапов, которая автоматизирует и упорядочивает SEO-процессы. Вместо того чтобы выполнять задачи вручную, вы выстраиваете непрерывный поток: от сбора данных и анализа до внедрения изменений и отслеживания результатов.";

export function renderPageShell(): string {
  const mainHtml = `
      <main class="seo-pipeline card" data-testid="seo-pipeline-page">
        <div class="panel__head">
          <p class="panel__hint" data-testid="seo-pipeline-intro">${SEO_PIPELINE_INTRO}</p>
        </div>

        <ol class="cluster-meta-report__steps" data-testid="seo-pipeline-steps">${renderWizardSteps(0, 0)}</ol>

        <div data-testid="seo-pipeline-progress" class="cluster-meta-report__progress" hidden aria-live="polite">
          <p data-testid="seo-pipeline-progress-status" class="cluster-meta-report__progress-status"></p>
        </div>

        <div data-testid="seo-pipeline-error" class="cluster-meta-report__state cluster-meta-report__state--error" hidden role="alert">
          <p class="cluster-meta-report__state-text"></p>
        </div>

        <div data-testid="seo-pipeline-step-panel"></div>

        <div class="seo-pipeline__nav" hidden data-testid="seo-pipeline-nav">
          <button type="button" class="btn btn--ghost" data-testid="seo-pipeline-prev-step-btn">Назад</button>
          <button type="button" class="btn btn--primary" data-testid="seo-pipeline-next-step-btn">Далее</button>
        </div>
      </main>
  `;

  return renderAppPageShell({
    activeNav: "seo-pipeline",
    pageTitle: "SEO Pipeline",
    pageSubtitle: "Сквозной сценарий: кластеризация → meta → gap → контент-бриф",
    subtitleTestId: "seo-pipeline-subtitle",
    mainHtml,
    testId: "seo-pipeline-page-root",
  });
}
