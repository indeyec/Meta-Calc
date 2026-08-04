# TASK_22 — LSI + intent + движок релевантности

**Волна:** 4 · **Статус:** done

## Решения (подтверждены пользователем)

1. **LSI** — только ко-встречаемость слов в загруженном списке фраз
2. **Интенты** — commercial / informational / navigational с regex-маркерами
3. **Scoring 90/10** — сохранить параллельно с gap-аудитом (влияет на TASK_24)

## Checklist

- [x] `src/core/intent.ts` — классификация фраз и страниц + тесты
- [x] `src/core/lsi.ts` — ко-встречаемость, LSI-расширение фразы + тесты
- [x] `src/core/relevance.ts` — сопоставление фраза↔страница (леммы, LSI, интент) + тесты
- [x] `npm test` · `npm run lint` · `npm run typecheck` — ok

## Outcome

- **Done:** Core-движок релевантности: классификация интентов (фраза + страница по URL/meta), LSI по ко-встречаемости стемов в списке фраз, `isPhraseRelevantToPage` объединяет леммы, LSI и интент.
- **Paths:** `src/core/intent.ts`, `src/core/lsi.ts`, `src/core/relevance.ts`, тесты `*.test.ts`
- **Tests:** `npm test` — 132 passed (+23); `npm run lint` · `npm run typecheck` — ok
