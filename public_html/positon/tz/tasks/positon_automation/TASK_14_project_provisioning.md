# TASK_14: provisioning проектов

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md) · R3.7

## Checklist

- [x] `CreateProject` + `SearchRegion` для валидации ПС
- [x] `PhrasesAdd` в существующий проект
- [x] CLI или config-driven batch (опционально)

## Outcome

- **Done:** `validateSearchers`, `createProjectWithSearchers`, `addPhrasesToProject`; CLI `create-project`, `phrases-add`.
- **Paths:** `src/sync/provisioning.ts`
- **Tests:** manual против API
