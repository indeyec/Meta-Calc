# Карта документации

> Обновлять при добавлении файлов в `docs/` или смене границ модулей.

## Корень

| Документ | Назначение |
|----------|------------|
| [PROJECT.md](./PROJECT.md) | Паспорт проекта |
| [handoff.md](./handoff.md) | Лимиты handoff (English — навигация агента) |
| [map.md](./map.md) | Этот файл |

## Архитектура

| Шард | Тема |
|------|------|
| [architecture/overview.md](./architecture/overview.md) | Слои core/ui, поток данных, режимы UI |
| [architecture/server.md](./architecture/server.md) | Node API, краулер, scoring, gap, cluster-meta, PDF (волны 2–5) |

## Код (ключевые пути)

| Путь | Назначение |
|------|------------|
| `src/main.ts` | Точка входа браузера, маршрутизация страниц |
| `src/ui/site-nav.ts` | Навигация SEO-инструментов в шапке |
| `src/ui/report-page.ts` | Страница Report (`/report`) — проекты Авроры |
| `src/ui/report-page-render.ts` | Разметка списка проектов и кнопок инструментов |
| `src/ui/report-tool-links.ts` | Ссылки на инструменты с `?url=` для Report |
| `src/ui/site-url-query.ts` | `?url=` query и нормализация URL сайта |
| `src/api/report-client.ts` | Клиент API списка проектов Report |
| `src/ui/page-shell.ts` | Общая шапка с nav и footer |
| `src/ui/site-audit-page.ts` | Страница аудита сайта (`/site-audit`) |
| `src/ui/site-audit-render.ts` | Разметка страницы аудита сайта |
| `src/ui/cluster-meta-page.ts` | Форма Meta по кластерам (`/cluster-meta`) |
| `src/core/` | Парсинг, частоты, матчеры |
| `src/core/parse.ts` | `parsePhrasesFromText`, `parsePhrasesWithFrequency`, `computePhraseResult` |
| `src/core/matchers.ts` | Метки t/d, keywords, подсветка |
| `src/core/intent.ts` | Классификация интентов фраз и страниц (волна 4) |
| `src/core/lsi.ts` | LSI по ко-встречаемости стемов в списке фраз (волна 4) |
| `src/core/pagerank.ts` | PageRank по графу внутренних ссылок (волна 10) |
| `shared/internal-links/types.ts` | Типы PageRank и рекомендаций перелинковки |
| `src/ui/internal-links-page.ts` | Страница PageRank и перелинковки (`/internal-links`) |
| `src/ui/internal-links-render.ts` | Разметка и таблицы результатов internal-links |
| `src/api/internal-links-client.ts` | Клиент API PageRank и PDF перелинковки |
| `src/core/query-clustering/` | Кластеризация CSV: parse, dedupe, score, assign, export (волна 6) |
| `shared/query-clustering/types.ts` | Типы кластеризации запросов |
| `src/ui/app.ts` | `initApp`, оркестрация UI |
| `src/ui/audit.ts` | Рендер аудита: прогресс, таблица, PDF |
| `src/ui/audit-input.ts` | Превью фраз с частотностью (правый блок) |
| `src/ui/gap-audit.ts` | Gap-аудит: сводка, двухколоночный список, PDF |
| `src/ui/site-quality-audit.ts` | Аудит качества meta сайта: сводка, таблица, PDF |
| `src/ui/page-audit.ts` | Рендер аудита одной страницы |
| `src/api/config.ts` | `API_BASE` для клиента аудита |
| `src/api/audit-client.ts` | Клиент API аудита (discover, meta, score, gap, PDF) |
| `src/ui/layout.ts` | Разметка главной (калькулятор), переключение режимов |
| `src/ui/checklist-page.ts` | Страница отчёта SEO-чеклиста (`/checklist`) |
| `src/ui/geo-aio-checklist-page.ts` | Страница GEO/AEO/AIO-аудита (`/geo-aio-checklist`) |
| `src/ui/cluster-meta-report-page.ts` | Страница отчёта meta по кластерам (`/cluster-meta-report`) |
| `src/ui/cluster-meta-report-render.ts` | HTML-рендер сводки/suggestions/кластеров cluster-meta |
| `src/ui/cluster-meta-modal.ts` | Модалка подобранных URL для кластеров без URL |
| `src/ui/query-clustering-page.ts` | Оркестрация страницы кластеризации (`/query-clustering`) |
| `src/ui/wordstat-minusovka-page.ts` | Страница «Минусовка Вордстат» (`/wordstat-minusovka`) |
| `src/core/wordstat-minus.ts` | Toggle и формат минус-слов для Wordstat |
| `src/ui/query-clustering-page-runtime.ts` | Типы runtime-состояния страницы кластеризации |
| `src/ui/query-clustering-render.ts` | HTML-рендер таблицы, кластеров, сводки, фильтров |
| `src/ui/query-clustering-render-shell.ts` | Разметка страницы кластеризации |
| `src/ui/query-clustering-events.ts` | Обработчики событий: upload, export, cluster-meta |
| `src/ui/query-clustering-bindings.ts` | Drag-and-drop и переназначение фраз |
| `src/ui/query-clustering-helpers.ts` | Хелперы страницы кластеризации |
| `src/ui/query-clustering-filter.ts` | Поиск и фильтр в таблице результатов |
| `src/ui/query-clustering-session.ts` | localStorage-сессия кластеризации |
| `src/ui/seo-pipeline-page.ts` | Оркестрация страницы SEO Pipeline (`/seo-pipeline`) |
| `src/ui/seo-pipeline-page-runtime.ts` | Типы runtime-состояния страницы SEO Pipeline |
| `src/ui/seo-pipeline-render-shell.ts` | Разметка wizard, шаг 1, превью кластеров |
| `src/ui/seo-pipeline-render-steps.ts` | HTML-рендер шагов meta / gap / бриф |
| `src/ui/seo-pipeline-events.ts` | Обработчики: шаги wizard, экспорт XLSX/PDF |
| `src/ui/seo-pipeline-session.ts` | Импорт кластеров из сессии кластеризации |
| `src/ui/page-audit-render.ts` | Общие HTML-хелперы сниппета и качества meta |
| `src/api/checklist-client.ts` | Клиент API SEO-чеклиста |
| `src/api/geo-aio-client.ts` | Клиент API GEO/AIO-аудита и шаблона llms.txt |
| `src/api/cluster-meta-client.ts` | Клиент API аудита meta по Google Таблице |
| `src/api/seo-pipeline-client.ts` | Клиент API SEO Pipeline и экспорта брифа |
| `shared/cluster-meta/types.ts` | Типы результата cluster-meta аудита |
| `shared/seo-pipeline/types.ts` | Типы результата SEO Pipeline |
| `shared/checklist/definitions.ts` | 189 пунктов чеклиста (21 раздел) |
| `shared/checklist/types.ts` | Типы результата SEO-чеклиста |
| `shared/geo-aio-checklist/definitions.ts` | 99 пунктов GEO/AEO/AIO-чеклиста (9 разделов + доп.) |
| `shared/geo-aio-checklist/manual-hints.ts` | Подсказки для ручных пунктов (раздел I и др.) |
| `shared/geo-aio-checklist/prompt-bank.ts` | Шаблоны промптов для мониторинга ИИ-выдачи |
| `shared/geo-aio-checklist/types.ts` | Типы результата GEO/AIO-аудита |
| `shared/geo-aio-checklist/scoring.ts` | Взвешенный балл P0/P1/P2 |
| `src/ui/columns.ts` | Рендер левой и средней колонок |
| `src/ui/styles.ts` | Инжект CSS |
| `shared/workspace/types.ts` | Типы локальных проектов (волна 9) |
| `src/ui/workspace-store.ts` | CRUD проектов, autosave в `localStorage` |
| `src/ui/workspace-picker.ts` | UI выбора проекта на главной |
| `src/ui/workspace-export.ts` | Экспорт / импорт проекта как JSON |
| `src/ui/workspace-dashboard.ts` | Дашборд метрик проекта (покрытие t/d, счётчики) |
| `server/` | Node API (волна 2) |
| `server/index.ts` | Точка входа API-сервера |
| `server/app.ts` | HTTP-роутинг |
| `server/crawler/` | Обнаружение URL (sitemap + BFS), извлечение meta |
| `server/scoring/` | Scoring 90/10 — покрытие фраз в title/description |
| `server/pdf/report.ts` | PDF scoring-отчёт (волна 2) |
| `server/pdf/gap-report.ts` | PDF gap-отчёт (волна 4) |
| `server/pdf/checklist-report.ts` | PDF SEO-чеклиста (волна 5) |
| `server/pdf/geo-aio-report.ts` | PDF GEO/AIO-аудита |
| `server/pdf/content-brief-report.ts` | PDF контент-брифа (волна 7) |
| `server/pdf/site-quality-report.ts` | PDF аудита качества сайта (волна 8) |
| `server/pdf/internal-links-report.ts` | PDF PageRank и перелинковки (волна 10) |
| `server/routes/crawl.ts` | `POST /api/crawl/discover` |
| `server/routes/crawl-meta.ts` | `POST /api/crawl/meta` |
| `server/routes/audit-score.ts` | `POST /api/audit/score` |
| `server/routes/audit-page.ts` | `POST /api/audit/page` |
| `server/routes/audit-gap.ts` | `POST /api/audit/gap` |
| `server/routes/audit-gap-report.ts` | `POST /api/audit/gap-report` |
| `server/routes/audit-report.ts` | `POST /api/audit/report` |
| `server/routes/audit-checklist.ts` | `POST /api/audit/checklist` |
| `server/routes/audit-checklist-report.ts` | `POST /api/audit/checklist-report` |
| `server/routes/audit-geo-aio.ts` | `POST /api/audit/geo-aio` |
| `server/routes/audit-geo-aio-report.ts` | `POST /api/audit/geo-aio-report` |
| `server/routes/audit-cluster-meta.ts` | `POST /api/audit/cluster-meta` |
| `server/routes/audit-seo-pipeline.ts` | `POST /api/audit/seo-pipeline` |
| `server/routes/audit-content-brief-report.ts` | `POST /api/audit/content-brief-report` |
| `server/routes/audit-content-brief-xlsx.ts` | `POST /api/audit/content-brief-xlsx` |
| `server/routes/audit-site-quality.ts` | `POST /api/audit/site-quality` |
| `server/routes/audit-site-quality-report.ts` | `POST /api/audit/site-quality-report` |
| `server/routes/audit-internal-links.ts` | `POST /api/audit/internal-links` |
| `server/routes/report-projects.ts` | `GET /api/report/projects` — парсинг проектов Авроры |
| `server/report/parse-projects-html.ts` | Парсер HTML списка проектов |
| `server/report/fetch-projects.ts` | Загрузка и валидация источника проектов |
| `server/audit/run-internal-links-audit.ts` | Оркестратор PageRank и перелинковки |
| `server/audit/internal-links-recommendations.ts` | PageRank-таблица и рекомендации ссылок |
| `server/audit/build-link-graph.ts` | Построение графа внутренних ссылок |
| `server/crawler/fetch-pages-with-links.ts` | Загрузка страниц с исходящими ссылками и анкорами |
| `server/audit/run-seo-pipeline.ts` | Оркестратор SEO Pipeline (волна 7) |
| `server/audit/site-quality-audit.ts` | Site-wide аудит качества meta |
| `server/audit/content-brief.ts` | Генератор контент-брифа по кластерам |
| `server/audit/export-content-brief-xlsx.ts` | Экспорт контент-брифа в XLSX |
| `server/audit/parse-content-brief-export.ts` | Парсинг тела запроса экспорта брифа |
| `server/sheets/` | Парсинг Google Таблицы (CSV export) |
| `server/audit/cluster-match.ts` | Подбор URL для кластера без URL |
| `server/audit/run-cluster-meta-audit.ts` | Оркестратор cluster-meta аудита |
| `server/audit/checklist/` | SEO-чеклист: snapshot, проверки, оркестратор |
| `server/audit/geo-aio-checklist/` | GEO/AIO-аудит: snapshot, 71 auto-проверок, оркестратор |
| `server/crawler/parse-html.ts` | Расширенный парсинг HTML (OG, schema, сигналы контента) |
| `server/audit/page-audit.ts` | Аудит одной страницы (H1, топ-4 ВЧ) |
| `server/audit/gap-audit.ts` | Gap-аудит: релевантные недостающие фразы (волна 4) |
| `index.html` | HTML-оболочка Vite |
| `vite.config.ts` | Vite (build + Vitest) |
| `hosting-templates/.htaccess` | Шаблон Apache для Beget |
| `ready-site/` | Артефакт `npm run build:hosting` (в `.gitignore`) |
| `scripts/copy-hosting.mjs` | Сборка и подготовка `ready-site/` |
| `eslint.config.js` | ESLint flat config |

