# TASK_13 — Scoring 90/10

**Волна:** 2 · **Статус:** done

## Checklist

- [x] `server/scoring/` — оценка покрытия фраз: title 90%, description 10% (матчеры из `src/core`)
- [x] Пер-фраза: в title → 0.9, только в description → 0.1, иначе 0; keywords — отдельная метрика coverage
- [x] `POST /api/audit/score` — JSON `{ phrases, pages }` → `{ pages, summary }`
- [x] Unit-тесты scoring + API endpoint (Vitest, node)
- [x] `npm test` · `npm run typecheck` — 0 регрессий; `eslint server/` — ok
- [x] Обновить `docs/map.md`, `AGENTS.md`

## Outcome

- **Done:** Scoring 90/10: для каждой фразы title даёт 0.9, только description — 0.1; итоговый балл страницы 0–100. Используются матчеры волны 1 (`getPhraseMarks`, `phraseMatchesKeyword`). Keywords — отдельный coverage, не входит в 90/10. API `POST /api/audit/score`.
- **Paths:** `server/scoring/score.ts`, `server/scoring/types.ts`, `server/routes/audit-score.ts`, `server/app.ts`
- **Tests:** `npm test` — 87 passed (+9 scoring); `npm run typecheck` — ok; `eslint server/` — ok
