# TASK_03 — Контент-бриф

**Волна:** 7 · **Статус:** done

## Checklist

- [x] `server/audit/content-brief.ts` — топ-7 фраз, H1, лимиты title/description
- [x] Интеграция в pipeline (шаг P3)
- [x] Unit-тесты
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** `buildClusterContentBriefs` — топ-7 фраз, рекомендуемый H1 (ключевой запрос), лимиты title 30–60 / description 70–160, проверка текущей meta из cluster-meta аудита. Шаг P3 в оркестраторе.
- **Paths:** `server/audit/content-brief.ts`, `server/audit/run-seo-pipeline.ts`, `shared/seo-pipeline/types.ts`
- **Tests:** `npm test` — 276 passed; lint · typecheck — ok
