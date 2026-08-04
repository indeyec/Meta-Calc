import type { ViewMode } from "./types";
import { renderPageShell } from "./page-shell";

export const SELECTORS = {
  app: '[data-testid="app"]',
  inputLayout: '[data-testid="input-layout"]',
  inputView: '[data-testid="input-view"]',
  resultView: '[data-testid="result-view"]',
  textarea: '[data-testid="phrase-input"]',
  calculateBtn: '[data-testid="calculate-btn"]',
  editListBtn: '[data-testid="edit-list-btn"]',
  leftColumn: '[data-testid="left-column"]',
  middleColumn: '[data-testid="middle-column"]',
  metaPanel: '[data-testid="meta-panel"]',
  metaTitle: '[data-testid="meta-title"]',
  metaDescription: '[data-testid="meta-description"]',
  metaKeywords: '[data-testid="meta-keywords"]',
  workspacePicker: '[data-testid="workspace-picker"]',
  workspaceDashboard: '[data-testid="workspace-dashboard"]',
} as const;

export function createAppShell(container: HTMLElement): void {
  const mainHtml = `
      <main class="app" data-testid="app">
        <section class="workspace-picker card" data-testid="workspace-picker" aria-label="Проекты">
          <div class="workspace-picker__row">
            <label class="workspace-picker__field field-label">
              <span class="field-label__text">Проект</span>
              <select class="field workspace-picker__select" data-testid="workspace-project-select"></select>
            </label>
            <div class="workspace-picker__actions">
              <button type="button" class="btn btn--secondary" data-testid="workspace-new-project-btn">Новый</button>
              <button type="button" class="btn btn--ghost" data-testid="workspace-delete-project-btn">Удалить</button>
              <button type="button" class="btn btn--ghost" data-testid="workspace-export-btn">Экспорт</button>
              <button type="button" class="btn btn--ghost" data-testid="workspace-import-btn">Импорт</button>
              <input
                type="file"
                accept=".json,application/json"
                hidden
                data-testid="workspace-import-input"
              />
            </div>
          </div>
          <p class="workspace-picker__indicator" data-testid="workspace-project-indicator" hidden></p>
          <p class="workspace-picker__feedback" data-testid="workspace-picker-feedback" hidden></p>
        </section>

        <section class="home-quick-links card" aria-label="Быстрые ссылки">
          <a class="btn btn--secondary" href="/positon/" data-testid="positon-link">
            Positon — отчёты, посадочные и алерты
          </a>
        </section>

        <section
          class="workspace-dashboard card"
          data-testid="workspace-dashboard"
          aria-label="Сводка проекта"
        >
          <h2 class="workspace-dashboard__title panel__title">Сводка проекта</h2>
          <div class="workspace-dashboard__grid" data-testid="workspace-dashboard-grid"></div>
        </section>

        <div class="input-layout input-layout--single" data-testid="input-layout">
          <section data-testid="input-view" class="panel input-view card">
            <div class="panel__head">
              <h2 class="panel__title">Список фраз</h2>
              <p class="panel__hint">Одна фраза на строку. Базовые минус-фразы из <code>base-minus-phrases.txt</code> исключаются автоматически.</p>
            </div>
            <textarea
              data-testid="phrase-input"
              class="field field--textarea"
              rows="8"
              placeholder="купить диван&#10;диван недорого&#10;мебель на заказ"
              aria-label="Список фраз"
            ></textarea>
            <div class="panel__actions">
              <button type="button" class="btn btn--primary" data-testid="calculate-btn">Рассчитать</button>
            </div>
          </section>
        </div>

        <section data-testid="result-view" class="result-view" hidden>
          <div class="legend" aria-label="Легенда меток">
            <span class="legend__item"><span class="mark mark-t">t</span><span>есть в Title</span></span>
            <span class="legend__item"><span class="mark mark-d">d</span><span>есть в Description</span></span>
            <span class="legend__item"><span class="legend__swatch legend__swatch--keyword"></span><span>совпадение с Keywords</span></span>
          </div>

          <div class="columns">
            <article class="column-card">
              <header class="column-card__head">
                <h3 class="column-card__title">Исходные фразы</h3>
                <p class="column-card__desc">Порядок ввода. Клик по фразе — добавить в Keywords (до 4)</p>
              </header>
              <div data-testid="left-column" class="column-list left-column" aria-label="Исходный список фраз"></div>
            </article>

            <article class="column-card">
              <header class="column-card__head">
                <h3 class="column-card__title">Частота слов</h3>
                <p class="column-card__desc">Сортировка по убыванию</p>
              </header>
              <div data-testid="middle-column" class="column-list middle-column" aria-label="Частоты слов"></div>
            </article>

            <aside data-testid="meta-panel" class="meta-panel card" aria-label="Meta-теги">
              <header class="column-card__head">
                <h3 class="column-card__title">Meta-теги</h3>
                <p class="column-card__desc">Метки обновляются при вводе</p>
              </header>
              <label class="field-label">
                <span class="field-label__text">Title</span>
                <input data-testid="meta-title" class="field" type="text" autocomplete="off" placeholder="Заголовок страницы" />
              </label>
              <label class="field-label">
                <span class="field-label__text">Description</span>
                <textarea data-testid="meta-description" class="field field--textarea" rows="4" placeholder="Описание страницы"></textarea>
              </label>
              <label class="field-label">
                <span class="field-label__text">Keywords</span>
                <input data-testid="meta-keywords" class="field" type="text" autocomplete="off" placeholder="через запятую" />
              </label>
            </aside>
          </div>

          <div class="result-view__actions">
            <button type="button" class="btn btn--ghost" data-testid="edit-list-btn">Скрыть результаты</button>
          </div>
        </section>
      </main>
  `;

  container.innerHTML = renderPageShell({
    activeNav: "home",
    pageTitle: "Meta Calculator",
    pageSubtitle: "Визуальный контроль фраз при заполнении title, description и keywords",
    mainHtml,
    testId: "home-page",
  });
}

export function applyViewMode(container: HTMLElement, mode: ViewMode): void {
  const inputLayout = container.querySelector<HTMLElement>(SELECTORS.inputLayout);
  const resultView = container.querySelector<HTMLElement>(SELECTORS.resultView);

  if (!inputLayout || !resultView) {
    return;
  }

  inputLayout.hidden = false;
  resultView.hidden = mode !== "result";
}
