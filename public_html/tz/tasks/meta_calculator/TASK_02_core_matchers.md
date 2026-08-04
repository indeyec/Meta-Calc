# TASK_02 — core matchers

**Волна:** 1 · **Статус:** done

## Checklist

- [x] `phraseMatchesInText` — вхождение фразы в title/description без учёта регистра
- [x] `parseKeywordsText` — split по `,`, trim, пустые элементы отбрасываются
- [x] `phraseMatchesKeyword` — точное совпадение фразы с элементом keywords (регистр учитывается)
- [x] `getPhraseMarks` — метки `t` / `d` для фразы по полям title и description
- [x] `getKeywordHighlightedIndices` — индексы строк левой колонки, совпадающих с keywords
- [x] Unit-тесты на все сценарии выше
- [x] Экспорт из `src/core/index.ts`

## Outcome

- **Done:** Реализованы матчеры для title/description (case-insensitive substring) и keywords (exact match). Добавлены `getPhraseMarks` и `getKeywordHighlightedIndices` для UI-слоя.
- **Paths:** `src/core/matchers.ts`, `src/core/matchers.test.ts`, `src/core/index.ts`
- **Tests:** `npm test` — 18 passed (7 parse + 11 matchers)
