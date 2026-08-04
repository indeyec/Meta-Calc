# TASK_01 — Оркестратор seo_pipeline

**Волна:** 7 · **Статус:** done

## Checklist

- [x] `shared/seo-pipeline/types.ts` — вход/выход pipeline
- [x] `runClusterMetaAuditFromClusters` — cluster-meta из in-memory кластеров (без Google Sheet)
- [x] `server/audit/run-seo-pipeline.ts` — оркестратор P1
- [x] `POST /api/audit/seo-pipeline` + валидация тела
- [x] Unit-тесты оркестратора и route
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** Оркестратор P1: cluster-meta аудит из in-memory кластеров (без Google Sheet). Рефакторинг `runClusterMetaAudit` → `runClusterMetaAuditFromClusters`. API `POST /api/audit/seo-pipeline`.
- **Paths:** `shared/seo-pipeline/types.ts`, `server/audit/{run-seo-pipeline,run-cluster-meta-audit}.ts`, `server/routes/audit-seo-pipeline.ts`, `server/app.ts`
- **Tests:** `npm test` — 267 passed; lint · typecheck — ok
