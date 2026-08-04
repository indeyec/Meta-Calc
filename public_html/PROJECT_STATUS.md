# Статус проекта (читать первым в каждом чате)

> **Агенты:** затем `AGENTS.md`. В конце сессии — [`agent-context.mdc`](.cursor/rules/agent-context.mdc): **ровно пять** секций `##`, ≤80 строк.  
> Handoff: [docs/handoff.md](docs/handoff.md).

**Last updated:** 2026-08-04 · Доска ТЗ: [tz/BOARD.md](tz/BOARD.md)

## Current focus

Архивация репозитория: ZIP без секретов и `node_modules`, runbook восстановления.

## In progress

- (none)

## Blocked

- (none)

## Next steps

1. `npm run archive:prepare` — собрать ZIP в `.scratch/archives/`
2. Проверить SHA256 из `.manifest.json` / `.sha256`
3. Хранить `.env` и `positon/.env` отдельно от архива

## Last session

- Скрипт `scripts/create-archive.mjs`, команды `npm run archive` / `archive:prepare`
- Runbook [`docs/runbooks/archive-project.md`](docs/runbooks/archive-project.md)
- Исправлены тесты positon (cwd) и typecheck query-clustering
