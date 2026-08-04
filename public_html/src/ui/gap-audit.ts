import type { GapAuditPageResult, GapAuditResult } from "../api/audit-client";

export const GAP_AUDIT_SELECTORS = {
  gapAuditView: '[data-testid="gap-audit-view"]',
  gapAuditProgress: '[data-testid="gap-audit-progress"]',
  gapAuditError: '[data-testid="gap-audit-error"]',
  gapAuditSummary: '[data-testid="gap-audit-summary"]',
  gapAuditResults: '[data-testid="gap-audit-results"]',
  downloadGapPdfBtn: '[data-testid="download-gap-pdf-btn"]',
  backToInputBtn: '[data-testid="gap-audit-back-btn"]',
} as const;

const REASON_LABELS: Record<GapAuditPageResult["missingPhrases"][number]["reasons"][number], string> = {
  lemma: "леммы",
  lsi: "LSI",
  intent: "интент",
};

function formatFrequency(value: number | null): string {
  if (value === null) {
    return "—";
  }

  return value.toLocaleString("ru-RU");
}

function renderReasons(
  reasons: GapAuditPageResult["missingPhrases"][number]["reasons"],
): string {
  if (reasons.length === 0) {
    return "";
  }

  const labels = reasons.map((reason) => REASON_LABELS[reason]).join(", ");
  return `<span class="gap-audit-phrase__reasons">${escapeHtml(labels)}</span>`;
}

function renderPageRow(page: GapAuditPageResult): string {
  const phraseRows = page.missingPhrases
    .map(
      (item) => `
        <li class="gap-audit-phrase">
          <span class="gap-audit-phrase__text">${escapeHtml(item.phrase)}</span>
          <span class="gap-audit-phrase__freq">${formatFrequency(item.frequency)}</span>
          ${renderReasons(item.reasons)}
        </li>
      `,
    )
    .join("");

  return `
    <article class="gap-audit-row card">
      <div class="gap-audit-row__page">
        <h3 class="gap-audit-row__url">${escapeHtml(page.url)}</h3>
        <dl class="gap-audit-snippet__list">
          <div><dt>Title</dt><dd>${escapeHtml(page.snippet.title || "—")}</dd></div>
          <div><dt>Description</dt><dd>${escapeHtml(page.snippet.description || "—")}</dd></div>
          <div><dt>Keywords</dt><dd>${escapeHtml(page.snippet.keywords || "—")}</dd></div>
          <div><dt>H1</dt><dd>${escapeHtml(page.snippet.h1 || "—")}</dd></div>
        </dl>
      </div>
      <div class="gap-audit-row__gaps">
        <h4 class="gap-audit-row__gaps-title">Недостающие фразы</h4>
        <ul class="gap-audit-phrase-list">${phraseRows}</ul>
      </div>
    </article>
  `;
}

export function renderGapAuditSummary(
  container: HTMLElement,
  summary: GapAuditResult["summary"],
): void {
  const summaryEl = container.querySelector<HTMLElement>(
    GAP_AUDIT_SELECTORS.gapAuditSummary,
  );
  if (!summaryEl) {
    return;
  }

  summaryEl.hidden = false;
  summaryEl.innerHTML = `
    <p class="audit-summary__item"><span>Страниц проверено</span><strong>${summary.pageCount}</strong></p>
    <p class="audit-summary__item"><span>С пробелами</span><strong>${summary.pagesWithGaps}</strong></p>
    <p class="audit-summary__item"><span>Фраз в списке</span><strong>${summary.phraseCount}</strong></p>
  `;
}

export function renderGapAuditResults(
  container: HTMLElement,
  result: GapAuditResult,
): void {
  const results = container.querySelector<HTMLElement>(
    GAP_AUDIT_SELECTORS.gapAuditResults,
  );
  if (!results) {
    return;
  }

  const rows =
    result.pages.length > 0
      ? result.pages.map((page) => renderPageRow(page)).join("")
      : '<p class="gap-audit-empty">Релевантные пробелы не найдены — все подходящие фразы уже в meta</p>';

  results.hidden = false;
  results.innerHTML = rows;
}

export function setGapAuditProgress(
  container: HTMLElement,
  message: string,
  visible: boolean,
): void {
  const progress = container.querySelector<HTMLElement>(
    GAP_AUDIT_SELECTORS.gapAuditProgress,
  );
  if (!progress) {
    return;
  }

  progress.hidden = !visible;
  progress.textContent = message;
}

export function setGapAuditError(
  container: HTMLElement,
  message: string | null,
): void {
  const error = container.querySelector<HTMLElement>(
    GAP_AUDIT_SELECTORS.gapAuditError,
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

export function resetGapAuditResults(container: HTMLElement): void {
  setGapAuditError(container, null);
  setGapAuditProgress(container, "", false);

  const summary = container.querySelector<HTMLElement>(
    GAP_AUDIT_SELECTORS.gapAuditSummary,
  );
  const results = container.querySelector<HTMLElement>(
    GAP_AUDIT_SELECTORS.gapAuditResults,
  );
  const downloadBtn = container.querySelector<HTMLButtonElement>(
    GAP_AUDIT_SELECTORS.downloadGapPdfBtn,
  );

  if (summary) {
    summary.hidden = true;
    summary.innerHTML = "";
  }
  if (results) {
    results.hidden = true;
    results.innerHTML = "";
  }
  if (downloadBtn) {
    downloadBtn.hidden = true;
    downloadBtn.disabled = true;
  }
}

export function showGapAuditDownloadButton(
  container: HTMLElement,
  enabled: boolean,
): void {
  const downloadBtn = container.querySelector<HTMLButtonElement>(
    GAP_AUDIT_SELECTORS.downloadGapPdfBtn,
  );
  if (!downloadBtn) {
    return;
  }

  downloadBtn.hidden = false;
  downloadBtn.disabled = !enabled;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
