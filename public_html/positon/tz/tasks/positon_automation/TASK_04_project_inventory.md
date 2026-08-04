# TASK_04: inventory проектов

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md)

## Checklist

- [x] `GetProjectsList` + `GetDirectoryList`
- [x] Нормализация списка проектов для CLI `sync`
- [x] Лог предупреждения: проект без Yandex/Google в Searchers (при первом GetProjectParams)

## Outcome

- **Done:** `syncProjectInventory` — объединяет справочники и проекты, фильтр по `PROJECT_IDS`, probe Searchers для первых 5 проектов.
- **Paths:** `src/sync/inventory.ts`, `src/sync/inventory.test.ts`
- **Tests:** `npm test` — inventory mock test OK
