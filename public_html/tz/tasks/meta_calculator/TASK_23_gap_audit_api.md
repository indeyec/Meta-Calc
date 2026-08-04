# TASK_23 — API gap-аудита

**Волна:** 4 · **Статус:** done

## Checklist

- [x] `server/audit/gap-audit.ts` — релевантные фразы, недостающие в meta (t/d/kw/h1)
- [x] `POST /api/audit/gap` — `{ siteUrl, phrases: [{ phrase, frequency }] }`
- [x] Краул + fetch meta (переиспользование discover/fetch-meta)
- [x] Unit-тесты gap-audit + endpoint в app.test
- [x] `npm test` · `npm run lint` · `npm run typecheck` — ok

## Outcome

- **Done:** Gap-аудит сайта: для каждой страницы — сниппет meta + список релевантных, но неиспользованных фраз (сортировка по частоте ↓). Релевантность через `isPhraseRelevantToPage` (леммы, LSI, интент; informational — только с тематическим пересечением).
- **Paths:** `server/audit/gap-audit.ts`, `server/routes/audit-gap.ts`, `server/app.ts`
- **Tests:** `server/audit/gap-audit.test.ts`, `server/app.test.ts` — 138 total passed
