import type { PageAuditResult } from "../api/audit-client";
import type { QualityStatus } from "../core/page-quality";
import { highlightPhrasesInText } from "../core/highlight";

export const PAGE_AUDIT_SELECTORS = {
  pageAuditView: '[data-testid="page-audit-view"]',
  pageAuditProgress: '[data-testid="page-audit-progress"]',
  pageAuditError: '[data-testid="page-audit-error"]',
  pageAuditResults: '[data-testid="page-audit-results"]',
  backToInputBtn: '[data-testid="page-audit-back-btn"]',
} as const;

const QUALITY_STATUS_LABELS: Record<QualityStatus, string> = {
  good: "Хорошо",
  warning: "Внимание",
  bad: "Плохо",
};

function formatFrequency(value: number): string {
  return value.toLocaleString("ru-RU");
}

function renderMarks(marks: PageAuditResult["phrases"][number]["marks"]): string {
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

function renderH1Warnings(checks: PageAuditResult["h1Checks"]): string {
  const warnings: string[] = [];

  if (checks.isEmpty) {
    warnings.push('<p class="page-audit-warning">H1 пустой</p>');
  }
  if (checks.missingKeyQuery) {
    warnings.push(
      `<p class="page-audit-warning">В H1 нет ключевого запроса: ${escapeHtml(checks.keyQuery)}</p>`,
    );
  }
  if (checks.tooLong) {
    warnings.push('<p class="page-audit-warning">H1 длиннее 20 символов</p>');
  }

  return warnings.join("");
}

function renderQualityStatus(status: QualityStatus): string {
  return `<span class="page-audit-quality__status page-audit-quality__status--${status}">${QUALITY_STATUS_LABELS[status]}</span>`;
}

function renderSnippetField(
  label: string,
  value: string,
  phrases: string[],
): string {
  const content = value
    ? highlightPhrasesInText(value, phrases)
    : "—";

  return `<div><dt>${label}</dt><dd>${content}</dd></div>`;
}

function renderQualityBlock(result: PageAuditResult): string {
  const { quality } = result;

  return `
    <section class="page-audit-quality card">
      <h3 class="page-audit-section__title">Качество meta</h3>
      <p class="page-audit-quality__score" data-testid="page-audit-quality-score">${quality.score}</p>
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

export function renderPageAuditResults(
  container: HTMLElement,
  result: PageAuditResult,
): void {
  const results = container.querySelector<HTMLElement>(
    PAGE_AUDIT_SELECTORS.pageAuditResults,
  );
  if (!results) {
    return;
  }

  const phraseTexts = result.phrases.map((item) => item.phrase);
  const phraseRows = result.phrases
    .map((item) => {
      const rowClass = item.used
        ? "page-audit-phrase page-audit-phrase--used"
        : "page-audit-phrase";
      const frequency =
        item.frequency === null ? "—" : formatFrequency(item.frequency);

      return `
        <li class="${rowClass}">
          <span class="page-audit-phrase__text">${escapeHtml(item.phrase)}</span>
          <span class="page-audit-phrase__freq">${frequency}</span>
          <span class="page-audit-phrase__marks">${renderMarks(item.marks)}</span>
        </li>
      `;
    })
    .join("");

  const unusedRows = result.unusedHighFrequency
    .map(
      (item) => `
        <li class="page-audit-unused__item">
          <span>${escapeHtml(item.phrase)}</span>
          <span>${formatFrequency(item.frequency)}</span>
          <span class="page-audit-unused__note">не использована</span>
        </li>
      `,
    )
    .join("");

  results.hidden = false;
  results.innerHTML = `
    <div class="page-audit-top-row">
      <section class="page-audit-snippet card">
        <h3 class="page-audit-section__title">Сниппет страницы</h3>
        <dl class="page-audit-snippet__list">
          ${renderSnippetField("Title", result.snippet.title, phraseTexts)}
          ${renderSnippetField("Description", result.snippet.description, phraseTexts)}
          ${renderSnippetField("Keywords", result.snippet.keywords, phraseTexts)}
          ${renderSnippetField("H1", result.snippet.h1, phraseTexts)}
        </dl>
        ${renderH1Warnings(result.h1Checks)}
      </section>

      ${renderQualityBlock(result)}
    </div>

    <section class="page-audit-phrases card">
      <h3 class="page-audit-section__title">Покрытие фраз</h3>
      <ul class="page-audit-phrase-list">${phraseRows}</ul>
    </section>

    <section class="page-audit-unused card">
      <h3 class="page-audit-section__title">Неиспользованные высокочастотные</h3>
      ${
        unusedRows
          ? `<ul class="page-audit-unused__list">${unusedRows}</ul>`
          : '<p class="page-audit-empty">Все высокочастотные фразы использованы</p>'
      }
    </section>
  `;
}

export function setPageAuditProgress(
  container: HTMLElement,
  message: string,
  visible: boolean,
): void {
  const progress = container.querySelector<HTMLElement>(
    PAGE_AUDIT_SELECTORS.pageAuditProgress,
  );
  if (!progress) {
    return;
  }

  progress.hidden = !visible;
  progress.textContent = message;
}

export function setPageAuditError(
  container: HTMLElement,
  message: string | null,
): void {
  const error = container.querySelector<HTMLElement>(
    PAGE_AUDIT_SELECTORS.pageAuditError,
  );
  if (!error) {
    return;
  }

  if (!message) {
    error.hidden = true;
    error.textContent = "";
    return;
  }

  error.hidden = false;
  error.textContent = message;
}

export function resetPageAuditResults(container: HTMLElement): void {
  setPageAuditError(container, null);
  setPageAuditProgress(container, "", false);

  const results = container.querySelector<HTMLElement>(
    PAGE_AUDIT_SELECTORS.pageAuditResults,
  );
  if (results) {
    results.hidden = true;
    results.innerHTML = "";
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
