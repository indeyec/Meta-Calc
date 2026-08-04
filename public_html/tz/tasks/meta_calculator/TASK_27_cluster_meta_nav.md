# TASK_27 — Навигация cluster-meta как у SEO-чеклиста

**Волна:** 5 · **Статус:** done

## Цель

По клику «Проверить мета данные с ключевыми запросами» сразу открывать `/cluster-meta-report` (как «SEO-чеклист» → `/checklist`), без ожидания аудита на главной.

## Checklist

- [x] В `src/ui/app.ts` заменить запуск аудита на `location.assign` с query `sheet` (+ `site`, если есть)
- [x] Убрать с главной: API cluster-meta, прогресс/ошибка, `saveClusterMetaReport`, `showClusterMetaModal`, `clusterMetaInProgress`
- [x] В `src/ui/layout.ts` убрать мёртвые `cluster-meta-progress` / `cluster-meta-error` и селекторы
- [x] В `cluster-meta-report-page.ts`: при наличии `sheet` всегда свежий `runClusterMetaAudit` (кэш не перекрывает); после успеха — save → модалка suggestions → render
- [x] Текст кнопки модалки: «Закрыть»
- [x] Тесты: `audit-flow` (навигация, без API на главной), report page (query / без sheet / кэш), `layout.test`
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** Кнопка cluster-meta на главной сразу ведёт на `/cluster-meta-report?sheet=…&site=…` (без API на главной). Аудит, кэш, модалка suggestions — на странице отчёта; при `sheet` в query кэш не перекрывает свежий прогон. Кнопка модалки: «Закрыть».
- **Paths:** `src/ui/app.ts`, `src/ui/layout.ts`, `src/ui/cluster-meta-report-page.ts`, `src/ui/cluster-meta-modal.ts`, `src/ui/audit-flow.test.ts`, `src/ui/layout.test.ts`, `src/ui/cluster-meta-report-page.test.ts`
- **Tests:** `npm test`, `npm run lint`, `npm run typecheck` — ok
