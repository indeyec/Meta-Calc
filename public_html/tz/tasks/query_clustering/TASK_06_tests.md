# TASK_06 — UI-тесты и smoke

**Волна:** 6 · **Статус:** done

## Checklist

- [x] `query-clustering-page.test.ts` — рендер, CRUD, disabled export
- [x] Интеграционный smoke end-to-end
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** UI-тесты страницы: пустой рендер, disabled export до назначений, CRUD кластеров (добавление, seeds, удаление). Smoke e2e: главная → `/query-clustering` → upload CSV → кластер → таблица → XLSX → localStorage → «На главную».
- **Paths:** `src/ui/{query-clustering-page,query-clustering-smoke}.test.ts`
- **Tests:** `npm test` — 262 passed; lint · typecheck — ok
