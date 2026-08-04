# TASK_20 — UI аудита одной страницы

**Волна:** 3 · **Статус:** done

## Checklist

- [x] Поле «URL страницы для аудита» в правом блоке
- [x] Кнопка «Проверить страницу»
- [x] `src/ui/page-audit.ts` — сниппет, подсветка фраз, блок неиспользованных ВЧ
- [x] `runPageAudit` в `src/api/audit-client.ts`
- [x] UI-тесты audit-flow, audit-input
- [x] `npm test` — ok

## Outcome

- **Done:** UI page-audit: сниппет (title, description, keywords, H1), предупреждения H1, список фраз с метками t/d/kw, топ-4 неиспользованных ВЧ.
- **Paths:** `src/ui/page-audit.ts`, `src/ui/app.ts`, `src/ui/layout.ts`, `src/api/audit-client.ts`, `src/ui/types.ts`
- **Tests:** `src/ui/audit-flow.test.ts`, `src/ui/audit-input.test.ts`
