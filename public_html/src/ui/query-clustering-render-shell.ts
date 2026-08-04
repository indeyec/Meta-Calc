import { renderPageShell as renderAppPageShell } from "./page-shell";

export function renderPageShell(): string {
  const mainHtml = `
      <main class="query-clustering card" data-testid="query-clustering-page">
        <div class="query-clustering__toolbar">
          <button type="button" class="btn btn--ghost" data-testid="query-clustering-clear-session-btn">Очистить сессию</button>
        </div>

        <div class="query-clustering__layout">
          <section class="query-clustering__panel card">
            <header class="query-clustering__panel-head">
              <h2 class="query-clustering__panel-title">Данные</h2>
            </header>

            <label class="field-label">
              <span class="field-label__text">CSV с фразами (можно несколько файлов)</span>
              <input
                type="file"
                class="field"
                accept=".csv,text/csv"
                multiple
                data-testid="query-clustering-upload"
              />
            </label>
            <p class="query-clustering__meta" data-testid="query-clustering-phrase-count">Загружено фраз: 0</p>
            <div class="query-clustering__errors" data-testid="query-clustering-upload-errors" hidden></div>

            <label class="field-label">
              <span class="field-label__text">Минус-слова (по одному на строку)</span>
              <p class="panel__hint">Базовые минус-фразы загружаются из <code>base-minus-phrases.txt</code> в корне проекта.</p>
              <textarea
                class="field field--textarea"
                rows="3"
                data-testid="query-clustering-minus-words"
                placeholder="бесплатно&#10;скачать"
              ></textarea>
            </label>

            <label class="field-label">
              <span class="field-label__text">Ссылка на Google Таблицу (для cluster-meta)</span>
              <input
                type="url"
                class="field"
                inputmode="url"
                autocomplete="off"
                placeholder="https://docs.google.com/spreadsheets/d/..."
                data-testid="query-clustering-sheet-url"
              />
            </label>

            <div class="query-clustering__settings">
              <label class="field-label">
                <span class="field-label__text">Порог слабого совпадения (score)</span>
                <input
                  type="number"
                  class="field"
                  min="0"
                  max="100"
                  step="1"
                  data-testid="query-clustering-weak-threshold"
                />
              </label>

              <label class="query-clustering__checkbox">
                <input type="checkbox" data-testid="query-clustering-include-cluster-sheets" />
                <span>Добавить листы по кластерам в XLSX</span>
              </label>
            </div>
          </section>

          <section class="query-clustering__panel card">
            <header class="query-clustering__panel-head">
              <h2 class="query-clustering__panel-title">Кластеры</h2>
              <button type="button" class="btn btn--primary btn--sm" data-testid="query-clustering-add-cluster-btn">Добавить</button>
            </header>
            <div class="query-clustering__clusters" data-testid="query-clustering-clusters"></div>
          </section>
        </div>

        <section class="query-clustering__summary" data-testid="query-clustering-summary" hidden></section>

        <section class="query-clustering__results card">
          <header class="query-clustering__panel-head">
            <h2 class="query-clustering__panel-title">Результаты</h2>
            <div class="query-clustering__exports">
              <button type="button" class="btn btn--primary" data-testid="query-clustering-export-xlsx-btn" disabled>Скачать XLSX</button>
              <button type="button" class="btn btn--ghost" data-testid="query-clustering-export-csv-btn" disabled>CSV для cluster-meta</button>
              <button type="button" class="btn btn--secondary" data-testid="query-clustering-transfer-cluster-meta-btn" disabled>Передать в cluster-meta</button>
              <button type="button" class="btn btn--ghost" data-testid="query-clustering-export-template-btn" disabled>Шаблон JSON</button>
              <label class="btn btn--ghost query-clustering__import-label">
                Импорт JSON
                <input type="file" accept=".json,application/json" hidden data-testid="query-clustering-import-template" />
              </label>
            </div>
          </header>

          <div class="query-clustering__filters">
            <label class="field-label">
              <span class="field-label__text">Фильтр</span>
              <input type="search" class="field" placeholder="Фраза, кластер или источник" data-testid="query-clustering-filter-text" />
            </label>
            <label class="field-label">
              <span class="field-label__text">Кластер</span>
              <select class="field" data-testid="query-clustering-filter-cluster">
                <option value="all">Все</option>
              </select>
            </label>
            <label class="query-clustering__checkbox">
              <input type="checkbox" data-testid="query-clustering-filter-weak" />
              <span>Только слабые совпадения</span>
            </label>
          </div>

          <div class="query-clustering__table-wrap" data-testid="query-clustering-results-table"></div>
        </section>
      </main>
  `;

  return renderAppPageShell({
    activeNav: "query-clustering",
    pageTitle: "Кластеризация запросов",
    pageSubtitle: "Загрузка CSV с фразами, распределение по кластерам, экспорт XLSX и передача в cluster-meta",
    mainHtml,
    testId: "query-clustering-page-root",
  });
}
