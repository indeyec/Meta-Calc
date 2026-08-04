# TASK_31 — Cleanup волны 5

**Волна:** 5 · **Статус:** done

## Цель

Гигиена после TASK_27–30: мёртвый код, выравнивание с конвенциями, документация, checkpoint.

## Checklist

- [x] Удалить неиспользуемые импорты/флаги cluster-meta на главной (если остались)
- [x] Проверить лимиты размера модулей (`cluster-meta-report-page`, `checklist-report` PDF) — вынести хелперы при необходимости
- [x] `docs/map.md` / `docs/architecture/server.md` — актуальные пути PDF чеклиста и отчёта cluster-meta
- [x] `.env.example` — плейсхолдеры `REPORT_CONTACT_*` (без секретов)
- [x] `PROJECT_STATUS.md` + `tz/BOARD.md` / `TZ_meta_calculator_STATUS.md` — этап волны 5
- [x] `npm test` · `npm run lint` · `npm run typecheck` · `npm run build` — 0 регрессий

## Outcome

- **Done:** Волна 5 готова к приёмке. Вынесен рендер cluster-meta (`cluster-meta-report-render.ts`, page ≤250 строк). Мёртвых progress/error на главной нет. As-built: map, server, overview, PROJECT, README, deploy-node; `.env.example` уже содержал `REPORT_CONTACT_*`.
- **Paths:** `src/ui/cluster-meta-report-page.ts`, `src/ui/cluster-meta-report-render.ts`, `docs/map.md`, `docs/architecture/server.md`, `docs/architecture/overview.md`, `docs/PROJECT.md`, `docs/runbooks/deploy-node.md`, `README.md`, `tz/specs/meta_calculator/TZ_meta_calculator.md`, handoff-файлы
- **Tests:** `npm test` — 223 passed; `npm run lint` · `npm run typecheck` · `npm run build` — ok

## Checkpoint (волна 5)

1. Meta по кластерам → сразу страница отчёта → прогресс → отчёт (+ модалка suggestions)
2. UI отчёта cluster-meta читаем на desktop и mobile
3. SEO-чеклист → **Скачать PDF** → титул (бренд/контакты/URL/дата) + секции
4. `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` — ok
5. Явное подтверждение пользователя в чате
