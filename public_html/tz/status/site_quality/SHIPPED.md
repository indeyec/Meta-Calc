# SHIPPED: site_quality (волна 8)

**Дата:** 2026-07-27

## Что сдано

- Site-wide аудит качества meta: краул → `computePageQuality` на каждой странице (title, description, контент)
- Ключевой запрос — топ фраза по частотности
- UI на главной: сводка (средний балл, хорошо / внимание / плохо) + таблица страниц
- PDF-отчёт + кнопка «Скачать PDF»

## Публикация

Требует Node API (краулер, bodyText):

| Режим | Команда / артефакт | Инструкция |
|-------|-------------------|------------|
| Полный (фронт + API) | `npm start` | [`docs/runbooks/deploy-node.md`](../../../docs/runbooks/deploy-node.md) |

Кнопка «Качество сайта» в блоке «Аудит страницы» на главной.

## Ключевые пути

- Core: `src/core/page-quality.ts` (переиспользование)
- Server: `server/audit/site-quality-audit.ts`, `server/pdf/site-quality-report.ts`
- API: `POST /api/audit/site-quality`, `POST /api/audit/site-quality-report`
- UI: `src/ui/site-quality-audit.ts`, режим `site-quality-audit` в `app.ts`
- Клиент: `runSiteQualityAudit`, `downloadSiteQualityReport` в `audit-client.ts`

## Проверки перед выкладкой

`npm test` · `npm run lint` · `npm run typecheck` · `npm run build`
