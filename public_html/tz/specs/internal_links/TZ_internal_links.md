# TZ: internal_links (волна 10)

> PageRank по графу внутренних ссылок и отчёт с рекомендациями перелинковки (донор → цель → анкор). Фразы и приоритет целей — из Google Таблицы (формат cluster-meta).

## Назначение

Краул сайта → граф ссылок с анкорами → расчёт PageRank → рекомендации: с какой страницы поставить ссылку, на какую, какой анкор. Отдельная страница `/internal-links`.

## Scope

| # | Функция |
|---|---------|
| P1 | Извлечение внутренних ссылок с анкорами, построение графа |
| P2 | PageRank (`src/core/pagerank.ts`) |
| P3 | Целевые страницы из Google Таблицы (кластеры + подбор URL) |
| P4 | Рекомендации ссылок (донор / цель / анкор) |
| P5 | API `POST /api/audit/internal-links` (+ NDJSON progress) |
| P6 | PDF `POST /api/audit/internal-links-report` |
| P7 | UI `/internal-links`: таблицы PageRank и рекомендаций, PDF |

## Coverage matrix

| Требование | TASK |
|------------|------|
| P1, граф, fetch | TASK_01 |
| P2 PageRank core | TASK_02 |
| P3–P4 рекомендации, оркестратор | TASK_03 |
| P5 API | TASK_04 |
| P6 PDF | TASK_05 |
| P7 UI + клиент | TASK_06 |
| Тесты | TASK_07 |
| Docs, cleanup | TASK_08 |

## Non-goals

- Personalized PageRank, внешние ссылки
- Автовнедрение ссылок на сайт
- Новый формат Google Таблицы
- JS-рендер ссылок (как в остальных аудитах)
