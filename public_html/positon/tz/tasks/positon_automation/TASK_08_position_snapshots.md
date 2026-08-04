# TASK_08: snapshot store и diff

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md) · R3.2

## Checklist

- [x] SQLite schema: snapshots (report type, project, date, payload JSON)
- [x] Save после extract-top20 и landing-report
- [x] Diff: delta позиций, вход/выход ТОП20, смена landingUrl
- [x] Ключ снимка: project + reportDate + source

## Outcome

- **Done:** `SnapshotStore` (better-sqlite3), `diffTop20Reports`, `diffLandingReports`, dedup table.
- **Paths:** `src/storage/snapshot-store.ts`, `diff.ts`, `snapshot-diff.test.ts`
- **Tests:** save/load + diff unit tests — OK
