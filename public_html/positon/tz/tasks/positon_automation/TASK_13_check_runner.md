# TASK_13: запуск проверок

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md) · R3.6

## Checklist

- [x] `StartProject` по ProjectIDs
- [x] Pre-check `GetBalance` vs RequestsAll
- [x] Обработка 1003 (уже проверяется), 1004 (мало баланса)
- [x] CLI `start-check`

## Outcome

- **Done:** `startProjectChecks`, `waitForChecksComplete`; CLI `start-check`.
- **Paths:** `src/sync/check-runner.ts`
- **Tests:** manual против API; mock — backlog
