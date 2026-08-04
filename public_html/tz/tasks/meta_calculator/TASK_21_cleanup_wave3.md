# TASK_21 — Ship волны 3 (cleanup + checkpoint)

**Волна:** 3 · **Статус:** done

## Checklist

- [x] `docs/architecture/server.md`, `docs/map.md` — as-built волны 3
- [x] `PROJECT_STATUS.md`, `tz/status`, `tz/BOARD.md` — синхронизированы
- [x] Открытые вопросы волны 4 зафиксированы для запроса после приёмки
- [x] `npm test` · `npm run lint` · `npm run typecheck` · `npm run build` — ok
- [x] Checkpoint: критерии приёмки волны 3 (ручная проверка — пользователь)

## Outcome

- **Done:** Волна 3 готова к приёмке. 109 тестов, lint/typecheck/build — ok.
- **Paths:** `docs/`, `tz/`, `PROJECT_STATUS.md`
- **Tests:** `npm test` — 109 passed; `npm run lint` — ok; `npm run typecheck` — ok; `npm run build` — ok

## Checkpoint (волна 3)

1. Правый блок: URL сайта, URL страницы, фразы с частотностью, превью
2. «Проверить страницу» → сниппет + H1-предупреждения + топ-4 ВЧ
3. «Проверить сайт» (волна 2) работает с правым списком фраз
4. Явное подтверждение пользователя в чате

## Вопросы волны 4 (запросить после приёмки)

1. LSI — только из списка фраз или словарь синонимов?
2. Интенты — подтвердить набор (commercial / informational / navigational)?
3. Scoring 90/10 — сохранить параллельно с gap-аудитом или заменить?
