# TASK_17 — Правый блок ввода + частотность

**Волна:** 3 · **Статус:** done

## Checklist

- [x] `parsePhrasesWithFrequency` в `src/core/parse.ts` + тесты
- [x] Двухколоночный input-view: калькулятор слева, аудит справа
- [x] `src/ui/audit-input.ts` — превью фраз с частотностью
- [x] Раздельная валидация кнопок «Рассчитать» / «Проверить сайт»
- [x] `npm test` · `npm run lint` · `npm run typecheck` — ok

## Outcome

- **Done:** Правый блок: URL сайта, фразы с частотностью (вставка Яндекс.Вебмастера), превью. Калькулятор и аудит — независимые списки фраз.
- **Paths:** `src/core/parse.ts`, `src/ui/layout.ts`, `src/ui/audit-input.ts`, `src/ui/styles.css`, `src/ui/app.ts`
- **Tests:** `npm test` — parse + audit-input + layout
