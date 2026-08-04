# TASK_26 — Качество meta в аудите страницы

**Волна:** post-4 · **Статус:** done

## Checklist

- [x] `phraseMatchesInTextUnordered` + подсветка фраз в сниппете
- [x] `computePageQuality` — title / description / content, балл 1–100
- [x] Извлечение `bodyText` из HTML
- [x] API `/api/audit/page` — поле `quality`
- [x] UI: двухколоночный блок, скролл «Покрытие фраз»
- [x] Тесты, lint, typecheck

## Outcome

- **Done:** Аудит страницы: подсветка ключевых фраз в сниппете (unordered stem-match), блок «Качество meta» справа с баллом 1–100 и тремя подметриками, компактный скроллируемый список «Покрытие фраз».
- **Paths:** `src/core/matchers.ts`, `src/core/highlight.ts`, `src/core/page-quality.ts`, `server/crawler/meta.ts`, `server/audit/page-audit.ts`, `src/ui/page-audit.ts`, `src/ui/styles.css`, `src/api/audit-client.ts`
- **Tests:** 165 тестов (`npm test`), `npm run lint`, `npm run typecheck` — ok
