export const CLUSTER_META_SHEET_GUIDE_SELECTORS = {
  root: '[data-testid="cluster-meta-sheet-guide"]',
} as const;

const EXAMPLE_ROWS: Array<{ cluster: string; frequency: string; url: string }> = [
  {
    cluster: "диваны",
    frequency: "100 000",
    url: "https://example.com/divany",
  },
  {
    cluster: "купить диван",
    frequency: "694 225",
    url: "",
  },
  {
    cluster: "диван недорого",
    frequency: "85 545",
    url: "",
  },
];

function renderExampleRow(
  row: { cluster: string; frequency: string; url: string },
  options: { muted?: boolean } = {},
): string {
  const mutedClass = options.muted ? " cluster-meta-sheet-guide__cell--muted" : "";

  return `
    <div class="cluster-meta-sheet-guide__row${options.muted ? " cluster-meta-sheet-guide__row--muted" : ""}">
      <span class="cluster-meta-sheet-guide__cell cluster-meta-sheet-guide__cell--cluster${mutedClass}">${row.cluster || " "}</span>
      <span class="cluster-meta-sheet-guide__cell cluster-meta-sheet-guide__cell--frequency${mutedClass}">${row.frequency || " "}</span>
      <span class="cluster-meta-sheet-guide__cell cluster-meta-sheet-guide__cell--url${mutedClass}">${row.url || " "}</span>
    </div>
  `;
}

export function renderClusterMetaSheetGuide(): string {
  const exampleRows = [
    ...EXAMPLE_ROWS.map((row) => renderExampleRow(row)),
    renderExampleRow({ cluster: "", frequency: "", url: "" }, { muted: true }),
    renderExampleRow({
      cluster: "кровати",
      frequency: "50 000",
      url: "",
    }),
    renderExampleRow({
      cluster: "купить кровать",
      frequency: "12 000",
      url: "",
    }),
  ].join("");

  return `
    <section
      class="cluster-meta-sheet-guide audit-block"
      data-testid="cluster-meta-sheet-guide"
      aria-label="Формат Google Таблицы"
    >
      <h3 class="audit-block__title">Формат Google Таблицы</h3>
      <p class="panel__hint">
        Три колонки без общего заголовка: <strong>кластер</strong>, <strong>частотность</strong>, <strong>URL</strong>.
        Каждый кластер — отдельный блок строк; блоки разделяйте пустой строкой.
      </p>

      <ul class="cluster-meta-sheet-guide__rules">
        <li>Первая строка блока — название кластера, его частотность и URL целевой страницы.</li>
        <li>Следующие строки — ключевые фразы кластера и их частотность; колонка URL пустая.</li>
        <li>Частотность — целое число; пробелы в числе допустимы (например, <code>694 225</code>).</li>
        <li>URL у кластера можно оставить пустым — сервис предложит подходящую страницу после краулинга сайта.</li>
        <li>Ссылка должна вести на нужный лист таблицы (<code>#gid=...</code>) с доступом «всем, у кого есть ссылка».</li>
      </ul>

      <div class="cluster-meta-sheet-guide__table" role="table" aria-label="Пример заполнения таблицы">
        <div class="cluster-meta-sheet-guide__row cluster-meta-sheet-guide__row--head" role="row">
          <span class="cluster-meta-sheet-guide__cell" role="columnheader">Кластер</span>
          <span class="cluster-meta-sheet-guide__cell" role="columnheader">Частотность</span>
          <span class="cluster-meta-sheet-guide__cell" role="columnheader">URL</span>
        </div>
        ${exampleRows}
      </div>

      <p class="cluster-meta-sheet-guide__note">
        Тот же формат использует экспорт «CSV для cluster-meta» на странице кластеризации.
      </p>
    </section>
  `;
}
