# TASK_05: extract отчёта ТОП20 (API)

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md) · R1.*

## Checklist

- [x] `src/extract/top20-report.ts`
- [x] `src/extract/searcher-filter.ts` — Yandex/Google, все регионы
- [x] `GetProjectParams` с ShowPreviousCheck для delta
- [x] Фильтр: фраза в отчёте если любая ПС ∈ 1..20
- [x] status: unchanged/improved/declined/entered/dropped/not_found/not_checked
- [x] JSON output: projectName, reportDate, source=api, phrases[]

## Outcome

- **Done:** `fetchTop20Report`, `buildTop20ReportFromProjectParams`, `position-status`, `searcher-filter`.
- **Paths:** `src/extract/top20-report.ts`, `position-status.ts`, `searcher-filter.ts`, `top20-report.test.ts`
- **Tests:** unit tests для filter, status, TOP20 build — OK
