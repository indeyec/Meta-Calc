# Архитектура — сервер (волны 2–5)

> As-built для Node API: краулер, извлечение meta (+ H1), scoring 90/10, gap-аудит, SEO-чеклист + PDF, cluster-meta аудит, аудит одной страницы.

## Слои

```mermaid
flowchart TB
  subgraph browser [Browser]
    auditClient["src/api/audit-client.ts"]
    auditUi["src/ui/audit.ts"]
    auditUi --> auditClient
  end
  subgraph node [Node API server/]
    app["app.ts"]
    routes["routes/"]
    crawler["crawler/"]
    scoring["scoring/"]
    pdf["pdf/"]
    app --> routes
    routes --> crawler
    routes --> scoring
    routes --> pdf
    scoring --> core["src/core/matchers.ts"]
  end
  auditClient -->|"POST /api/*"| app
```

| Слой | Путь | Зависимости | Ответственность |
|------|------|-------------|-----------------|
| Entry | `server/index.ts` | `app`, `config` | HTTP-сервер, `loadConfig` |
| Router | `server/app.ts` | `routes/*` | Маршрутизация, 404, обработка ошибок |
| Routes | `server/routes/` | crawler, scoring, pdf | HTTP-обработчики API |
| Crawler | `server/crawler/` | — | Обнаружение URL, загрузка HTML, парсинг meta |
| Scoring | `server/scoring/` | `src/core/matchers` | Балл 90/10 по фразам |
| PDF | `server/pdf/` | scoring | Генерация отчёта (pdfkit) |

**Правило:** scoring переиспользует матчеры волны 1 (`getPhraseMarks`, `phraseMatchesKeyword`).

## API

| Метод | Путь | Модуль | Назначение |
|-------|------|--------|------------|
| GET | `/api/health` | `routes/health.ts` | Проверка доступности API |
| GET | `/api/report/projects` | `routes/report-projects.ts` | Список проектов с report.avroraweb.beget.tech |
| POST | `/api/crawl/discover` | `routes/crawl.ts` | Обнаружение URL (sitemap + BFS) |
| POST | `/api/crawl/meta` | `routes/crawl-meta.ts` | Batch-загрузка страниц, извлечение meta |
| POST | `/api/audit/score` | `routes/audit-score.ts` | Scoring 90/10 по фразам и страницам |
| POST | `/api/audit/page` | `routes/audit-page.ts` | Аудит одной страницы (meta + H1 + топ-4 ВЧ) |
| POST | `/api/audit/report` | `routes/audit-report.ts` | PDF-отчёт scoring 90/10 (`application/pdf`) |
| POST | `/api/audit/gap` | `routes/audit-gap.ts` | Gap-аудит: релевантные недостающие фразы по страницам |
| POST | `/api/audit/gap-report` | `routes/audit-gap-report.ts` | PDF gap-отчёт (`application/pdf`) |
| POST | `/api/audit/checklist` | `routes/audit-checklist.ts` | SEO-чеклист: 189 пунктов, auto + manual |
| POST | `/api/audit/checklist-report` | `routes/audit-checklist-report.ts` | PDF SEO-чеклиста (`application/pdf`) |
| POST | `/api/audit/cluster-meta` | `routes/audit-cluster-meta.ts` | Аудит meta по кластерам из Google Таблицы |
| POST | `/api/audit/seo-pipeline` | `routes/audit-seo-pipeline.ts` | SEO Pipeline: cluster-meta → gap → контент-бриф |
| POST | `/api/audit/content-brief-report` | `routes/audit-content-brief-report.ts` | PDF контент-брифа (`application/pdf`) |
| POST | `/api/audit/site-quality` | `routes/audit-site-quality.ts` | Site-wide аудит качества meta |
| POST | `/api/audit/site-quality-report` | `routes/audit-site-quality-report.ts` | PDF качества сайта (`application/pdf`) |
| POST | `/api/audit/internal-links` | `routes/audit-internal-links.ts` | PageRank и рекомендации перелинковки (NDJSON progress) |
| POST | `/api/audit/internal-links-report` | `routes/audit-internal-links-report.ts` | PDF PageRank и перелинковки (`application/pdf`) |

Тело запросов — JSON (`server/http/read-json-body.ts`, `server/audit/parse-input.ts`).

## Краулер

| Файл | Назначение |
|------|------------|
| `discover.ts` | Оркестрация: robots.txt → sitemap → BFS по ссылкам same-origin |
| `sitemap.ts` | Парсинг sitemap и sitemap index |
| `links.ts` | Извлечение `<a href>` из HTML (URL и анкоры) |
| `url.ts` | Нормализация и фильтрация URL |
| `meta.ts` | Парсинг `<title>`, `<meta name="description|keywords">`, `<h1>` |
| `fetch-meta.ts` | HTTP-загрузка страниц с обработкой ошибок |

Лимит страниц: `CRAWL_MAX_PAGES` (по умолчанию 100) — `server/config.ts`.

## Report projects

