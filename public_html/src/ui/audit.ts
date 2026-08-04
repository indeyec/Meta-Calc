import type { PageScoreResult, ScorePagesResult } from "../api/audit-client";

export const AUDIT_SELECTORS = {
  auditView: '[data-testid="audit-view"]',
  siteUrl: '[data-testid="audit-site-url"]',
  auditBtn: '[data-testid="audit-btn"]',
  auditProgress: '[data-testid="audit-progress"]',
  auditError: '[data-testid="audit-error"]',
  auditSummary: '[data-testid="audit-summary"]',
  auditTable: '[data-testid="audit-table"]',
  downloadPdfBtn: '[data-testid="download-pdf-btn"]',
  backToInputBtn: '[data-testid="audit-back-btn"]',
} as const;

function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function renderAuditSummary(
  container: HTMLElement,
  summary: ScorePagesResult["summary"],
): void {
  const summaryEl = container.querySelector<HTMLElement>(AUDIT_SELECTORS.auditSummary);
  if (!summaryEl) {
    return;
  }

  summaryEl.hidden = false;
  summaryEl.innerHTML = `
    <p class="audit-summary__item"><span>Средний балл</span><strong>${summary.averageScore}</strong></p>
    <p class="audit-summary__item"><span>Фраз</span><strong>${summary.phraseCount}</strong></p>
    <p class="audit-summary__item"><span>Страниц</span><strong>${summary.pageCount}</strong></p>
  `;
}

export function renderAuditTable(
  container: HTMLElement,
  pages: PageScoreResult[],
): void {
  const table = container.querySelector<HTMLElement>(AUDIT_SELECTORS.auditTable);
  if (!table) {
    return;
  }

  const rows = pages
    .map(
      (page) => `
        <tr>
          <td class="audit-table__url">${escapeHtml(page.url)}</td>
          <td class="audit-table__score">${page.score}</td>
          <td>${formatPercent(page.coverage.title)}</td>
          <td>${formatPercent(page.coverage.description)}</td>
          <td>${formatPercent(page.coverage.keywords)}</td>
        </tr>
      `,
    )
    .join("");

  table.hidden = false;
  table.innerHTML = `
    <table class="audit-table">
      <thead>
        <tr>
          <th>URL</th>
          <th>Балл</th>
          <th>Title</th>
          <th>Desc</th>
          <th>KW</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

export function setAuditProgress(
  container: HTMLElement,
  message: string,
  visible: boolean,
): void {
  const progress = container.querySelector<HTMLElement>(AUDIT_SELECTORS.auditProgress);
  if (!progress) {
    return;
  }

  progress.hidden = !visible;
  progress.textContent = message;
}

export function setAuditError(
  container: HTMLElement,
  message: string | null,
): void {
  const error = container.querySelector<HTMLElement>(AUDIT_SELECTORS.auditError);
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

export function resetAuditResults(container: HTMLElement): void {
  setAuditError(container, null);
  setAuditProgress(container, "", false);

  const summary = container.querySelector<HTMLElement>(AUDIT_SELECTORS.auditSummary);
  const table = container.querySelector<HTMLElement>(AUDIT_SELECTORS.auditTable);
  const downloadBtn = container.querySelector<HTMLButtonElement>(
    AUDIT_SELECTORS.downloadPdfBtn,
  );

  if (summary) {
    summary.hidden = true;
    summary.innerHTML = "";
  }
  if (table) {
    table.hidden = true;
    table.innerHTML = "";
  }
  if (downloadBtn) {
    downloadBtn.hidden = true;
    downloadBtn.disabled = true;
  }
}

export function showAuditDownloadButton(
  container: HTMLElement,
  enabled: boolean,
): void {
  const downloadBtn = container.querySelector<HTMLButtonElement>(
    AUDIT_SELECTORS.downloadPdfBtn,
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
