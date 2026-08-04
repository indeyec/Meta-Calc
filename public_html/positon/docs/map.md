# Карта документации

> Обновлять при добавлении файлов в `docs/` или смене границ модулей.

## Корень

| Документ | Назначение |
|----------|------------|
| [PROJECT.md](./PROJECT.md) | Паспорт проекта |
| [handoff.md](./handoff.md) | Лимиты handoff |
| [map.md](./map.md) | Этот файл |

## Архитектура

| Шард | Тема |
|------|------|
| [positon-api-integration.md](./architecture/positon-api-integration.md) | JSON API v2 Positon.ru |
| [positon-html-landing-export.md](./architecture/positon-html-landing-export.md) | HTML экспорт №4 (посадочные) |

## ТЗ

| Путь | Тема |
|------|------|
| [tz/specs/positon_automation/TZ_positon_automation.md](../tz/specs/positon_automation/TZ_positon_automation.md) | Спека эпика |
| [tz/status/positon_automation/](../tz/status/positon_automation/) | Статус и TASK |

## Fixtures

| Файл | Назначение |
|------|------------|
| [fixtures/positon-landing-report-sample.html](../fixtures/positon-landing-report-sample.html) | Образец HTML №4 |

## Код (`src/`)

| Модуль | Путь |
|--------|------|
| API client | `src/api/` |
| Config | `src/config/` |
| Extract / import | `src/extract/`, `src/import/` |
| Sync | `src/sync/` |
| Storage | `src/storage/` |
| Alerts / notify | `src/alerts/`, `src/notify/` |
| Scheduler | `src/scheduler/` |
| Web | `src/web/`, `public/` |
| CLI | `src/cli/index.ts` |

## Локальная конфигурация

| Файл | Назначение |
|------|------------|
| `.env.example` | Шаблон переменных (без секретов) |
| `.env` | Локальные credentials — **не в git** |

## Агент

| Путь | Назначение |
|------|------------|
| `AGENTS.md` | Навигация агента |
| `PROJECT_STATUS.md` | Handoff сессии |
| `.cursor/rules/` | Правила Cursor |
| `tz/` | Спеки и задачи |
