# TASK_01 — Core query-clustering

**Волна:** 6 · **Статус:** done

## Checklist

- [x] `shared/query-clustering/types.ts` — типы кластера, фразы, назначения
- [x] `parse-csv.ts` — CSV (запятая/точка с запятой/tab), BOM, кавычки, валидация
- [x] `dedupe.ts` — дедуп sum/max
- [x] `minus-words.ts` — фильтрация до распределения
- [x] `score.ts` — exact / substring / stems / LSI-буст, 0–100
- [x] `assign.ts` — массовое назначение + сводка + `reassignPhrase`
- [x] `suggest-seeds.ts` — топ-N по частотности
- [x] Unit-тесты на все модули
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** Core кластеризации: парсинг CSV, дедуп, минус-слова, скоринг (exact/substring/stems/LSI), назначение с интентом и флагом слабого совпадения, автоподсказка seeds.
- **Paths:** `shared/query-clustering/types.ts`, `src/core/query-clustering/{parse-csv,dedupe,minus-words,score,assign,suggest-seeds}.ts` + `*.test.ts`
- **Tests:** `npm test -- src/core/query-clustering` — 20 passed; полный `npm test` — ok
