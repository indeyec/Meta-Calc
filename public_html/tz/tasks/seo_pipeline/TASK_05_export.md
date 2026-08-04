# TASK_05 — Экспорт брифа XLSX / PDF

**Волна:** 7 · **Статус:** done

## Checklist

- [x] `server/pdf/content-brief-report.ts` — PDF брифа
- [x] `server/audit/export-content-brief-xlsx.ts` — XLSX брифа
- [x] API routes для скачивания
- [x] Unit-тесты
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** Экспорт контент-брифа: PDF (`POST /api/audit/content-brief-report`) и XLSX (`POST /api/audit/content-brief-xlsx`); кнопки «Скачать XLSX/PDF» на шаге 4 wizard.
- **Paths:** `server/pdf/content-brief-report.ts`, `server/audit/export-content-brief-xlsx.ts`, `server/audit/parse-content-brief-export.ts`, `server/routes/audit-content-brief-report.ts`, `server/routes/audit-content-brief-xlsx.ts`, `server/app.ts`, `src/api/seo-pipeline-client.ts`, `src/ui/seo-pipeline-render.ts`, `src/ui/seo-pipeline-page.ts`
- **Tests:** `npm test` — 293 passed; lint · typecheck — ok
