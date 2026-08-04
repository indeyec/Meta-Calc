# TASK_07 — Tooling

**Волна:** 1 · **Статус:** done

## Checklist

- [x] Vite: `index.html`, entry `src/main.ts`, `vite.config.ts`
- [x] `npm run dev` — dev server; `build` / `preview` — production bundle
- [x] Стили загружаются в браузере (без `node:fs` в клиентском бандле)
- [x] `npm run typecheck` — `tsc --noEmit` без ошибок (app-код)
- [x] `npm run lint` — ESLint на `src/`
- [x] `README.md` — назначение, команды, структура
- [x] `AGENTS.md` — актуальные команды dev/lint/typecheck
- [x] `npm test` — 0 регрессий

## Outcome

- **Done:** Vite dev/build/preview; entry `src/main.ts` → `initApp`. ESLint (flat config) + `typecheck` (app-код, без `*.test.ts`). `styles.ts`: `?raw` в браузере, disk fallback только при `import.meta.env.VITEST`.
- **Paths:** `index.html`, `src/main.ts`, `src/vite-env.d.ts`, `vite.config.ts`, `eslint.config.js`, `README.md`, `package.json`, `tsconfig.json`, `src/ui/styles.ts`, `AGENTS.md`
- **Tests:** `npm test` — 36 passed; `npm run typecheck` — ok; `npm run lint` — ok; `npm run build` — ok
