# TASK_06 — Cleanup волны 7

**Волна:** 7 · **Статус:** done

## Checklist

- [x] `docs/map.md`, `docs/PROJECT.md`, `docs/architecture/overview.md`
- [x] Лимиты модулей ≤250 строк UI
- [x] `PROJECT_STATUS.md`, `tz/BOARD.md`, `TZ_seo_pipeline_STATUS.md`, `SHIPPED.md`
- [x] `npm test` · `npm run lint` · `npm run typecheck` · `npm run build`

## Outcome

- **Done:** Волна 7 готова к приёмке. UI разбит: `seo-pipeline-page.ts` (168), `seo-pipeline-events.ts` (183), `seo-pipeline-render-shell.ts` (153), `seo-pipeline-render-steps.ts` (173), `seo-pipeline-page-runtime.ts` (51). As-built: map, PROJECT, overview, server.md; SHIPPED.md.
- **Paths:** `src/ui/seo-pipeline-*.ts`, `docs/{map.md,PROJECT.md,architecture/overview.md,architecture/server.md}`, handoff-файлы
- **Tests:** `npm test` — 293 passed; lint · typecheck · build — ok
