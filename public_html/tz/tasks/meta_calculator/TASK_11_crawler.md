# TASK_11 — Краулер (sitemap + BFS)

**Волна:** 2 · **Статус:** done

## Checklist

- [x] `server/crawler/` — обнаружение URL: sitemap (robots.txt, `/sitemap.xml`, index) + BFS по same-origin ссылкам
- [x] Нормализация URL (origin, hash, относительные пути); лимит `maxPages` (env `CRAWL_MAX_PAGES`)
- [x] `POST /api/crawl/discover` — JSON `{ url }` → `{ startUrl, urls, stats }`
- [x] Unit-тесты: парсинг sitemap, извлечение ссылок, discover с mock fetch (Vitest, node)
- [x] `npm test` · `npm run typecheck` — 0 регрессий; `eslint server/` — ok
- [x] Обновить `docs/map.md`, `AGENTS.md`

## Outcome

- **Done:** Модуль краулера: парсинг robots.txt и sitemap (включая sitemap index), BFS по HTML-ссылкам same-origin, нормализация URL. API `POST /api/crawl/discover` с лимитом `CRAWL_MAX_PAGES` (по умолчанию 100).
- **Paths:** `server/crawler/` (`discover.ts`, `sitemap.ts`, `links.ts`, `url.ts`, `types.ts`), `server/routes/crawl.ts`, `server/http/read-json-body.ts`, `server/config.ts`, `server/app.ts`
- **Tests:** `npm test` — 68 passed (+14 crawler); `npm run typecheck` — ok; `eslint server/` — ok
