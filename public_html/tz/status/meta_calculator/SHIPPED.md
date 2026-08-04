# SHIPPED: meta_calculator (волны 1–5)

**Дата:** 2026-07-24

## Что сдано

- Волна 1: калькулятор фраз, метки t/d, keywords
- Волна 2: Node API, краулер, scoring 90/10, PDF scoring
- Волна 3: SEO-чеклист (189 пунктов), аудит страницы, production `npm start`
- Волна 4: gap-аудит (LSI/intent/relevance), PDF gap
- Волна 5: cluster-meta отчёт (`/cluster-meta-report`), PDF SEO-чеклиста

## Публикация

| Режим | Команда / артефакт | Инструкция |
|-------|-------------------|------------|
| Полный (фронт + API) | `npm start` → `dist/` + API | [`docs/runbooks/deploy-node.md`](../../../docs/runbooks/deploy-node.md) |
| Только калькулятор (статика) | `npm run build:hosting` → `ready-site/` | [`docs/runbooks/deploy-beget.md`](../../../docs/runbooks/deploy-beget.md) |

Контакты на титуле PDF чеклиста: `REPORT_CONTACT_*` в `.env` (см. `.env.example`).

## Ключевые пути

- UI: `src/ui/`, маршруты в `src/main.ts` (`/`, `/checklist`, `/cluster-meta-report`)
- API: `server/` — health, crawl, score, gap, checklist, checklist-report, cluster-meta
- PDF: `server/pdf/{report,gap-report,checklist-report}.ts`
- Артефакты: `dist/` (gitignore), `ready-site/` (gitignore)

## Проверки перед выкладкой

`npm test` · `npm run lint` · `npm run typecheck` · `npm run build` / `build:hosting`
