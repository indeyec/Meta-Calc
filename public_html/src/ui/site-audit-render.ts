import { renderPageShell } from "./page-shell";

export const SITE_AUDIT_SELECTORS = {
  root: '[data-testid="site-audit-page"]',
  siteUrl: '[data-testid="audit-site-url"]',
  pageUrl: '[data-testid="audit-page-url"]',
  auditPhraseInput: '[data-testid="audit-phrase-input"]',
  auditPhrasePreview: '[data-testid="audit-phrase-preview"]',
  gapAuditBtn: '[data-testid="gap-audit-btn"]',
  siteQualityAuditBtn: '[data-testid="site-quality-audit-btn"]',
  pageAuditBtn: '[data-testid="page-audit-btn"]',
  pageAuditView: '[data-testid="page-audit-view"]',
  gapAuditView: '[data-testid="gap-audit-view"]',
  siteQualityView: '[data-testid="site-quality-view"]',
} as const;

export function renderSiteAuditPageShell(): string {
  const mainHtml = `
      <main class="site-audit app" data-testid="site-audit-page">
        <section class="panel card site-audit__form" data-testid="site-audit-form">
          <div class="panel__head">
            <h2 class="panel__title">Аудит сайта</h2>
            <p class="panel__hint">Вставьте фразы из Яндекс.Вебмастера: фраза и частотность через табуляцию. Базовые минус-фразы из <code>base-minus-phrases.txt</code> исключаются автоматически.</p>
          </div>

          <label class="field-label">
            <span class="field-label__text">URL сайта -
Ключевые запросы будут подогнаны под конкретную страницу сайта.
</span>
            <input
              data-testid="audit-site-url"
              class="field"
              type="url"
              inputmode="url"
              autocomplete="url"
              placeholder="https://example.com"
            />
          </label>

          <label class="field-label">
            <span class="field-label__text">URL страницы для аудита -
              Ключевые запросы будут подогнаны под конкретную страницу сайта.
            </span>
            <input
              data-testid="audit-page-url"
              class="field"
              type="url"
              inputmode="url"
              autocomplete="url"
              placeholder="https://example.com/catalog/divany"
            />
          </label>

          <label class="field-label">
            <span class="field-label__text">Фразы с частотностью</span>
            <textarea
              data-testid="audit-phrase-input"
              class="field field--textarea"
              rows="8"
              placeholder="купить диван&#9;694 225&#10;купить диван недорого&#9;85 545"
              aria-label="Фразы с частотностью"
            ></textarea>
          </label>

          <div data-testid="audit-phrase-preview" class="audit-phrase-preview" hidden></div>

          <div class="audit-actions">
            <div class="audit-action">
              <button type="button" class="btn btn--secondary" data-testid="gap-audit-btn">Gap-аудит</button>
              <p class="audit-action__hint" data-testid="gap-audit-hint">Релевантные фразы, отсутствующие в meta-тегах (title, description, keywords, H1).</p>
            </div>
            <div class="audit-action">
              <button type="button" class="btn btn--secondary" data-testid="site-quality-audit-btn">Качество сайта</button>
              <p class="audit-action__hint" data-testid="site-quality-audit-hint">Балл качества title, description и контента по каждой странице (1–100).</p>
            </div>
            <div class="audit-action">
              <button type="button" class="btn btn--primary" data-testid="page-audit-btn">Проверить страницу</button>
            </div>
          </div>
        </section>

        <section data-testid="page-audit-view" class="page-audit-view card" hidden>
          <header class="panel__head">
            <h2 class="panel__title">Аудит страницы</h2>
            <p class="panel__hint">Соответствие meta-тегов и H1 списку фраз с частотностью.</p>
          </header>

          <p data-testid="page-audit-progress" class="audit-progress" hidden aria-live="polite"></p>
          <p data-testid="page-audit-error" class="audit-error" hidden role="alert"></p>
          <div data-testid="page-audit-results" class="page-audit-results" hidden></div>

          <div class="audit-view__actions">
            <button type="button" class="btn btn--ghost" data-testid="page-audit-back-btn">Скрыть аудит страницы</button>
          </div>
        </section>

        <section data-testid="gap-audit-view" class="gap-audit-view card" hidden>
          <header class="panel__head">
            <h2 class="panel__title">Gap-аудит сайта</h2>
            <p class="panel__hint">Релевантные фразы, отсутствующие в meta-тегах (title, description, keywords, H1).</p>
          </header>

          <p data-testid="gap-audit-progress" class="audit-progress" hidden aria-live="polite"></p>
          <p data-testid="gap-audit-error" class="audit-error" hidden role="alert"></p>

          <div data-testid="gap-audit-summary" class="audit-summary" hidden></div>
          <div data-testid="gap-audit-results" class="gap-audit-results" hidden></div>

          <div class="audit-view__actions">
            <button type="button" class="btn btn--primary" data-testid="download-gap-pdf-btn" hidden disabled>Скачать PDF</button>
            <button type="button" class="btn btn--ghost" data-testid="gap-audit-back-btn">Скрыть gap-аудит</button>
          </div>
        </section>

        <section data-testid="site-quality-view" class="site-quality-view card" hidden>
          <header class="panel__head">
            <h2 class="panel__title">Качество meta сайта</h2>
            <p class="panel__hint">Балл качества title, description и контента по каждой странице (1–100).</p>
          </header>

          <p data-testid="site-quality-progress" class="audit-progress" hidden aria-live="polite"></p>
          <p data-testid="site-quality-error" class="audit-error" hidden role="alert"></p>

          <div data-testid="site-quality-summary" class="audit-summary" hidden></div>
          <div data-testid="site-quality-table" class="audit-table-wrap" hidden></div>

          <div class="audit-view__actions">
            <button type="button" class="btn btn--primary" data-testid="download-site-quality-pdf-btn" hidden disabled>Скачать PDF</button>
            <button type="button" class="btn btn--ghost" data-testid="site-quality-back-btn">Скрыть аудит качества</button>
          </div>
        </section>
      </main>
  `;

  return renderPageShell({
    activeNav: "site-audit",
    pageTitle: "Аудит сайта",
    pageSubtitle: "Gap-аудит, качество meta и проверка отдельной страницы",
    mainHtml,
    testId: "site-audit-page-root",
  });
}
