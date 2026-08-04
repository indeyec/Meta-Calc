# TASK_04 — UI wizard `/seo-pipeline`

**Волна:** 7 · **Статус:** done

## Checklist

- [x] `src/ui/seo-pipeline-*.ts` — wizard: кластеризация → meta → gap → бриф
- [x] Маршрут `/seo-pipeline` в `main.ts`, кнопка на главной
- [x] Клиент API `src/api/seo-pipeline-client.ts`
- [x] UI-тесты + smoke
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** Wizard `/seo-pipeline` — 4 шага (кластеризация → meta → gap → бриф), импорт кластеров из query-clustering, запуск `POST /api/audit/seo-pipeline`, навигация по шагам после выполнения.
- **Paths:** `src/ui/seo-pipeline-page.ts`, `src/ui/seo-pipeline-render.ts`, `src/ui/seo-pipeline-session.ts`, `src/api/seo-pipeline-client.ts`, `src/main.ts`, `src/ui/layout.ts`, `src/ui/app.ts`
- **Tests:** `npm test` — 282 passed; lint · typecheck — ok
