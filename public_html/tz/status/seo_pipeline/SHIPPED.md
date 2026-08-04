# SHIPPED: seo_pipeline (волна 7)

**Дата:** 2026-07-27

## Что сдано

- Сквозной SEO Pipeline: кластеризация → cluster-meta аудит → gap по кластерам → контент-бриф
- Импорт кластеров из localStorage-сессии кластеризации (без ручной перекладки)
- Контент-бриф на кластер: топ-7 фраз, рекомендуемый H1, лимиты title (30–60) / description (70–160)
- Страница `/seo-pipeline` — wizard из 4 шагов
- Экспорт брифа: XLSX и PDF; кнопки на шаге 4

## Публикация

Функция требует Node API (краулер, scoring, gap, PDF):

| Режим | Команда / артефакт | Инструкция |
|-------|-------------------|------------|
| Полный (фронт + API) | `npm start` → `dist/` + API | [`docs/runbooks/deploy-node.md`](../../../docs/runbooks/deploy-node.md) |
| Только калькулятор (статика) | `npm run build:hosting` → `ready-site/` | [`docs/runbooks/deploy-beget.md`](../../../docs/runbooks/deploy-beget.md) — SEO Pipeline недоступен без API |

Маршрут: `/seo-pipeline`. Кнопка на главной — «SEO Pipeline».

## Ключевые пути

- Оркестратор: `server/audit/run-seo-pipeline.ts`
- Контент-бриф: `server/audit/content-brief.ts`
- Экспорт: `server/audit/export-content-brief-xlsx.ts`, `server/pdf/content-brief-report.ts`
- API: `POST /api/audit/seo-pipeline`, `POST /api/audit/content-brief-report`, `POST /api/audit/content-brief-xlsx`
- UI: `src/ui/seo-pipeline-*.ts`, маршрут в `src/main.ts`
- Клиент: `src/api/seo-pipeline-client.ts`
- Типы: `shared/seo-pipeline/types.ts`

## Проверки перед выкладкой

`npm test` · `npm run lint` · `npm run typecheck` · `npm run build`
