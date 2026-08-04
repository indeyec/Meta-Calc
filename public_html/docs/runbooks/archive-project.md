# Архивация проекта

Подготовка исходников Meta Calculator к долгосрочному хранению или передаче без `node_modules`, сборок и секретов.

## Быстрый старт

```bash
npm run archive:prepare
```

Создаёт ZIP в `.scratch/archives/metaCalkulator-YYYY-MM-DD.zip` и рядом:

- `metaCalkulator-YYYY-MM-DD.manifest.json` — состав и шаги восстановления
- `metaCalkulator-YYYY-MM-DD.sha256` — контрольная сумма

## Что попадает в архив

- Исходный код (`src/`, `server/`, `positon/src/`, `shared/`, `scripts/`)
- Документация (`docs/`, `tz/`, `AGENTS.md`, `PROJECT_STATUS.md`)
- Манифесты и lock-файлы (`package.json`, `package-lock.json`, `positon/package-lock.json`)
- Примеры окружения (`.env.example`, `positon/.env.example`)

## Что исключено

| Путь / шаблон | Причина |
|---------------|---------|
| `node_modules/`, `positon/node_modules/` | Восстанавливается через `npm install` |
| `dist/`, `positon/dist/`, `ready-site/`, `hosting/` | Сборка |
| `.scratch/` | Временные артефакты |
| `.env`, `.env.local`, `positon/.env` | Секреты |
| `positon/data/`, `*.db` | Локальные данные Positon |

## Перед архивацией (рекомендуется)

```bash
npm run typecheck
npm run lint
npm test
npm run test --prefix positon
npm run build
npm run positon:build
```

Зафиксируйте в `PROJECT_STATUS.md` известные хвосты, если проверки не зелёные.

## Восстановление из архива

1. Распаковать ZIP в пустую папку.
2. `npm install`
3. `npm run positon:install`
4. Скопировать `.env.example` → `.env` и `positon/.env.example` → `positon/.env`, заполнить значения.
5. `npm run build` и `npm run positon:build`
6. Запуск: `npm start` (фронт + API) или `npm run dev` + `npm run dev:server`.

Подробнее по деплою: [`deploy-node.md`](./deploy-node.md).

## Проверка целостности

```bash
# PowerShell (из .scratch/archives/)
Get-FileHash metaCalkulator-YYYY-MM-DD.zip -Algorithm SHA256
```

Сравнить с содержимым `metaCalkulator-YYYY-MM-DD.sha256`.

## Ручная архивация

Если `tar` недоступен, упакуйте корень репозитория вручную, соблюдая таблицу исключений выше.
