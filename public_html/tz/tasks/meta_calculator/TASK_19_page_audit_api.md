# TASK_19 — API аудита одной страницы

**Волна:** 3 · **Статус:** done

## Checklist

- [x] `server/audit/page-audit.ts` — соответствие meta, H1-проверки, топ-4 неиспользованных ВЧ
- [x] `POST /api/audit/page` — `{ pageUrl, phrases: [{ phrase, frequency }] }`
- [x] Unit-тесты page-audit + app endpoint
- [x] `npm test` · `npm run typecheck` — ok

## Outcome

- **Done:** API загружает страницу, возвращает сниппет, покрытие фраз, H1-проверки (пустой / нет ключевого запроса / >20 символов), топ-4 неиспользованных ВЧ.
- **Paths:** `server/audit/page-audit.ts`, `server/routes/audit-page.ts`, `server/audit/parse-input.ts`, `server/app.ts`
- **Tests:** `server/audit/page-audit.test.ts`, `server/app.test.ts`
