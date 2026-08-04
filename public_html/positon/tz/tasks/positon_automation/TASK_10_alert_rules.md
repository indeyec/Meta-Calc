# TASK_10: движок правил алертов

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md) · R3.3

## Checklist

- [x] `src/alerts/` — правила на базе diff из TASK_08
- [x] improved / declined / entered / dropped / top20_enter / top20_exit
- [x] landing_url_changed
- [x] Dedup по ALERT_DEDUP_HOURS
- [x] Структура AlertEvent для email

## Outcome

- **Done:** `evaluateDiffs`, `filterUndeliveredAlerts`, `AlertEvent` с dedup key.
- **Paths:** `src/alerts/rules-engine.ts`
- **Tests:** diff→alert в `snapshot-diff.test.ts` — OK
