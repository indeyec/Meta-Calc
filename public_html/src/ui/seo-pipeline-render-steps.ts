import type { ClusterContentBrief } from "../../server/audit/content-brief";
import type { ClusterGapsAuditResult } from "../../server/audit/gap-audit";
import type { ClusterMetaAuditResult } from "../../shared/cluster-meta/types";
import type { SeoPipelineResult } from "../../shared/seo-pipeline/types";
import { renderClusterAuditBlock } from "./page-audit-render";

const META_LENGTH_LABELS = {
  good: "В норме",
  too_short: "Короткий",
  too_long: "Длинный",
} as const;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatFrequency(value: number | null): string {
  return value === null ? "—" : value.toLocaleString("ru-RU");
}

function renderMetaSummary(result: ClusterMetaAuditResult): string {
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
      <div class="cluster-meta-report__summary-item cluster-meta-report__summary-item--audited">
        <span class="cluster-meta-report__summary-value">${summary.auditedCount}</span>
        <span class="cluster-meta-report__summary-label">Проаудировано</span>
      </div>
    </div>
  `;
}

export function renderMetaStep(result: ClusterMetaAuditResult): string {
  const cards = result.clusterAudits
    .map((entry) =>
      renderClusterAuditBlock(
        entry.clusterName,
        entry.url,
        entry.topPhrases,
        entry.audit,
      ),
    )
    .join("");

  return `
    ${renderMetaSummary(result)}
    <div class="cluster-meta-report__cluster-list">${cards || '<p class="seo-pipeline__empty">Нет проаудированных кластеров.</p>'}</div>
  `;
}

export function renderGapStep(result: ClusterGapsAuditResult): string {
  const { summary } = result;
  const summaryHtml = `
    <div class="cluster-meta-report__summary-grid">
      <div class="cluster-meta-report__summary-item">
        <span class="cluster-meta-report__summary-value">${summary.auditedCount}</span>
        <span class="cluster-meta-report__summary-label">Проверено</span>
      </div>
      <div class="cluster-meta-report__summary-item">
        <span class="cluster-meta-report__summary-value">${summary.withGaps}</span>
        <span class="cluster-meta-report__summary-label">С пробелами</span>
      </div>
      <div class="cluster-meta-report__summary-item">
        <span class="cluster-meta-report__summary-value">${summary.skippedNoPage}</span>
        <span class="cluster-meta-report__summary-label">Без страницы</span>
      </div>
    </div>
  `;

  const rows = result.clusters
    .map((entry) => {
      if (entry.skippedReason === "page_not_fetched") {
        return `
          <article class="gap-audit-row card">
            <h3 class="gap-audit-row__url">${escapeHtml(entry.clusterName)} — ${escapeHtml(entry.url)}</h3>
            <p class="seo-pipeline__empty">Страница не загружена</p>
          </article>
        `;
      }

      if (!entry.gap) {
        return `
          <article class="gap-audit-row card">
            <h3 class="gap-audit-row__url">${escapeHtml(entry.clusterName)} — ${escapeHtml(entry.url)}</h3>
            <p class="seo-pipeline__meta">Пробелов не найдено</p>
          </article>
        `;
      }

      const phraseRows = entry.gap.missingPhrases
        .map(
          (item) => `
            <li class="gap-audit-phrase">
              <span class="gap-audit-phrase__text">${escapeHtml(item.phrase)}</span>
              <span class="gap-audit-phrase__freq">${formatFrequency(item.frequency)}</span>
            </li>
          `,
        )
        .join("");

      return `
        <article class="gap-audit-row card">
          <h3 class="gap-audit-row__url">${escapeHtml(entry.clusterName)} — ${escapeHtml(entry.url)}</h3>
          <ul class="gap-audit-phrase-list">${phraseRows || '<li class="seo-pipeline__meta">Недостающих фраз нет</li>'}</ul>
        </article>
      `;
    })
    .join("");

  return `${summaryHtml}<div class="seo-pipeline__gap-list">${rows}</div>`;
}

function renderBriefCard(brief: ClusterContentBrief): string {
  const phraseRows = brief.topPhrases
    .map(
      (item) => `
        <li>
          <span>${escapeHtml(item.phrase)}</span>
          <span class="seo-pipeline__freq">${formatFrequency(item.frequency)}</span>
        </li>
      `,
    )
    .join("");

  const currentMeta = brief.currentMeta
    ? `
        <dl class="seo-pipeline__brief-meta">
          <div><dt>Title</dt><dd>${escapeHtml(brief.currentMeta.title || "—")}</dd></div>
          <div><dt>Title (${brief.currentMeta.titleLength.length} симв.)</dt><dd>${META_LENGTH_LABELS[brief.currentMeta.titleLength.status]}</dd></div>
          <div><dt>Description</dt><dd>${escapeHtml(brief.currentMeta.description || "—")}</dd></div>
          <div><dt>Description (${brief.currentMeta.descriptionLength.length} симв.)</dt><dd>${META_LENGTH_LABELS[brief.currentMeta.descriptionLength.status]}</dd></div>
          <div><dt>H1</dt><dd>${escapeHtml(brief.currentMeta.h1 || "—")}</dd></div>
        </dl>
      `
    : '<p class="seo-pipeline__meta">Текущая meta недоступна</p>';

  return `
    <article class="seo-pipeline__brief card">
      <header class="seo-pipeline__brief-head">
        <h3>${escapeHtml(brief.clusterName)}</h3>
        <p class="seo-pipeline__meta">${brief.url ? escapeHtml(brief.url) : "URL не задан"}</p>
      </header>
      <p class="seo-pipeline__brief-h1">Рекомендуемый H1: <strong>${escapeHtml(brief.recommendedH1 || "—")}</strong></p>
      <p class="seo-pipeline__meta">Title: ${brief.titleLimits.min}–${brief.titleLimits.max} симв. · Description: ${brief.descriptionLimits.min}–${brief.descriptionLimits.max} симв.</p>
      <h4 class="seo-pipeline__brief-subtitle">Топ фраз</h4>
      <ol class="seo-pipeline__brief-phrases">${phraseRows}</ol>
      <h4 class="seo-pipeline__brief-subtitle">Текущая meta</h4>
      ${currentMeta}
    </article>
  `;
}

export function renderBriefStep(result: SeoPipelineResult): string {
  const { contentBriefs } = result;
  const cards = contentBriefs.clusters.map(renderBriefCard).join("");

  return `
    <div class="seo-pipeline__actions">
      <button type="button" class="btn btn--secondary" data-testid="seo-pipeline-export-xlsx-btn">
        Скачать XLSX
      </button>
      <button type="button" class="btn btn--secondary" data-testid="seo-pipeline-export-pdf-btn">
        Скачать PDF
      </button>
    </div>
    <div class="cluster-meta-report__summary-grid">
      <div class="cluster-meta-report__summary-item">
        <span class="cluster-meta-report__summary-value">${contentBriefs.summary.totalClusters}</span>
        <span class="cluster-meta-report__summary-label">Кластеров</span>
      </div>
      <div class="cluster-meta-report__summary-item">
        <span class="cluster-meta-report__summary-value">${contentBriefs.summary.withCurrentMeta}</span>
        <span class="cluster-meta-report__summary-label">С meta</span>
      </div>
    </div>
    <div class="seo-pipeline__brief-list">${cards}</div>
  `;
}
