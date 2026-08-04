import { renderPageShell as renderAppPageShell } from "./page-shell";

export const WORDSTAT_MINUSOVKA_SELECTORS = {
  page: '[data-testid="wordstat-minusovka-page"]',
  inputView: '[data-testid="wordstat-minusovka-input-view"]',
  resultView: '[data-testid="wordstat-minusovka-result-view"]',
  textarea: '[data-testid="wordstat-minusovka-phrase-input"]',
  fileInput: '[data-testid="wordstat-minusovka-file-input"]',
  fileBtn: '[data-testid="wordstat-minusovka-file-btn"]',
  calculateBtn: '[data-testid="wordstat-minusovka-calculate-btn"]',
  editListBtn: '[data-testid="wordstat-minusovka-edit-list-btn"]',
  clearSessionBtn: '[data-testid="wordstat-minusovka-clear-session-btn"]',
  leftColumn: '[data-testid="wordstat-minusovka-left-column"]',
  middleColumn: '[data-testid="wordstat-minusovka-middle-column"]',
  minusColumn: '[data-testid="wordstat-minusovka-minus-column"]',
  copyBtn: '[data-testid="wordstat-minusovka-copy-btn"]',
  feedback: '[data-testid="wordstat-minusovka-feedback"]',
} as const;

export function renderWordstatMinusovkaShell(): string {
  const mainHtml = `
      <main class="wordstat-minusovka card" data-testid="wordstat-minusovka-page">
        <div class="wordstat-minusovka__toolbar">
          <button type="button" class="btn btn--ghost" data-testid="wordstat-minusovka-clear-session-btn">Очистить сессию</button>
        </div>

        <section data-testid="wordstat-minusovka-input-view" class="wordstat-minusovka__input-view panel">
          <header class="panel__head">
            <h2 class="panel__title">Список фраз из Wordstat</h2>
            <p class="panel__hint">Одна фраза на строку. Формат Wordstat: фраза + таб + частотность (или число в конце строки).</p>
          </header>
          <textarea
            data-testid="wordstat-minusovka-phrase-input"
            class="field field--textarea"
            rows="10"
            placeholder="купить диван&#10;диван недорого 1200"
            aria-label="Список фраз из Wordstat"
          ></textarea>
          <div class="wordstat-minusovka__input-actions panel__actions">
            <input
              type="file"
              accept=".txt,.csv,text/plain,text/csv"
              hidden
              data-testid="wordstat-minusovka-file-input"
            />
            <button type="button" class="btn btn--secondary" data-testid="wordstat-minusovka-file-btn">Загрузить файл</button>
            <button type="button" class="btn btn--primary" data-testid="wordstat-minusovka-calculate-btn">Рассчитать</button>
          </div>
        </section>

        <section data-testid="wordstat-minusovka-result-view" class="wordstat-minusovka__result-view" hidden>
          <div class="wordstat-minusovka__columns">
            <article class="column-card">
              <header class="column-card__head">
                <h3 class="column-card__title">Исходные фразы</h3>
                <p class="column-card__desc">Порядок ввода</p>
              </header>
              <div data-testid="wordstat-minusovka-left-column" class="column-list wordstat-minusovka__left-column" aria-label="Исходный список фраз"></div>
            </article>

            <article class="column-card">
              <header class="column-card__head">
                <h3 class="column-card__title">Частота слов</h3>
                <p class="column-card__desc">Клик по слову добавляет в минус-фразы</p>
              </header>
              <div data-testid="wordstat-minusovka-middle-column" class="column-list wordstat-minusovka__middle-column" aria-label="Частоты слов"></div>
            </article>

            <article class="column-card wordstat-minusovka__minus-panel">
              <header class="column-card__head">
                <h3 class="column-card__title">Минус-фразы</h3>
                <p class="column-card__desc">Для вставки в Wordstat</p>
              </header>
              <div data-testid="wordstat-minusovka-minus-column" class="column-list wordstat-minusovka__minus-column" aria-label="Минус-фразы"></div>
              <div class="wordstat-minusovka__minus-actions">
                <button type="button" class="btn btn--secondary wordstat-minusovka__copy-btn" data-testid="wordstat-minusovka-copy-btn" disabled>Копировать для Wordstat</button>
              </div>
            </article>
          </div>

          <p class="wordstat-minusovka__feedback" data-testid="wordstat-minusovka-feedback" hidden></p>

          <div class="wordstat-minusovka__result-actions result-view__actions">
            <button type="button" class="btn btn--ghost" data-testid="wordstat-minusovka-edit-list-btn">Изменить список</button>
          </div>
        </section>
      </main>
  `;

  return renderAppPageShell({
    activeNav: "wordstat-minusovka",
    pageTitle: "Минусовка Вордстат",
    pageSubtitle:
      "Загрузка фраз из Wordstat, подбор минус-слов по частоте вхождений",
    mainHtml,
    testId: "wordstat-minusovka-page-root",
  });
}
