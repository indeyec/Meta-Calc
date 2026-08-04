# TASK_07 — Cleanup волны 6

**Волна:** 6 · **Статус:** done

## Checklist

- [x] `docs/map.md`, `docs/PROJECT.md`, `docs/architecture/overview.md`
- [x] Лимиты модулей ≤250 строк UI
- [x] `PROJECT_STATUS.md`, `tz/BOARD.md`, `TZ_query_clustering_STATUS.md`
- [x] `npm test` · `npm run lint` · `npm run typecheck` · `npm run build`

## Outcome

- **Done:** Волна 6 готова к приёмке. UI разбит: `query-clustering-page.ts` (243), `query-clustering-render.ts` (214), `query-clustering-events.ts` (202), `query-clustering-bindings.ts` (146), `query-clustering-render-shell.ts` (135), `query-clustering-helpers.ts` (74). As-built: map, PROJECT, overview; SHIPPED.md.
- **Paths:** `src/ui/query-clustering-*.ts`, `docs/{map.md,PROJECT.md,architecture/overview.md}`, handoff-файлы
- **Tests:** `npm test` — 262 passed; lint · typecheck · build — ok
