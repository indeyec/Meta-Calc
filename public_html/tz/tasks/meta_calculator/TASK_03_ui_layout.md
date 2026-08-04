# TASK_03 — UI layout

**Волна:** 1 · **Статус:** done

## Checklist

- [x] Состояние ввода: textarea + кнопка «Рассчитать»
- [x] Состояние результата: три зоны в ряд — левая колонка, средняя колонка, панель meta (Title / Description / Keywords)
- [x] Переход ввода → результат по «Рассчитать»; textarea скрывается
- [x] Кнопка «Изменить список» — возврат к textarea с сохранённым текстом
- [x] Пустой ввод: кнопка «Рассчитать» disabled
- [x] Unit-тесты на переключение состояний и разметку зон
- [x] Экспорт из `src/ui/index.ts`

## Outcome

- **Done:** Разметка двух состояний UI (ввод / результат), переключение по кнопкам «Рассчитать» и «Изменить список», placeholder-зоны для колонок и meta-полей. Колонки пока пустые — наполнение в TASK_04–05.
- **Paths:** `src/ui/app.ts`, `src/ui/layout.ts`, `src/ui/types.ts`, `src/ui/index.ts`, `src/ui/layout.test.ts`, `vite.config.ts`, `tsconfig.json`
- **Tests:** `npm test` — 22 passed (7 parse + 11 matchers + 4 layout)
