# TASK_02 — Gap по кластерам

**Волна:** 7 · **Статус:** done

## Checklist

- [x] `auditClusterGaps` — gap фраз кластера vs URL кластера
- [x] Интеграция в `run-seo-pipeline.ts` (шаг P2)
- [x] Unit-тесты
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** `auditClusterGaps` сравнивает фразы каждого кластера с meta его URL-страницы; шаг P2 в оркестраторе — страницы берутся из `clusterMeta.clusterAudits` без повторного fetch.
- **Paths:** `server/audit/gap-audit.ts`, `server/audit/run-seo-pipeline.ts`, `shared/seo-pipeline/types.ts`
- **Tests:** `npm test` — 269 passed; lint · typecheck — ok
