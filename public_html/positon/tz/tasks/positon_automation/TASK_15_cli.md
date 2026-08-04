# TASK_15: CLI entrypoints

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md)

## Checklist

- [x] `extract-top20`, `import-landing-html`, `landing-report`
- [x] `sync`, `alert-run`, `start-check`
- [x] `package.json` bin + `npm run` scripts
- [x] Help / exit codes

## Outcome

- **Done:** `src/cli/index.ts`, bin `positon`, команды sync/extract/landing/alert/start-check/scheduler/create-project/phrases-add.
- **Paths:** `src/cli/index.ts`, `package.json` (`bin`, `npm run positon`, `test:ci`)
- **Tests:** `npm run build` OK
