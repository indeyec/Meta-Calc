# TZ: query_clustering (волна 6)

> Кластеризация ключевых запросов из CSV по заданным кластерам (имя + seed-фразы). Клиентская обработка, экспорт XLSX / Google Sheet CSV.

## Назначение

SEO-специалист загружает несколько CSV (фраза + частотность), задаёт кластеры с опорными фразами, получает распределение запросов и экспорт.

## Scope

| # | Функция |
|---|---------|
| B1 | Кнопка на главной → `/query-clustering` |
| B2 | Загрузка нескольких CSV |
| B3 | CRUD кластеров: имя + seeds |
| B4 | Автораспределение в лучший кластер |
| B5 | Экспорт XLSX |
| D1–D10 | Предпросмотр, ручное переназначение, дедуп, источник, score, сводка, JSON шаблоны, XLSX листы, валидация, экспорт для cluster-meta |
| A–G | Интент, минус-слова, автоподсказка seeds, рекомендуемый URL, фильтр, localStorage |
| U1–U2 | Drag-and-drop, опциональный порог score |

## Архитектура

- Core: `src/core/query-clustering/` — без Node API
- UI: `src/ui/query-clustering-*.ts`, маршрут `/query-clustering`
- Типы: `shared/query-clustering/types.ts`
- Зависимость: `xlsx` (TASK_02)

## Coverage matrix

| Требование | TASK |
|------------|------|
| Core: parse, dedupe, minus-words, score, assign, intent, suggest-seeds | TASK_01 |
| export-xlsx, export-sheet-csv, JSON шаблоны | TASK_02 |
| UI: upload, CRUD, preview, filter, session, переключатели | TASK_03 |
| Интеграция cluster-meta (deep-link) | TASK_04 |
| Навигация: layout + main.ts | TASK_05 |
| UI-тесты, smoke | TASK_06 |
| Cleanup, docs | TASK_07 |

## Non-goals

- Wordstat / внешние API частотности
- Серверная обработка CSV
