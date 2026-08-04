# TASK_07: отчёт по посадочным (группировка)

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md) · R2.4–R2.7

## Checklist

- [x] `src/extract/landing-report.ts`
- [x] Фильтр: position 1..150, landingUrl ≠ `-`
- [x] Группировка: `landingUrl → phrases[]`
- [x] Секция `unmapped` для position>0 но landingUrl=`-`
- [x] JSON: projectName, groupName, reportDate, source=html, landingPages[], unmapped[]

## Outcome

- **Done:** `buildLandingReport`, `buildLandingReportFromHtml`.
- **Paths:** `src/extract/landing-report.ts`, `landing-report.test.ts`
- **Tests:** grouping + unmapped unit test — OK
