# TASK_04 — Интеграция с cluster-meta

**Волна:** 6 · **Статус:** done

## Checklist

- [x] «Передать в cluster-meta» — экспорт CSV + deep-link `/cluster-meta-report?sheet=…`
- [x] Smoke: переход с результатами кластеризации
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** Кнопка «Передать в cluster-meta»: скачивает CSV (формат cluster-meta), переходит на `/cluster-meta-report?sheet=…&site=…`. Поле Google Таблицы и `sheetUrl` в localStorage-сессии. Общий хелпер `buildClusterMetaReportPath` (переиспользован в `app.ts`).
- **Paths:** `src/ui/{query-clustering-page,query-clustering-render,query-clustering-session}.ts`, `src/api/cluster-meta-client.ts`, `src/ui/app.ts`, `src/ui/query-clustering-page.test.ts`, `src/api/cluster-meta-client.test.ts`
- **Tests:** `npm test` — 257 passed; lint · typecheck — ok