## Разработка

| Документ | Тема |
|----------|------|
| [../README.md](../README.md) | Быстрый старт, команды, использование |
| [../AGENTS.md](../AGENTS.md) | Навигация агента, команды проверки |

## Runbooks

| Документ | Тема |
|----------|------|
| [runbooks/deploy-beget.md](./runbooks/deploy-beget.md) | Статика на Beget (без аудита) |
| [runbooks/deploy-node.md](./runbooks/deploy-node.md) | Публикация с аудитом (Node.js) |
| [runbooks/archive-project.md](./runbooks/archive-project.md) | Подготовка ZIP-архива исходников |

## Агент и ТЗ

| Путь | Назначение |
|------|------------|
| `PROJECT_STATUS.md` | Handoff сессии |
| `.cursor/rules/` | Правила Cursor |
| `tz/specs/meta_calculator/` | Спека meta_calculator |
| `tz/specs/query_clustering/` | Спека query_clustering (волна 6) |
| `tz/specs/seo_pipeline/` | Спека seo_pipeline (волна 7) |
| `tz/specs/site_quality/` | Спека site_quality (волна 8) |
| `tz/specs/reporting_workspace/` | Спека reporting_workspace (волна 9) |
| `tz/status/meta_calculator/` | Статус темы, checkpoint |
| `tz/status/query_clustering/` | Статус query_clustering |
| `tz/status/seo_pipeline/` | Статус seo_pipeline |
| `tz/status/site_quality/` | Статус site_quality |
| `tz/status/reporting_workspace/` | Статус reporting_workspace |
| `tz/tasks/meta_calculator/` | Задачи (TASK_01 … TASK_31) |
| `tz/tasks/query_clustering/` | Задачи (TASK_01 … TASK_07) |
| `tz/tasks/seo_pipeline/` | Задачи (TASK_01 … TASK_06) |
| `tz/tasks/site_quality/` | Задачи (TASK_01 … TASK_05) |
| `tz/tasks/reporting_workspace/` | Задачи (TASK_01 … TASK_05) |
| `tz/BOARD.md` | Доска ТЗ |
