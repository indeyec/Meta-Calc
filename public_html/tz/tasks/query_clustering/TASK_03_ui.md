# TASK_03 — UI страница `/query-clustering`

**Волна:** 6 · **Статус:** done

## Checklist

- [x] `query-clustering-page.ts` + `query-clustering-render.ts` + `query-clustering-filter.ts`
- [x] Upload CSV, CRUD кластеров, минус-слова, домен
- [x] Предпросмотр, сводка, таблица с score/intent/источник
- [x] Ручное переназначение, drag-and-drop, фильтр
- [x] localStorage сессия, переключатели dedup/score threshold
- [x] Кнопки экспорта (после TASK_02)
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** UI страница кластеризации: загрузка нескольких CSV, CRUD кластеров (имя, seeds, URL), минус-слова, домен для рекомендуемых URL, сводка и таблица результатов (score, интент, источник, seed), ручное переназначение и drag-and-drop, фильтр, localStorage-сессия, переключатели dedup/score threshold/include cluster sheets, экспорт XLSX/CSV/JSON и импорт JSON-шаблона.
- **Paths:** `src/ui/{query-clustering-page,query-clustering-render,query-clustering-filter,query-clustering-session}.ts`; стили в `src/ui/styles.css`
- **Tests:** `npm test` — 253 passed; lint · typecheck — ok
- **Note:** маршрут `/query-clustering` и кнопка на главной — TASK_05; UI-тесты — TASK_06
