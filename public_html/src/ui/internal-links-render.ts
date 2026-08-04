import type { InternalLinksAuditResult } from "../../shared/internal-links/types";

export const INTERNAL_LINKS_SELECTORS = {
  root: '[data-testid="internal-links-page"]',
  siteUrl: '[data-testid="internal-links-site-url"]',
  sheetUrl: '[data-testid="internal-links-sheet-url"]',
  submitBtn: '[data-testid="internal-links-submit-btn"]',
  progress: '[data-testid="internal-links-progress"]',
  error: '[data-testid="internal-links-error"]',
  summary: '[data-testid="internal-links-summary"]',
  pageRankTable: '[data-testid="internal-links-pagerank-table"]',
  recommendationsTable: '[data-testid="internal-links-recommendations-table"]',
  downloadPdfBtn: '[data-testid="internal-links-download-pdf-btn"]',
  results: '[data-testid="internal-links-results"]',
} as const;

export function renderInternalLinksPageShell(sheetGuideHtml: string): string {
  return `
    <main class="internal-links-page card" data-testid="internal-links-page">
      <div class="panel__head">
        <h2 class="panel__title">PageRank и перелинковка</h2>
        <p class="panel__hint">
          Расчёт PageRank по внутренним ссылкам и рекомендации: с какой страницы поставить ссылку, на какую и с каким анкором.
          Фразы и целевые страницы — из Google Таблицы (формат cluster-meta).
        </p>
      </div>

      ${sheetGuideHtml}

      <label class="field-label">
        <span class="field-label__text">URL сайта</span>
        <input
          data-testid="internal-links-site-url"
          class="field"
          type="url"
          inputmode="url"
          autocomplete="url"
          placeholder="https://example.com"
        />
      </label>

      <label class="field-label">
        <span class="field-label__text">Ссылка на Google Таблицу</span>
        <input
          data-testid="internal-links-sheet-url"
          class="field"
          type="url"
          inputmode="url"
          autocomplete="off"
          placeholder="https://docs.google.com/spreadsheets/d/..."
        />
      </label>

      <div class="audit-action">
        <button type="button" class="btn btn--primary" data-testid="internal-links-submit-btn">
          Рассчитать PageRank и рекомендации
        </button>
      </div>

      <p class="audit-progress" data-testid="internal-links-progress" hidden></p>
      <p class="audit-error" data-testid="internal-links-error" hidden></p>

      <section data-testid="internal-links-results" hidden>
        <div class="audit-summary" data-testid="internal-links-summary"></div>

        <h3 class="panel__subtitle">PageRank страниц</h3>
        <div data-testid="internal-links-pagerank-table" hidden></div>

        <h3 class="panel__subtitle">Рекомендации ссылок</h3>
        <div data-testid="internal-links-recommendations-table" hidden></div>

        <div class="audit-action">
          <button type="button" class="btn" data-testid="internal-links-download-pdf-btn">
            Скачать PDF
          </button>
        </div>
      </section>
    </main>
  `;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderInternalLinksSummary(
  container: HTMLElement,
  summary: InternalLinksAuditResult["summary"],
  pageCountNote: number,
): void {
  const summaryEl = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.summary,
  );
  if (!summaryEl) {
    return;
  }

  summaryEl.innerHTML = `
    <p class="audit-summary__item"><span>Страниц в графе</span><strong>${summary.pageCount}</strong></p>
    <p class="audit-summary__item"><span>Проанализировано</span><strong>${pageCountNote}</strong></p>
    <p class="audit-summary__item"><span>Ссылок</span><strong>${summary.edgeCount}</strong></p>
    <p class="audit-summary__item"><span>Средний PageRank</span><strong>${summary.averagePageRank}</strong></p>
    <p class="audit-summary__item"><span>Целей из таблицы</span><strong>${summary.clusterTargetCount}</strong></p>
    <p class="audit-summary__item"><span>Рекомендаций</span><strong>${summary.recommendationCount}</strong></p>
  `;
}

export function renderInternalLinksPageRankTable(
  container: HTMLElement,
  pageRanks: InternalLinksAuditResult["pageRanks"],
): void {
  const table = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.pageRankTable,
  );
  if (!table) {
    return;
  }

  const rows = pageRanks
    .map(
      (page) => `
        <tr>
          <td class="audit-table__url">${escapeHtml(page.url)}</td>
          <td>${page.normalizedScore}</td>
          <td>${page.inlinks}</td>
          <td>${page.outlinks}</td>
          <td>${escapeHtml(page.title)}</td>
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
          <th>PageRank</th>
          <th>Входящие</th>
          <th>Исходящие</th>
          <th>Title</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

export function renderInternalLinksRecommendationsTable(
  container: HTMLElement,
  recommendations: InternalLinksAuditResult["recommendations"],
): void {
  const table = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.recommendationsTable,
  );
  if (!table) {
    return;
  }

  if (recommendations.length === 0) {
    table.hidden = false;
    table.innerHTML = `<p class="panel__hint">Рекомендаций не найдено.</p>`;
    return;
  }

  const rows = recommendations
    .map(
      (item) => `
        <tr>
          <td class="audit-table__url">${escapeHtml(item.fromUrl)}</td>
          <td class="audit-table__url">${escapeHtml(item.toUrl)}</td>
          <td>${escapeHtml(item.suggestedAnchor)}</td>
          <td>${item.fromPageRank}</td>
          <td>${item.toPageRank}</td>
          <td>${escapeHtml(item.clusterName)}</td>
          <td>${item.alreadyLinked ? "Да" : "Нет"}</td>
        </tr>
      `,
    )
    .join("");

  table.hidden = false;
  table.innerHTML = `
    <table class="audit-table">
      <thead>
        <tr>
          <th>Донор</th>
          <th>Цель</th>
          <th>Анкор</th>
          <th>PR донора</th>
          <th>PR цели</th>
          <th>Кластер</th>
          <th>Уже есть</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

export function setInternalLinksProgress(
  container: HTMLElement,
  message: string,
): void {
  const progressEl = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.progress,
  );
  if (!progressEl) {
    return;
  }

  progressEl.hidden = false;
  progressEl.textContent = message;
}

export function setInternalLinksError(
  container: HTMLElement,
  message: string,
): void {
  const errorEl = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.error,
  );
  if (!errorEl) {
    return;
  }

  errorEl.hidden = false;
  errorEl.textContent = message;
}

export function resetInternalLinksResults(container: HTMLElement): void {
  const results = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.results,
  );
  const progress = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.progress,
  );
  const error = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.error,
  );
  const pageRankTable = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.pageRankTable,
  );
  const recommendationsTable = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.recommendationsTable,
  );

  if (results) {
    results.hidden = true;
  }
  if (progress) {
    progress.hidden = true;
    progress.textContent = "";
  }
  if (error) {
    error.hidden = true;
    error.textContent = "";
  }
  if (pageRankTable) {
    pageRankTable.hidden = true;
    pageRankTable.innerHTML = "";
  }
  if (recommendationsTable) {
    recommendationsTable.hidden = true;
    recommendationsTable.innerHTML = "";
  }
}

export function showInternalLinksResults(container: HTMLElement): void {
  const results = container.querySelector<HTMLElement>(
    INTERNAL_LINKS_SELECTORS.results,
  );
  if (results) {
    results.hidden = false;
  }
}
