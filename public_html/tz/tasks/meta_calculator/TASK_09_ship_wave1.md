# TASK_09 — Ship волны 1 (cleanup + checkpoint)

**Волна:** 1 · **Статус:** done

## Checklist

- [x] Cleanup: нет мёртвого/переходного кода; Outcome в TASK_01–08 согласован с репозиторием
- [x] `tz/status/meta_calculator/TZ_meta_calculator_STATUS.md` — этап, все TASK волны 1, checkpoint
- [x] `tz/specs/meta_calculator/TZ_meta_calculator.md` — ретроспективная спека волны 1 + outline волны 2
- [x] `tz/BOARD.md`, `tz/STATUS.md` — синхронизированы с `PROJECT_STATUS.md`
- [x] `docs/PROJECT.md`, `docs/map.md` — мелкие расхождения устранены
- [x] `npm test` — 0 регрессий
- [x] `npm run lint` · `npm run typecheck` · `npm run build` — ok
- [x] Checkpoint: критерии приёмки волны 1 задокументированы (ручная проверка — пользователь)

## Outcome

- **Done:** Волна 1 готова к приёмке. Синхронизирована инфраструктура `tz/` (спека, статус, доска, каталог). Исправлены расхождения в docs (`preview` в PROJECT.md, dedup в map.md, `vite.config.ts` в Outcome TASK_01/03). Мёртвого кода не обнаружено.
- **Paths:** `tz/specs/meta_calculator/TZ_meta_calculator.md`, `tz/status/meta_calculator/TZ_meta_calculator_STATUS.md`, `tz/BOARD.md`, `tz/STATUS.md`, `docs/PROJECT.md`, `docs/map.md`, `tz/tasks/meta_calculator/TASK_01_core_parsing.md`, `tz/tasks/meta_calculator/TASK_03_ui_layout.md`
- **Tests:** `npm test` — 40 passed; `npm run lint` — ok; `npm run typecheck` — ok; `npm run build` — ok
- **Приёмка:** 2026-07-22 — пользователь подтвердил, функционал волны 1 устраивает
