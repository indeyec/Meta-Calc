# TASK_18 — Извлечение H1

**Волна:** 3 · **Статус:** done

## Checklist

- [x] `extractH1FromHtml` в `server/crawler/meta.ts`
- [x] Поле `h1` в `PageMeta` / `FetchedPageMeta`
- [x] Unit-тесты meta + fetch-meta
- [x] `npm test` — ok

## Outcome

- **Done:** H1 извлекается из первого `<h1>`, вложенная разметка удаляется.
- **Paths:** `server/crawler/meta.ts`, `server/crawler/meta-types.ts`, `server/crawler/fetch-meta.ts`
- **Tests:** `server/crawler/meta.test.ts`, `server/crawler/fetch-meta.test.ts`
