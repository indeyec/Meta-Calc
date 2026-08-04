# Meta Calculator

Визуальный контроль фраз в meta title, description и keywords: ввод списка фраз, подсчёт частот, метки покрытия, подсветка keywords и аудит сайта с PDF-отчётом.

## Требования

- Node.js 20+

## Команды

| Команда | Назначение |
|---------|------------|
| `npm run dev` | Локальный dev server (Vite) |
| `npm run dev:server` | Локальный API-сервер (порт 3001) |
| `npm run start:server` | Запуск API-сервера |
| `npm run build` | Production-сборка в `dist/` |
| `npm run build:hosting` | Сборка + папка `ready-site/` для статического хостинга |
| `npm start` | Production: сборка + сервер (фронтенд + API) |
| `npm run preview` | Просмотр production-сборки |
| `npm test` | Unit-тесты (Vitest) |
| `npm run typecheck` | Проверка типов TypeScript |
| `npm run lint` | ESLint для `src/` и `server/` |
| `npm run archive:prepare` | Сборка + ZIP для архивации (см. [`docs/runbooks/archive-project.md`](docs/runbooks/archive-project.md)) |

## Структура

| Путь | Назначение |
|------|------------|
| `src/core/` | Парсинг фраз, матчеры title/description/keywords |
| `src/ui/` | Разметка, колонки, аудит, стили, `initApp` |
| `src/api/` | HTTP-клиент аудита |
| `src/main.ts` | Точка входа браузера |
| `server/` | Node API (краулер, scoring, PDF) |
| `tz/` | Спецификация и задачи |

## Использование

1. `npm install`
2. `npm run dev` — открыть URL из терминала
3. Ввести фразы (по одной на строку) → **Рассчитать**
4. Заполнить Title / Description / Keywords — метки `t`/`d` и подсветка обновляются live

### Аудит сайта

1. В отдельном терминале: `npm run dev:server` (API на порту 3001)
2. `npm run dev` — открыть URL из терминала
3. В **правом блоке** вставить фразы с частотностью (из Яндекс.Вебмастера) и указать URL
4. **Проверить сайт (90/10)** — scoring-аудит всего сайта; **Gap-аудит** — релевантные недостающие фразы; **SEO-чеклист** — отчёт по 189 пунктам (`/checklist`, **Скачать PDF**); **Meta по кластерам** — Google Таблица → `/cluster-meta-report`; **Проверить страницу** — аудит одной страницы со сниппетом и H1
5. После site-wide аудита — **Скачать PDF** (scoring или gap)

Подробнее — [`docs/PROJECT.md`](docs/PROJECT.md), архитектура API — [`docs/architecture/server.md`](docs/architecture/server.md).

## Публикация на хостинг

### С аудитом сайта (рекомендуется)

На сервере с Node.js 20+:

```bash
npm install
npm start
```

Сервер отдаёт фронтенд и API с одного порта. Подробнее: [`docs/runbooks/deploy-node.md`](docs/runbooks/deploy-node.md).

### Только калькулятор (Beget, статика)

1. `npm run build:hosting` — готовая папка `ready-site/`
2. Загрузите **всё содержимое** `ready-site/` в `public_html` на Beget
3. Привяжите домен и включите SSL в панели Beget

Аудит на статическом хостинге не работает. Пошаговая инструкция: [`docs/runbooks/deploy-beget.md`](docs/runbooks/deploy-beget.md).
