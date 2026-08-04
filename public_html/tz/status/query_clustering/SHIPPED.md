# SHIPPED: query_clustering (волна 6)

**Дата:** 2026-07-27

## Что сдано

- Клиентская кластеризация запросов из CSV: загрузка нескольких файлов, CRUD кластеров (имя + seeds)
- Автораспределение по score, интент, минус-слова, дедупликация, фильтр, drag-and-drop переназначение
- Экспорт XLSX, CSV для cluster-meta, JSON-шаблоны кластеров
- Deep-link в cluster-meta отчёт (`/cluster-meta-report`)
- localStorage-сессия, UI-тесты + smoke e2e

## Публикация

Клиентская функция — входит в общую сборку:

| Режим | Команда / артефакт | Инструкция |
|-------|-------------------|------------|
| Полный (фронт + API) | `npm start` → `dist/` + API | [`docs/runbooks/deploy-node.md`](../../../docs/runbooks/deploy-node.md) |
| Только калькулятор (статика) | `npm run build:hosting` → `ready-site/` | [`docs/runbooks/deploy-beget.md`](../../../docs/runbooks/deploy-beget.md) |

Маршрут: `/query-clustering`. Кнопка на главной — «Кластеризация запросов».

## Ключевые пути

- Core: `src/core/query-clustering/` — parse, dedupe, minus-words, score, assign, export
- UI: `src/ui/query-clustering-*.ts`, маршрут в `src/main.ts`
- Типы: `shared/query-clustering/types.ts`
- Зависимость: `xlsx` (экспорт XLSX)

## Проверки перед выкладкой

`npm test` · `npm run lint` · `npm run typecheck` · `npm run build` / `build:hosting`
