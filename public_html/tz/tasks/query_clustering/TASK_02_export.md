# TASK_02 — Экспорт XLSX / Google Sheet CSV / JSON

**Волна:** 6 · **Статус:** done

## Checklist

- [x] Добавить зависимость `xlsx`
- [x] `export-xlsx.ts` — листы «Сводка», «Запросы», опционально по кластерам
- [x] `export-sheet-csv.ts` — формат для Google Таблицы (cluster-meta)
- [x] Импорт/экспорт шаблона кластеров (JSON)
- [x] Unit-тесты
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** Экспорт результатов кластеризации в XLSX (сводка + запросы + опционально листы по кластерам), CSV для cluster-meta (совместим с `parseClustersFromCsv`), JSON-шаблон кластеров (import/export).
- **Paths:** `src/core/query-clustering/{export-xlsx,export-sheet-csv,cluster-template}.ts` + `*.test.ts`; зависимость `xlsx` в `package.json`
- **Tests:** `npm test -- src/core/query-clustering` — 30 passed; полный `npm test` — 253 passed; lint · typecheck — ok
