# TASK_12 — Извлечение meta со страниц

**Волна:** 2 · **Статус:** done

## Checklist

- [x] `server/crawler/meta.ts` — парсинг title, description, keywords из HTML
- [x] `fetchPagesMeta` — загрузка страниц и batch-извлечение meta (mock fetch в тестах)
- [x] `POST /api/crawl/meta` — JSON `{ urls }` → `{ pages, stats }`
- [x] Unit-тесты: парсинг HTML, batch fetch, API endpoint (Vitest, node)
- [x] `npm test` · `npm run typecheck` — 0 регрессий; `eslint server/` — ok
- [x] Обновить `docs/map.md`, `AGENTS.md`

## Outcome

- **Done:** Парсинг `<title>` и `<meta name="description|keywords">` из HTML; batch-загрузка страниц с обработкой ошибок. API `POST /api/crawl/meta` с лимитом `CRAWL_MAX_PAGES`.
- **Paths:** `server/crawler/meta.ts`, `server/crawler/meta-types.ts`, `server/crawler/fetch-meta.ts`, `server/routes/crawl-meta.ts`, `server/app.ts`
- **Tests:** `npm test` — 78 passed (+10 meta); `npm run typecheck` — ok; `eslint server/` — ok
