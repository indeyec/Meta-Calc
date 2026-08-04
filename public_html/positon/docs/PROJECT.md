# Паспорт проекта

> Краткий обзор для людей и агентов. Обновлять при смене стека или границ системы.

## Название

Positon Automation

## Назначение

Сервис на Node.js/TypeScript для интеграции с [Positon.ru](https://positon.ru/): отчёты по позициям (ТОП20 через API), отчёты по посадочным страницам (HTML экспорт №4), email-алерты, запуск проверок.

## Стек

| Слой | Технология |
|------|------------|
| Runtime | Node.js 20+ |
| Язык | TypeScript |
| HTML parse | cheerio |
| Web | Express 5 |
| Хранилище | SQLite (снимки) |
| Email | SMTP |
| Infra | Docker Compose (план) |

## Структура репозитория

| Путь | Ответственность |
|------|-----------------|
| `src/` | Код сервиса (api, extract, import, alerts, cli) |
| `fixtures/` | Образцы HTML Positon для тестов |
| `docs/` | Документация |
| `tz/` | ТЗ и задачи |

## Команды

| Команда | Описание |
|---------|----------|
| `npm run dev` | Web UI + API (порт `WEB_PORT`, default 3000) |
| `npm run test:ci` | typecheck + unit tests |
| `npm run build` | компиляция в `dist/` |
| `npm run positon -- sync` | inventory проектов (CLI) |
| `npm run positon -- extract-top20 -p <id>` | отчёт ТОП20 |
| `npm run positon -- landing-report -f <html>` | отчёт посадочных |
| `npm run positon -- alert-run --dry-run` | алерты без отправки |
| `npm run positon -- scheduler` | cron-цикл |

## Архитектура

- [`docs/map.md`](./map.md)
- [`docs/architecture/positon-api-integration.md`](./architecture/positon-api-integration.md)
- [`docs/architecture/positon-html-landing-export.md`](./architecture/positon-html-landing-export.md)

## Конвенции

- Идентификаторы в коде — English
- `docs/` и `tz/` — русский
- Правила агента — `.cursor/rules/`
