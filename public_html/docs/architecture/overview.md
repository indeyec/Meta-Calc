# Архитектура — обзор

> As-built для клиентского калькулятора фраз и UI аудита. Серверный слой — [`server.md`](./server.md).

## Слои

```mermaid
flowchart TB
  subgraph browser [Browser]
    main["src/main.ts"]
    ui["src/ui/"]
    core["src/core/"]
    main --> ui
    ui --> core
  end
```

| Слой | Путь | Зависимости | Ответственность |
|------|------|-------------|-----------------|
| Entry | `src/main.ts` | `ui` | Монтирование `#app`, вызов `initApp` |
| UI | `src/ui/` | `core` | DOM, состояния, стили, рендер колонок |
| Core | `src/core/` | — | Парсинг, частоты, матчеры meta-полей |

**Правило:** `core` не импортирует `ui` и не обращается к DOM.

## Модули core

| Файл | Экспорт | Назначение |
|------|---------|------------|
| `parse.ts` | `parsePhrasesFromText`, `extractWordsFromText`, `computePhraseResult` | Строки для левой колонки; слова из всех строк — частота в средней колонке |
| `matchers.ts` | `getPhraseMarks`, `getKeywordHighlightedIndices`, … | Сопоставление фраз с title/description (корень слова, Snowball Russian) и keywords (точное совпадение, case-sensitive) |
| `intent.ts` | `classifyPhraseIntent`, `classifyPageIntent`, … | Интенты фраз и страниц: commercial / informational / navigational (волна 4) |
| `lsi.ts` | `buildLsiIndex`, `expandPhraseWithLsi`, … | LSI по ко-встречаемости стемов в списке фраз (волна 4) |
| `relevance.ts` | `isPhraseRelevantToPage`, … | Релевантность фраза↔страница: леммы, LSI, интент (волна 4) |
| `query-clustering/` | `parsePhrasesCsv`, `assignPhrasesToClusters`, `exportClusteringXlsx`, … | Кластеризация CSV: дедуп, минус-слова, score, интент, экспорт (волна 6) |
| `types.ts` | `PhraseResult`, `PhraseEntry` | Типы данных колонок |

### Правила домена

- **Левая колонка:** исходные фразы (строки ввода) в порядке ввода, дубликаты сохраняются.
- **Средняя колонка:** уникальные **слова**, извлечённые из всех фраз; сортировка по `count` ↓; при равенстве — по первому появлению.
- **Регистр при подсчёте:** «Слово» и «слово» — разные фразы.
- **Метка `t`:** фраза входит в title (совпадение по корню слова; кириллица — Snowball Russian, латиница — точное совпадение токена).
- **Метка `d`:** фраза входит в description (аналогично).
- **Keywords:** поле парсится по запятым; подсветка левой колонки — только при точном совпадении фразы с элементом keywords (с учётом регистра).

## Модули ui

| Файл | Назначение |
|------|------------|
| `app.ts` | `initApp` — оркестрация: стили, shell, события, переключение режимов |
| `layout.ts` | `createAppShell`, `applyViewMode`, `SELECTORS` |
| `columns.ts` | `renderColumns` — наполнение левой и средней колонок |
| `styles.ts` / `styles.css` | Инжект CSS; в браузере — `?raw`, в Vitest — fallback с диска |
| `audit.ts` | Прогресс scoring-аудита, таблица результатов, кнопка PDF |
| `gap-audit.ts` | Gap-аудит: сводка, двухколоночный список, кнопка PDF |
| `site-quality-audit.ts` | Аудит качества meta сайта: сводка, таблица, PDF |
| `page-audit.ts` | Аудит одной страницы: сниппет, H1-проверки, топ-4 ВЧ |
| `page-audit-render.ts` | Общие HTML-хелперы сниппета и качества meta |
| `checklist-page.ts` | Страница SEO-чеклиста (`/checklist`) + скачивание PDF |
| `cluster-meta-report-page.ts` | Страница отчёта meta по кластерам (`/cluster-meta-report`) |
| `cluster-meta-report-render.ts` | Рендер сводки, suggestions и карточек кластеров |
| `cluster-meta-modal.ts` | Модалка подобранных URL |
| `query-clustering-page.ts` | Оркестрация страницы кластеризации (`/query-clustering`) |
| `query-clustering-page-runtime.ts` | Типы runtime-состояния страницы |
| `query-clustering-render.ts` | Рендер таблицы, кластеров, сводки, фильтров |
| `query-clustering-render-shell.ts` | Разметка страницы кластеризации |
| `query-clustering-events.ts` | Обработчики: upload, export, cluster-meta |
| `query-clustering-bindings.ts` | Drag-and-drop, переназначение фраз |
| `query-clustering-helpers.ts` | Хелперы страницы |
| `query-clustering-filter.ts` | Поиск и фильтр результатов |
| `query-clustering-session.ts` | localStorage-сессия кластеризации |
| `seo-pipeline-page.ts` | Страница SEO Pipeline (`/seo-pipeline`) — wizard |
| `seo-pipeline-page-runtime.ts` | Типы runtime-состояния SEO Pipeline |
| `seo-pipeline-render-shell.ts` | Разметка wizard, шаг 1, превью кластеров |
| `seo-pipeline-render-steps.ts` | Рендер шагов meta / gap / бриф |
| `seo-pipeline-events.ts` | Обработчики шагов и экспорта XLSX/PDF |
| `seo-pipeline-session.ts` | Импорт кластеров из сессии кластеризации |
| `workspace-store.ts` | CRUD проектов, autosave в `localStorage` (волна 9) |
| `workspace-picker.ts` | UI выбора проекта: создать, переключить, удалить |
| `workspace-export.ts` | Экспорт / импорт проекта как JSON |
| `workspace-dashboard.ts` | Дашборд метрик: покрытие t/d, счётчики фраз |
| `audit-input.ts` | Превью фраз с частотностью (правый блок) |
| `types.ts` | `ViewMode`, `AppState` |
| `index.ts` | Публичный API слоя UI |

