# Паспорт проекта

> Краткий обзор для людей и агентов. Обновлять при смене стека или границ системы.

## Название

Meta Calculator (metaCalkulator)

## Назначение

Визуальный контроль списка поисковых фраз при заполнении meta title, description и keywords. Пользователь вводит фразы (по одной на строку); после расчёта левая колонка показывает исходный список, средняя — частоту повторений; метки `t`/`d` и подсветка keywords обновляются в реальном времени. Режимы аудита: scoring 90/10, gap-аудит (релевантные недостающие фразы), SEO-чеклист (189 пунктов + PDF), meta по кластерам из Google Таблицы, аудит одной страницы — с PDF-отчётами (scoring, gap, чеклист). Кластеризация запросов из CSV (волна 6): CRUD кластеров, автораспределение, экспорт XLSX / CSV для cluster-meta. SEO Pipeline (волна 7): сквозной wizard «семантика → meta → gap → контент-бриф» с экспортом XLSX/PDF. Аудит качества meta сайта (волна 8): site-wide балл title / description / контент, таблица страниц, PDF. Reporting workspace (волна 9): локальные проекты в браузере (фразы, meta, URL), автосохранение, экспорт/импорт JSON, дашборд метрик. PageRank и перелинковка (волна 10): краул графа ссылок, расчёт PageRank, рекомендации донор→цель→анкор из Google Таблицы, PDF.

## Стек

| Слой | Технология |
|------|------------|
| Frontend | TypeScript, vanilla DOM (без фреймворка) |
| Сборка / dev | Vite 7 |
| Тесты | Vitest + happy-dom |
| Линт / типы | ESLint (flat config), `tsc --noEmit` |
| Backend | Node.js API (`server/`), TypeScript, `tsx` |
| БД | — |
| Infra | — |

## Структура репозитория

| Путь | Ответственность |
|------|-----------------|
| `src/core/` | Парсинг фраз, подсчёт частот, матчеры title/description/keywords |
| `src/ui/` | Разметка, состояния ввода/результата/аудита, колонки, стили, workspace, `initApp` |
| `src/api/` | HTTP-клиенты аудита (`audit-client`, `checklist-client`, `cluster-meta-client`, `seo-pipeline-client`) |
| `src/main.ts` | Точка входа браузера, маршруты `/`, `/checklist`, `/cluster-meta-report`, `/query-clustering`, `/seo-pipeline`, `/internal-links` |
| `server/` | Node API: краулер, scoring 90/10, gap, чеклист, cluster-meta, SEO Pipeline, PDF |
| `index.html` | HTML-оболочка Vite |
| `docs/` | As-built документация |
| `shared/workspace/` | Типы локальных проектов (волна 9) |
| `tz/` | Спецификация и задачи (волны 1–9) |

## Команды

См. [`README.md`](../README.md) и [`AGENTS.md`](../AGENTS.md).

| Команда | Назначение |
|---------|------------|
| `npm run dev` | Локальный dev server (Vite, proxy `/api`) |
| `npm run dev:server` | Локальный API-сервер (порт 3001) |
| `npm run start:server` | Запуск API-сервера |
| `npm run build` | Production-сборка в `dist/` |
| `npm run build:hosting` | Сборка + `ready-site/` для хостинга |
| `npm run preview` | Просмотр production-сборки |
| `npm test` | Unit-тесты |
| `npm run typecheck` | Проверка типов (app-код, без `*.test.ts`) |
| `npm run lint` | ESLint для `src/` и `server/` |

## Архитектура

Вход: [`docs/map.md`](./map.md) → [`docs/architecture/overview.md`](./architecture/overview.md).

Кратко: **core** — чистая логика без DOM; **ui** — рендер и события; **api** — клиент аудита; **server** — Node API. Зависимости: `ui → core`, `ui → api`, `server/scoring → core`.

## Конвенции

- Идентификаторы в коде — English
- `docs/` и `tz/` — русский (см. [`communication.mdc`](../.cursor/rules/communication.mdc))
- Правила агента — `.cursor/rules/`
- UI-строки — русский (продуктовая локаль)