| Файл | Назначение |
|------|------------|
| `server/report/fetch-projects.ts` | Загрузка HTML с allowlist хоста `report.avroraweb.beget.tech` |
| `server/report/parse-projects-html.ts` | Парсинг `.projects__item > a` |
| `server/report/normalize-site-label.ts` | Нормализация URL из текста ссылки |
| `server/routes/report-projects.ts` | `GET /api/report/projects` |

Переменная окружения: `REPORT_PROJECTS_URL` (по умолчанию `http://report.avroraweb.beget.tech/`).

## Scoring 90/10

- Для каждой фразы: title → 0.9, только description → 0.1, оба → 0.9 (title приоритетнее).
- Итоговый балл страницы: среднее по фразам, шкала 0–100.
- Keywords — отдельный coverage (%), **не** входит в 90/10.

Реализация: `server/scoring/score.ts`.

## PDF-отчёты

| Файл | Назначение |
|------|------------|
| `server/pdf/report.ts` | Scoring 90/10: сводка, таблица страниц, детали по фразам |
| `server/pdf/gap-report.ts` | Gap-аудит: сводка, двухколоночный список (страница \| недостающие фразы) |
| `server/pdf/checklist-report.ts` | SEO-чеклист: титул page--start → сводка → секции/пункты |
| `server/pdf/content-brief-report.ts` | Контент-бриф: сводка по кластерам, топ фраз, рекомендуемый H1 |
| `server/pdf/site-quality-report.ts` | Качество meta сайта: сводка + таблица страниц |

Шрифт Roboto для кириллицы (`server/pdf/fonts/`).  
Титул чеклиста: бренд + контакты из `REPORT_CONTACT_*` (если пусто — только бренд).  
Плейсхолдеры: [`.env.example`](../../.env.example).

## Cluster-meta (волна 5)

| Файл | Назначение |
|------|------------|
| `server/routes/audit-cluster-meta.ts` | `POST /api/audit/cluster-meta` |
| `server/sheets/parse-clusters.ts` | Парсинг Google Таблицы (CSV export) |
| `server/audit/cluster-match.ts` | Подбор URL для кластеров без URL |
| `server/audit/run-cluster-meta-audit.ts` | Оркестратор: таблица → аудит страниц → suggestions |
| `server/audit/page-audit.ts` | Аудит одной страницы (переиспользуется) |

Клиент: `src/api/cluster-meta-client.ts`. UI: `/cluster-meta-report` (`cluster-meta-report-page.ts` + `cluster-meta-report-render.ts`).

## SEO Pipeline (волна 7)

| Файл | Назначение |
|------|------------|
| `server/routes/audit-seo-pipeline.ts` | `POST /api/audit/seo-pipeline` |
| `server/routes/audit-content-brief-report.ts` | `POST /api/audit/content-brief-report` (PDF) |
| `server/routes/audit-content-brief-xlsx.ts` | `POST /api/audit/content-brief-xlsx` |
| `server/audit/run-seo-pipeline.ts` | Оркестратор: cluster-meta → gap по кластерам → контент-бриф |
| `server/audit/content-brief.ts` | Генератор контент-брифа (топ-7 фраз, H1, лимиты title/description) |
| `server/audit/export-content-brief-xlsx.ts` | Экспорт брифа в XLSX (листы «Сводка», «Фразы») |
| `server/audit/parse-content-brief-export.ts` | Парсинг тела запроса экспорта |
| `server/pdf/content-brief-report.ts` | PDF контент-брифа |
| `shared/seo-pipeline/types.ts` | Типы результата pipeline |

Клиент: `src/api/seo-pipeline-client.ts`. UI: `/seo-pipeline` (`seo-pipeline-page.ts`, wizard 4 шага). Импорт кластеров из localStorage-сессии кластеризации (`seo-pipeline-session.ts`).

## Site quality (волна 8)

| Файл | Назначение |
|------|------------|
| `server/routes/audit-site-quality.ts` | `POST /api/audit/site-quality` |
| `server/routes/audit-site-quality-report.ts` | `POST /api/audit/site-quality-report` (PDF) |
| `server/audit/site-quality-audit.ts` | Краул → `computePageQuality` на каждой странице |
| `server/pdf/site-quality-report.ts` | PDF отчёта качества |

Клиент: `runSiteQualityAudit`, `downloadSiteQualityReport` в `audit-client.ts`. UI: режим `site-quality-audit` на главной (`site-quality-audit.ts`).

## Internal links / PageRank (волна 10)

| Файл | Назначение |
|------|------------|
| `server/routes/audit-internal-links.ts` | `POST /api/audit/internal-links` |
| `server/routes/audit-internal-links-report.ts` | `POST /api/audit/internal-links-report` (PDF) |
| `server/audit/run-internal-links-audit.ts` | Оркестратор: таблица → краул → граф → PR → рекомендации |
| `server/audit/internal-links-recommendations.ts` | PageRank-таблица, цели из кластеров, рекомендации ссылок |
| `server/audit/build-link-graph.ts` | Построение графа из исходящих ссылок |
| `server/crawler/fetch-pages-with-links.ts` | Batch-загрузка HTML + meta + исходящие ссылки с анкорами |
| `src/core/pagerank.ts` | Итеративный PageRank (damping 0.85) |
| `server/pdf/internal-links-report.ts` | PDF отчёта |
| `shared/internal-links/types.ts` | Типы результата |

