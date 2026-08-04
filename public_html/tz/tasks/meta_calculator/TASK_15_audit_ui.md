# TASK_15 — UI аудита сайта

**Волна:** 2 · **Статус:** done

## Checklist

- [x] Поле URL сайта и кнопка «Проверить сайт» в input-view
- [x] Прогресс аудита: discover → meta → score
- [x] Таблица результатов (URL, балл, покрытие title/desc/keywords)
- [x] Кнопка «Скачать PDF» — `POST /api/audit/report`
- [x] API-клиент `src/api/audit-client.ts`, proxy `/api` в Vite dev
- [x] Unit-тесты UI и audit-client (Vitest, happy-dom)
- [x] `npm test` · `npm run typecheck` — 0 регрессий; eslint на затронутых путях — ok
- [x] Обновить `docs/map.md`, `AGENTS.md`

## Outcome

- **Done:** UI аудита: URL + «Проверить сайт» запускает цепочку discover → meta → score; отображаются прогресс, сводка, таблица страниц; «Скачать PDF» скачивает отчёт. Vite proxy `/api` → `127.0.0.1:3001`.
- **Paths:** `src/api/audit-client.ts`, `src/ui/audit.ts`, `src/ui/app.ts`, `src/ui/layout.ts`, `src/ui/styles.css`, `vite.config.ts`
- **Tests:** `npm test` — 98 passed (+7 UI audit); `npm run typecheck` — ok
