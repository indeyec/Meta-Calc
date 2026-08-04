# Статус проекта (читать первым в каждом чате)

> **Агенты:** затем `AGENTS.md`. В конце сессии — [`agent-context.mdc`](.cursor/rules/agent-context.mdc): **ровно пять** секций `##`, ≤80 строк.  
> Handoff: [docs/handoff.md](docs/handoff.md).

**Last updated:** 2026-08-04 · Доска ТЗ: [tz/BOARD.md](tz/BOARD.md)

## Current focus

Веб-приложение positon: экспорт CSV ТОП20 (Яндекс / Google) на `/positon/`.

## In progress

- (none)

## Blocked

- (none)

## Next steps

1. `npm run dev` → http://localhost:3000 (или через прокси `/positon/`)
2. Ручная проверка кнопок «Яндекс» / «Google» в таблице проектов
3. Настроить SMTP для email-алертов из UI

## Last session

- Fix: CSV ТОП20 404 — пересборка `positon/dist`, перезапуск на 3002; `start-prod` пересобирает при изменении routes
