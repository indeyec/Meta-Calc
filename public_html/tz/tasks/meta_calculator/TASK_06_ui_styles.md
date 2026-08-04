# TASK_06 — UI styles

**Волна:** 1 · **Статус:** done

## Checklist

- [x] Метка `t` — зелёный индикатор (`.mark-t`)
- [x] Метка `d` — синий индикатор (`.mark-d`)
- [x] Подсветка keywords — жёлтый фон/рамка строки в левой колонке (`.keyword-highlight`)
- [x] Базовая адаптивность: на узком экране колонки стеком
- [x] Стили подключаются при инициализации приложения
- [x] Unit-тесты на наличие и ключевые свойства стилей
- [x] Экспорт из `src/ui/index.ts` без регрессии API

## Outcome

- **Done:** Добавлены визуальные стили по спеке: `t` — зелёный (#228b22), `d` — синий (#1e90ff), keywords — жёлтый фон с рамкой. Базовый flex-layout колонок; `@media (max-width: 768px)` — стек. Стили инжектятся в `<head>` при `initApp`.
- **Paths:** `src/ui/styles.css`, `src/ui/styles.ts`, `src/ui/styles.test.ts`, `src/ui/app.ts`, `src/ui/index.ts`
- **Tests:** `npm test` — 36 passed (7 parse + 11 matchers + 4 layout + 5 columns + 4 meta-panel + 5 styles)
