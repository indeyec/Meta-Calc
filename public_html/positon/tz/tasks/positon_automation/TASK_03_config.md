# TASK_03: конфигурация

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md) · OD-1–OD-4

## Checklist

- [x] `.env.example` — плейсхолдеры (без секретов)
- [x] `.env` — локальные credentials; **в `.gitignore`**
- [x] `src/config/` — `loadConfig`, валидация POSITON_* 
- [x] Фильтр `PROJECT_IDS` (comma-separated)
- [x] `AlertRulesConfig` — пороги и флаги алертов

## Outcome

- **Done:** `loadConfig` / `AppConfig`, alert rules defaults, `isSmtpConfigured`, тесты 6 cases.
- **Paths:** `src/config/load-config.ts`, `types.ts`, `index.ts`, `.env.example`
- **Tests:** `npm test` — 11 passed (incl. config)
