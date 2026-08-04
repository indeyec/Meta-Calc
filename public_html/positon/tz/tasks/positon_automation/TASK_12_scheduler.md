# TASK_12: планировщик

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md) · R3.1

## Checklist

- [x] `src/scheduler/` — cron (node-cron или системный cron + CLI)
- [x] Цикл: sync → extract-top20 → diff → alert-run
- [x] Poll `CheckNow` — повтор после завершения проверки
- [x] Retry при transient API errors

## Outcome

- **Done:** `runSchedulerCycle`, `startScheduler` (node-cron), retry на 1001.
- **Paths:** `src/scheduler/run-cycle.ts`
- **Tests:** `positon scheduler` — manual; unit через mocked client — backlog
