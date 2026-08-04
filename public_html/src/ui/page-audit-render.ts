import type { PageAuditResult } from "../api/audit-client";
import type { PhraseWithFrequency } from "../core/parse";
import type { QualityStatus } from "../core/page-quality";
import { highlightPhrasesInText } from "../core/highlight";

const QUALITY_STATUS_LABELS: Record<QualityStatus, string> = {
  good: "Хорошо",
  warning: "Внимание",
  bad: "Плохо",
};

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

export function renderMarks(
  marks: PageAuditResult["phrases"][number]["marks"],
): string {
  const parts: string[] = [];
  if (marks.title) {
    parts.push('<span class="mark mark-t">t</span>');
  }
  if (marks.description) {
    parts.push('<span class="mark mark-d">d</span>');
  }
  if (marks.keywords) {
    parts.push('<span class="mark mark-kw">kw</span>');
  }
  return parts.join(" ");
}

function renderQualityStatus(status: QualityStatus): string {
  return `<span class="page-audit-quality__status page-audit-quality__status--${status}">${QUALITY_STATUS_LABELS[status]}</span>`;
}

export function renderSnippetField(
  label: string,
  value: string,
  phrases: string[],
): string {
  const content = value ? highlightPhrasesInText(value, phrases) : "—";
  return `<div><dt>${label}</dt><dd>${content}</dd></div>`;
}

export function renderQualityBlock(result: PageAuditResult): string {
  const { quality } = result;

  return `
    <section class="page-audit-quality card">
      <h3 class="page-audit-section__title">Качество meta</h3>
      <p class="page-audit-quality__score">${quality.score}</p>
      <p class="page-audit-quality__score-label">Общий балл</p>

      <div class="page-audit-quality__item">
        <div class="page-audit-quality__item-head">
          <strong>Качество заполнения title</strong>
          ${renderQualityStatus(quality.title.status)}
        </div>
        <p class="page-audit-quality__detail">
          ${
            quality.title.hasKeyQuery
              ? `Ключевой запрос «${escapeHtml(quality.title.keyQuery)}» найден`
              : `Ключевой запрос «${escapeHtml(quality.title.keyQuery)}» не найден`
          }
        </p>
        <p class="page-audit-quality__metric">Балл: ${quality.title.score}</p>
      </div>

      <div class="page-audit-quality__item">
        <div class="page-audit-quality__item-head">
          <strong>Качество заполнения description</strong>
          ${renderQualityStatus(quality.description.status)}
        </div>
        <p class="page-audit-quality__detail">
          Длина ${quality.description.length} симв., найдено фраз: ${quality.description.matchedCount}
        </p>
        <p class="page-audit-quality__metric">Балл: ${quality.description.score}</p>
      </div>

      <div class="page-audit-quality__item">
        <div class="page-audit-quality__item-head">
          <strong>Качество контента</strong>
          ${renderQualityStatus(quality.content.status)}
        </div>
        <p class="page-audit-quality__detail">
          ${quality.content.wordCount} слов, плотность ${quality.content.densityPer500} на 500 слов
        </p>
        <p class="page-audit-quality__metric">Балл: ${quality.content.score}</p>
      </div>
    </section>
  `;
}

export function renderTopPhraseList(
  topPhrases: PhraseWithFrequency[],
  audit: PageAuditResult,
): string {
  const phraseMap = new Map(
    audit.phrases.map((item) => [item.phrase, item]),
  );

  const rows = topPhrases
    .map((item) => {
      const auditPhrase = phraseMap.get(item.phrase);
      const marks = auditPhrase ? renderMarks(auditPhrase.marks) : "";

      return `
        <li class="page-audit-phrase">
          <span class="page-audit-phrase__text">${escapeHtml(item.phrase)}</span>
          <span class="page-audit-phrase__freq">${formatFrequency(item.frequency)}</span>
          <span class="page-audit-phrase__marks">${marks}</span>
        </li>
      `;
    })
    .join("");

  return `<ul class="page-audit-phrase-list page-audit-phrase-list--compact">${rows}</ul>`;
}

export function renderClusterAuditBlock(
  clusterName: string,
  url: string,
  topPhrases: PhraseWithFrequency[],
  audit: PageAuditResult,
): string {
  const phraseTexts = audit.phrases.map((item) => item.phrase);

  return `
    <article class="cluster-meta-report__cluster card">
      <header class="cluster-meta-report__cluster-head">
        <h2 class="cluster-meta-report__cluster-title">${escapeHtml(clusterName)}</h2>
        <a class="cluster-meta-report__cluster-url" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>
      </header>

      <div class="page-audit-top-row">
        <section class="page-audit-snippet cluster-meta-report__panel">
          <h3 class="page-audit-section__title">Сниппет страницы</h3>
          <dl class="page-audit-snippet__list">
            ${renderSnippetField("Title", audit.snippet.title, phraseTexts)}
            ${renderSnippetField("Description", audit.snippet.description, phraseTexts)}
            ${renderSnippetField("Keywords", audit.snippet.keywords, phraseTexts)}
            ${renderSnippetField("H1", audit.snippet.h1, phraseTexts)}
          </dl>
        </section>

        ${renderQualityBlock(audit).replace(
          'class="page-audit-quality card"',
          'class="page-audit-quality cluster-meta-report__panel"',
        )}
      </div>

      <section class="page-audit-phrases cluster-meta-report__panel">
        <h3 class="page-audit-section__title">Топ-${topPhrases.length} фраз кластера</h3>
        ${renderTopPhraseList(topPhrases, audit)}
      </section>
    </article>
  `;
}
