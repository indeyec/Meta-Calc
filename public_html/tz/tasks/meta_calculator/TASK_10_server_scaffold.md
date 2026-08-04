# TASK_10 — Server scaffold (волна 2)

**Волна:** 2 · **Статус:** done

## Checklist

- [x] `server/` — каркас Node API: entry, роутинг, конфиг порта из env
- [x] `GET /api/health` — JSON `{ status: "ok" }`
- [x] `npm run dev:server` — локальный запуск с hot reload
- [x] `npm run start:server` — production-запуск
- [x] `tsconfig.server.json` — typecheck сервера (без DOM)
- [x] ESLint и `typecheck` покрывают `server/`
- [x] Unit/integration-тест health endpoint (Vitest, node)
- [x] `npm test` · `npm run typecheck` — 0 регрессий; `eslint server/` — ok
- [x] Обновить `docs/map.md`, `AGENTS.md`, `docs/PROJECT.md` (строка Backend)

## Outcome

- **Done:** Каркас Node API в `server/`: конфиг (`PORT`, `HOST`), HTTP-роутинг, `GET /api/health`, 404 для неизвестных путей. Скрипты `dev:server` / `start:server` через `tsx`. Отдельный `tsconfig.server.json` без DOM.
- **Paths:** `server/index.ts`, `server/app.ts`, `server/config.ts`, `server/routes/health.ts`, `server/app.test.ts`, `tsconfig.server.json`, `package.json`, `vite.config.ts`, `AGENTS.md`, `docs/PROJECT.md`, `docs/map.md`, `README.md`
- **Tests:** `npm test` — 54 passed (+2 server); `npm run typecheck` — ok; `eslint server/` — ok. Примечание: `npm run lint` падает на pre-existing `@ts-nocheck` в `src/core/stem/snowball-russian.ts` (не из этой задачи).
