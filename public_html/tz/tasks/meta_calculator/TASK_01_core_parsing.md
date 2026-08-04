# TASK_01 — core parsing

**Волна:** 1 · **Статус:** done

## Checklist

- [x] `parsePhrasesFromText` — разбивка по `\n`, trim, пустые строки отбрасываются
- [x] `computePhraseResult` — левая колонка: исходный порядок с дубликатами
- [x] `computePhraseResult` — правая колонка: уникальные фразы, count ↓, при равенстве — по первому появлению
- [x] Регистр учитывается при подсчёте («Слово» ≠ «слово»)
- [x] Unit-тесты на все сценарии выше
- [x] Экспорт из `src/core/index.ts`

## Outcome

- **Done:** Реализованы `parsePhrasesFromText` и `computePhraseResult` — парсинг textarea, подсчёт частот, сортировка правой колонки с стабильным tie-break по первому появлению. Минимальный каркас Vitest + TypeScript.
- **Paths:** `src/core/parse.ts`, `src/core/types.ts`, `src/core/index.ts`, `src/core/parse.test.ts`, `package.json`, `vite.config.ts`, `tsconfig.json`
- **Tests:** `npm test` — 7 passed
