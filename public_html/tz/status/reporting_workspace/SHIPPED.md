# SHIPPED: reporting_workspace (волна 9)

**Дата:** 2026-07-27

## Что сдано

- Локальные проекты в браузере: URL сайта, фразы калькулятора и аудита, meta title / description / keywords
- Пикер на главной: создать, переключить, удалить проект; индикатор текущего
- Автосохранение в `localStorage` при изменениях
- Экспорт / импорт проекта как JSON
- Дашборд: покрытие title/description, счётчики фраз и уникальных слов

## Публикация

Только клиент (без серверного API):

| Режим | Команда / артефакт | Инструкция |
|-------|-------------------|------------|
| Статика | `npm run build` → `dist/` | [`docs/runbooks/deploy-beget.md`](../../../docs/runbooks/deploy-beget.md) |
| Полный (фронт + API) | `npm start` | [`docs/runbooks/deploy-node.md`](../../../docs/runbooks/deploy-node.md) |

Блок «Проект» и «Сводка проекта» на главной, под шапкой.

## Ключевые пути

- Типы: `shared/workspace/types.ts`
- Store: `src/ui/workspace-store.ts` (CRUD, autosave, `localStorage`)
- UI: `src/ui/workspace-picker.ts`, `workspace-export.ts`, `workspace-dashboard.ts`
- Интеграция: `src/ui/layout.ts`, `src/ui/app.ts`

## Проверки перед выкладкой

`npm test` · `npm run lint` · `npm run typecheck` · `npm run build`
