# TZ: reporting_workspace (волна 9)

> Локальный workspace в браузере: проекты с фразами и meta, автосохранение, экспорт/импорт JSON, дашборд.

## Назначение

Сохранять контекст работы (URL сайта, списки фраз, title/description/keywords) в проекты без серверного API. Переключение проектов на главной, backup через JSON.

## Scope

| # | Функция |
|---|---------|
| W1 | Проект: URL сайта, фразы калькулятора и аудита, title / description / keywords |
| W2 | Выбор проекта на главной: создать, переключить, удалить; индикатор текущего |
| W3 | Автосохранение в `localStorage` при изменениях |
| W4 | Экспорт / импорт проекта как JSON |
| W5 | Дашборд: сводка метрик проекта (покрытие t/d, счётчики фраз) |
| W6 | Без auth |

## Архитектура

- Типы: `shared/workspace/types.ts`
- Store: `src/ui/workspace-store.ts` (CRUD, autosave)
- UI пикер: `src/ui/workspace-picker.ts`
- Экспорт/импорт: `src/ui/workspace-export.ts`
- Дашборд: `src/ui/workspace-dashboard.ts`
- Интеграция: `layout.ts`, `app.ts`

## Coverage matrix

| Требование | TASK |
|------------|------|
| W1, W3 — типы, store, CRUD, autosave | TASK_01 |
| W2 — UI пикер на главной | TASK_02 |
| W4 — экспорт / импорт JSON | TASK_03 |
| W5 — дашборд метрик | TASK_04 |
| Cleanup, docs, тесты | TASK_05 |

## Non-goals

- Серверное хранение / БД / API проектов
- Кластеризация, SEO Pipeline, cluster-meta в сущности проекта
- История аудитов на сервере
- Единый сводный PDF
- Auth / multi-user
- Отдельная страница `/workspace`
