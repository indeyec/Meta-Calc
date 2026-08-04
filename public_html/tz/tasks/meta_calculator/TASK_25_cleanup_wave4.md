# TASK_25 — Ship волны 4 (cleanup + checkpoint)

**Волна:** 4 · **Статус:** done

## Checklist

- [x] Cleanup: нет мёртвого/переходного кода; Outcome в TASK_22–24 согласован с репозиторием
- [x] `docs/architecture/server.md` — as-built волны 4 (gap API, gap PDF, релевантность)
- [x] `docs/architecture/overview.md` — core LSI/intent/relevance, UI gap-аудита
- [x] `docs/PROJECT.md`, `docs/map.md`, `README.md` — волна 4, gap-аудит
- [x] `tz/specs/meta_calculator/TZ_meta_calculator.md` — волна 4 сдана, checkpoint
- [x] `tz/status/meta_calculator/TZ_meta_calculator_STATUS.md` — все TASK волны 4
- [x] `tz/BOARD.md`, `PROJECT_STATUS.md` — синхронизированы
- [x] `npm test` · `npm run lint` · `npm run typecheck` · `npm run build` — ok
- [x] Checkpoint: критерии приёмки волны 4 задокументированы (ручная проверка — пользователь)

## Outcome

- **Done:** Волна 4 готова к приёмке. As-built документация: gap API/PDF в `server.md`, core LSI/intent/relevance и gap UI в `overview.md`, обновлены map, PROJECT, README, TZ spec. Мёртвого кода не обнаружено.
- **Paths:** `docs/architecture/server.md`, `docs/architecture/overview.md`, `docs/map.md`, `docs/PROJECT.md`, `README.md`, `tz/specs/meta_calculator/TZ_meta_calculator.md`, `tz/status/meta_calculator/TZ_meta_calculator_STATUS.md`, `tz/BOARD.md`, `PROJECT_STATUS.md`
- **Tests:** `npm test` — 147 passed; `npm run lint` · `npm run typecheck` · `npm run build` — ok

## Checkpoint (волна 4)

1. Правый блок: фразы с частотностью (табуляция), URL сайта
2. **Gap-аудит** → двухколоночный список (сниппет | недостающие фразы с частотой и причинами) → **Скачать PDF**
3. **Проверить сайт (90/10)** — scoring-таблица работает параллельно с gap-аудитом
4. **Проверить страницу** — сниппет + H1-проверки + топ-4 ВЧ
5. Явное подтверждение пользователя в чате
