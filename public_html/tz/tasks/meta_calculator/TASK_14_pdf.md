# TASK_14 — PDF-отчёт

**Волна:** 2 · **Статус:** done

## Checklist

- [x] `server/pdf/` — генерация PDF-отчёта по результатам scoring (кириллица, Roboto)
- [x] `POST /api/audit/report` — JSON `{ siteUrl?, phrases, pages }` → `application/pdf`
- [x] Unit-тесты: генерация PDF, API endpoint (Vitest, node)
- [x] `npm test` · `npm run typecheck` — 0 регрессий; `eslint server/` — ok
- [x] Обновить `docs/map.md`, `AGENTS.md`

## Outcome

- **Done:** PDF-отчёт аудита meta-тегов: сводка (средний балл, число фраз/страниц), таблица страниц с покрытием, детали по каждой странице с разбивкой по фразам. Scoring 90/10 через `scorePages`. API `POST /api/audit/report` возвращает `application/pdf` с `Content-Disposition: attachment`.
- **Paths:** `server/pdf/report.ts`, `server/pdf/fonts/Roboto-Regular.ttf`, `server/routes/audit-report.ts`, `server/audit/parse-input.ts`, `server/app.ts`
- **Tests:** `npm test` — 91 passed (+4 PDF); `npm run typecheck` — ok; `eslint server/` — ok