Клиенты API: `src/api/audit-client.ts` (scoring, gap, page, PDF), `checklist-client.ts`, `cluster-meta-client.ts`, `seo-pipeline-client.ts` — см. [`server.md`](./server.md).

Маршруты (`src/main.ts`): `/` → `initApp`; `/checklist` → чеклист; `/cluster-meta-report` → отчёт cluster-meta; `/query-clustering` → кластеризация запросов; `/seo-pipeline` → SEO Pipeline wizard.

### Состояния UI

```mermaid
stateDiagram-v2
  [*] --> input: initApp
  input --> result: Рассчитать
  result --> input: Изменить список
  input --> audit: Проверить сайт (90/10)
  input --> gap-audit: Gap-аудит
  input --> page-audit: Проверить страницу
  audit --> input: Назад
  gap-audit --> input: Назад
  page-audit --> input: Назад
```

| Режим | Видимость | Поведение |
|-------|-----------|-----------|
| `input` | textarea, URL, кнопки аудита | Кнопки disabled при пустом вводе / URL |
| `result` | три колонки + meta-панель + «Изменить список» | Live-обновление меток при вводе в meta-поля |
| `audit` | прогресс, сводка, таблица scoring, «Скачать PDF» | Scoring 90/10; «Назад» → `input` |
| `gap-audit` | прогресс, сводка, двухколоночный список, «Скачать PDF» | Релевантные недостающие фразы; «Назад» → `input` |
| `site-quality-audit` | прогресс, сводка, таблица баллов, «Скачать PDF» | Качество meta по сайту; «Назад» → `input` |
| `page-audit` | сниппет, H1-проверки, топ-4 ВЧ | Аудит одной страницы; «Назад» → `input` |

## Поток данных (режим result)

1. `phraseText` сохраняется при нажатии «Рассчитать».
2. `renderColumns(container, phraseText, meta)` вызывает `computePhraseResult`.
3. Для каждой уникальной фразы — `getPhraseMarks` по текущим title/description.
4. Для левой колонки — `getKeywordHighlightedIndices` по keywords.
5. При `input` в meta-полях — повторный `renderColumns` без смены режима.

## Тестирование

| Область | Файлы тестов | Среда |
|---------|--------------|-------|
| Core | `src/core/*.test.ts` | Vitest (node) |
| UI | `src/ui/*.test.ts` | Vitest + happy-dom |

Конфигурация: `vite.config.ts` (секция `test`). App typecheck исключает `*.test.ts` (`tsconfig.json`).

## Границы клиента

- Нет серверной персистентности и авторизации. Клиентское хранение: `localStorage` (проекты workspace, сессия кластеризации), `sessionStorage` (кэш cluster-meta отчёта).
- Клиентский роутинг по `pathname`: `/`, `/checklist`, `/cluster-meta-report`, `/query-clustering`, `/seo-pipeline`.
- Стили — инлайн через `<style>`, без CSS-in-JS библиотек.
- Кластеризация запросов: localStorage (`query-clustering-session`), без серверного API.

Серверный слой (`server/`) — см. [`server.md`](./server.md).
