# TASK_04 — UI columns

**Волна:** 1 · **Статус:** done

## Checklist

- [x] После «Рассчитать» — левая колонка: фразы в исходном порядке (с дубликатами)
- [x] Средняя колонка: `{count} фраза` для каждой уникальной фразы, порядок из `computePhraseResult`
- [x] Метки `t` / `d` в средней колонке по текущим значениям Title / Description
- [x] Подсветка строк левой колонки по Keywords (exact match)
- [x] Повторный расчёт обновляет обе колонки
- [x] Unit-тесты на рендер колонок, count, метки и подсветку
- [x] Экспорт из `src/ui/index.ts`

## Outcome

- **Done:** После «Рассчитать» рендерятся левая и средняя колонки через `computePhraseResult`; метки `t`/`d` и подсветка keywords считаются по значениям meta-полей на момент расчёта. Live-обновление при вводе — TASK_05.
- **Paths:** `src/ui/columns.ts`, `src/ui/columns.test.ts`, `src/ui/app.ts`, `src/ui/index.ts`
- **Tests:** `npm test` — 27 passed (7 parse + 11 matchers + 4 layout + 5 columns); при аудите добавлена подпись «фраза» в средней колонке
