# TASK_16 — Ship волны 2 (cleanup + checkpoint)

**Волна:** 2 · **Статус:** done

## Checklist

- [x] Cleanup: нет мёртвого/переходного кода; Outcome в TASK_10–15 согласован с репозиторием
- [x] `docs/architecture/server.md` — as-built шард волны 2 (API, краулер, scoring, PDF)
- [x] `docs/architecture/overview.md` — ссылка на server shard, режим audit в UI
- [x] `docs/PROJECT.md`, `docs/map.md`, `README.md` — волна 2, команды, использование аудита
- [x] `tz/specs/meta_calculator/TZ_meta_calculator.md` — волна 2 сдана, checkpoint
- [x] `tz/status/meta_calculator/TZ_meta_calculator_STATUS.md` — все TASK волны 2
- [x] `tz/BOARD.md`, `PROJECT_STATUS.md` — синхронизированы
- [x] `npm test` · `npm run lint` · `npm run typecheck` · `npm run build` — ok
- [x] Checkpoint: критерии приёмки волны 2 задокументированы (ручная проверка — пользователь)

## Outcome

- **Done:** Волна 2 готова к приёмке. As-built документация: шард `server.md`, обновлены overview, PROJECT, map, README. Удалён дублирующий скрипт `build:site`. ESLint override для vendored `snowball-russian.ts`. Мёртвого кода не обнаружено.
- **Paths:** `docs/architecture/server.md`, `docs/architecture/overview.md`, `docs/PROJECT.md`, `docs/map.md`, `README.md`, `tz/specs/meta_calculator/TZ_meta_calculator.md`, `tz/status/meta_calculator/TZ_meta_calculator_STATUS.md`, `eslint.config.js`, `package.json`
- **Tests:** `npm test` — 98 passed; `npm run lint` — ok; `npm run typecheck` — ok; `npm run build` — ok