Клиент: `src/api/internal-links-client.ts`. UI: `/internal-links` (`internal-links-page.ts`). Фразы и цели — Google Таблица (формат cluster-meta).

## Gap-аудит (волна 4)

`server/audit/gap-audit.ts` — для каждой страницы сайта:

1. Краул (discover + fetch meta) — переиспользование `crawler/`.
2. Релевантность фразы к странице — `isPhraseRelevantToPage` из `src/core/relevance.ts` (леммы, LSI, интент).
3. Покрытие meta — title, description, keywords, H1 (через матчеры волны 1).
4. Результат: сниппет страницы + список релевантных, но неиспользованных фраз (сортировка по частоте ↓).

Scoring 90/10 (`POST /api/audit/score`) сохранён параллельно — отдельная кнопка в UI.

## Клиент и dev-прокси

| Файл | Назначение |
|------|------------|
| `src/api/config.ts` | `API_BASE` (`VITE_API_BASE` или пустая строка → same-origin) |
| `src/api/audit-client.ts` | discover → meta → score; gap-аудит; скачивание PDF (scoring и gap) |
| `src/api/checklist-client.ts` | SEO-чеклист + `downloadChecklistReport` (PDF) |
| `src/api/cluster-meta-client.ts` | Аудит meta по Google Таблице + кэш отчёта |
| `src/api/seo-pipeline-client.ts` | SEO Pipeline + экспорт брифа XLSX/PDF |
| `vite.config.ts` | Proxy `/api` → `http://127.0.0.1:3001` в dev |

Локальная разработка: `npm run dev` (Vite) + `npm run dev:server` (API на порту 3001).

Production: `npm start` — сборка `dist/` + сервер с раздачей статики и API (`STATIC_DIR=dist`, `HOST=0.0.0.0`). Инструкция: [`docs/runbooks/deploy-node.md`](../runbooks/deploy-node.md).

## Конфигурация

| Переменная | По умолчанию | Назначение |
|------------|--------------|------------|
| `PORT` | `3001` | Порт API |
| `HOST` | `127.0.0.1` | Хост API (`0.0.0.0` в `npm start`) |
| `STATIC_DIR` | `dist` если есть `index.html`, иначе — | Папка статики; `0`/`false` — только API |
| `CRAWL_MAX_PAGES` | `100` | Лимит страниц при крауле |
| `REPORT_CONTACT_EMAIL` | — | Email на титуле PDF чеклиста |
| `REPORT_CONTACT_PHONE` | — | Телефон на титуле PDF чеклиста |
| `REPORT_CONTACT_SITE` | — | Сайт на титуле PDF чеклиста |

## Тестирование

| Область | Файлы | Среда |
|---------|-------|-------|
| API | `server/app.test.ts` | Vitest (node) |
| Crawler | `server/crawler/*.test.ts` | Vitest (node) |
| Scoring | `server/scoring/score.test.ts` | Vitest (node) |
| PDF | `server/pdf/report.test.ts`, …, `server/pdf/site-quality-report.test.ts` | Vitest (node) |
| Gap-аудит | `server/audit/gap-audit.test.ts` | Vitest (node) |
| Cluster-meta | `server/audit/run-cluster-meta-audit.test.ts`, `server/sheets/parse-clusters.test.ts` | Vitest (node) |
| SEO Pipeline | `server/audit/run-seo-pipeline.test.ts`, … | Vitest (node) |
| Site quality | `server/audit/site-quality-audit.test.ts` | Vitest (node) |
| Клиент | `src/api/audit-client.test.ts`, `src/api/checklist-client.test.ts`, `src/api/seo-pipeline-client.test.ts` | Vitest + happy-dom |

Typecheck сервера: `tsconfig.server.json` (без DOM).

## Границы волн 2–5

- Нет персистентности, авторизации, очередей задач.
- Краулер — синхронный batch в рамках одного запроса (без фоновых job).
- Аудит одной страницы: `POST /api/audit/page` — загрузка HTML, извлечение meta + H1, проверка покрытия фраз с частотностью.
- Gap-аудит: LSI — ко-встречаемость стемов в загруженном списке фраз; интенты — commercial / informational / navigational.
- SEO-чеклист: auto + manual пункты; PDF с титулом page--start.
- Cluster-meta: Google Таблица → кластеры с URL / suggestions; HTML-отчёт на отдельной странице (без PDF cluster-meta).
- SEO Pipeline: импорт кластеров из сессии кластеризации → сквозной аудит → контент-бриф; экспорт XLSX/PDF брифа.
- Site quality: site-wide `computePageQuality` по списку фраз; таблица страниц + PDF.
- Production-деплой: `npm start` (статика + API) или статика `ready-site/` + отдельный API (`VITE_API_BASE`).
