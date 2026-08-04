# TASK_05 — Cleanup волны 9

**Волна:** 9 · **Статус:** done

## Checklist

- [x] `docs/map.md`, `docs/PROJECT.md`, architecture shards
- [x] `PROJECT_STATUS.md`, `tz/BOARD.md`, `SHIPPED.md`
- [x] `npm test` · `npm run lint` · `npm run typecheck` · `npm run build`

## Outcome

- **Done:** Волна 9 готова к приёмке. As-built docs (map, PROJECT, overview); эпик reporting_workspace сдан. Исправлена утечка debounced autosave в тестах (`cancel` + `destroy`).
- **Paths:** `docs/{map.md,PROJECT.md,architecture/overview.md}`, `src/ui/workspace-store.ts`, `src/ui/app.ts`, `tz/status/reporting_workspace/SHIPPED.md`, handoff-файлы
- **Tests:** `npm test` · lint · typecheck · build — ok
