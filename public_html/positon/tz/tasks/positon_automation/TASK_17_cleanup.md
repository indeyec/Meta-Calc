# TASK_17: refactor и hygiene (финальная)

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md)

## Checklist

- [x] Удалить dead code, дубли, временные флаги
- [x] `docs/map.md`, `docs/PROJECT.md`, `AGENTS.md` — актуальны
- [x] `.env.example` полный
- [x] lint + typecheck + tests green
- [x] `report (2).html` в корне — удалить или оставить только fixtures/

## Outcome

- **Done:** удалён `report (2).html` из корня; docs/AGENTS обновлены; validation green.
- **Paths:** корень, `docs/`, `AGENTS.md`, `.env.example`
- **Tests:** `npm run test:ci` — OK
