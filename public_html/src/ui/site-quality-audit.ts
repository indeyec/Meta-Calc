import type { SiteQualityAuditResult } from "../api/audit-client";

export const SITE_QUALITY_SELECTORS = {
  siteQualityView: '[data-testid="site-quality-view"]',
  siteQualityProgress: '[data-testid="site-quality-progress"]',
  siteQualityError: '[data-testid="site-quality-error"]',
  siteQualitySummary: '[data-testid="site-quality-summary"]',
  siteQualityTable: '[data-testid="site-quality-table"]',
  downloadSiteQualityPdfBtn: '[data-testid="download-site-quality-pdf-btn"]',
  backToInputBtn: '[data-testid="site-quality-back-btn"]',
} as const;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderSiteQualitySummary(
  container: HTMLElement,
  summary: SiteQualityAuditResult["summary"],
): void {
  const summaryEl = container.querySelector<HTMLElement>(
    SITE_QUALITY_SELECTORS.siteQualitySummary,
  );
  if (!summaryEl) {
    return;
  }

  summaryEl.hidden = false;
  summaryEl.innerHTML = `
    <p class="audit-summary__item"><span>Средний балл</span><strong>${summary.averageScore}</strong></p>
    <p class="audit-summary__item"><span>Страниц</span><strong>${summary.pageCount}</strong></p>
    <p class="audit-summary__item"><span>Фраз</span><strong>${summary.phraseCount}</strong></p>
    <p class="audit-summary__item"><span>Хорошо</span><strong>${summary.goodCount}</strong></p>
    <p class="audit-summary__item"><span>Внимание</span><strong>${summary.warningCount}</strong></p>
    <p class="audit-summary__item"><span>Плохо</span><strong>${summary.badCount}</strong></p>
  `;
}

export function renderSiteQualityTable(
  container: HTMLElement,
  pages: SiteQualityAuditResult["pages"],
): void {
  const table = container.querySelector<HTMLElement>(
    SITE_QUALITY_SELECTORS.siteQualityTable,
  );
  if (!table) {
    return;
  }

  const rows = pages
    .map(
      (page) => `
        <tr>
          <td class="audit-table__url">${escapeHtml(page.url)}</td>
          <td class="audit-table__score">${page.quality.score}</td>
          <td>${page.quality.title.score}</td>
          <td>${page.quality.description.score}</td>
          <td>${page.quality.content.score}</td>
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
          <th>Description</th>
          <th>Контент</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

export function setSiteQualityProgress(
  container: HTMLElement,
  message: string,
  visible: boolean,
): void {
  const progress = container.querySelector<HTMLElement>(
    SITE_QUALITY_SELECTORS.siteQualityProgress,
  );
  if (!progress) {
    return;
  }

  progress.hidden = !visible;
  progress.textContent = message;
}

export function setSiteQualityError(
  container: HTMLElement,
  message: string | null,
): void {
  const error = container.querySelector<HTMLElement>(
    SITE_QUALITY_SELECTORS.siteQualityError,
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

export function resetSiteQualityResults(container: HTMLElement): void {
  setSiteQualityError(container, null);
  setSiteQualityProgress(container, "", false);

  const summary = container.querySelector<HTMLElement>(
    SITE_QUALITY_SELECTORS.siteQualitySummary,
  );
  const table = container.querySelector<HTMLElement>(
    SITE_QUALITY_SELECTORS.siteQualityTable,
  );
  const downloadBtn = container.querySelector<HTMLButtonElement>(
    SITE_QUALITY_SELECTORS.downloadSiteQualityPdfBtn,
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

export function showSiteQualityDownloadButton(
  container: HTMLElement,
  enabled: boolean,
): void {
  const downloadBtn = container.querySelector<HTMLButtonElement>(
    SITE_QUALITY_SELECTORS.downloadSiteQualityPdfBtn,
  );
  if (!downloadBtn) {
    return;
  }

  downloadBtn.hidden = false;
  downloadBtn.disabled = !enabled;
}
