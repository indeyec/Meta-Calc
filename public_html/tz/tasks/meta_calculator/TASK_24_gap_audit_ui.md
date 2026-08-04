# TASK_24 — UI gap-аудита + PDF

**Волна:** 4 · **Статус:** done

## Checklist

- [x] `runGapAudit` в `src/api/audit-client.ts`
- [x] `src/ui/gap-audit.ts` — двухколоночный список (URL+meta | missing phrases)
- [x] Интеграция в `app.ts` — кнопка/режим gap (90/10 таблица сохраняется)
- [x] PDF-отчёт с gap-данными
- [x] UI-тесты
- [x] `npm test` · `npm run lint` · `npm run typecheck` — ok

## Outcome

- **Done:** UI gap-аудита: кнопка «Gap-аудит» рядом с «Проверить сайт (90/10)», двухколоночный список (сниппет страницы | недостающие фразы с частотой и причинами релевантности), сводка, скачивание PDF. Scoring 90/10 сохранён отдельной кнопкой.
- **Paths:** `src/api/audit-client.ts`, `src/ui/gap-audit.ts`, `src/ui/app.ts`, `src/ui/layout.ts`, `src/ui/types.ts`, `src/ui/styles.css`, `server/pdf/gap-report.ts`, `server/routes/audit-gap-report.ts`, `server/app.ts`
- **Tests:** `src/ui/gap-audit.test.ts`, `src/ui/audit-flow.test.ts`, `src/api/audit-client.test.ts`, `server/pdf/gap-report.test.ts`, `server/app.test.ts` — 147 total passed
