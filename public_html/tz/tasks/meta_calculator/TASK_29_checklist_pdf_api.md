# TASK_29 — PDF SEO-чеклиста (API + титульный лист)

**Волна:** 5 · **Статус:** done

## Цель

Серверная генерация PDF-отчёта по результату SEO-чеклиста. Титульный лист — по структуре `page page--start` из отчётов Авроры.

## Референс титула

[Пример](http://report.avroraweb.beget.tech/httpsnovyijbalkon54rf/2061/) — первый блок `.page.page--start`:

1. Верхний ряд: логотип/бренд слева + контакты справа (Email / Телефон / Сайт)
2. Заголовок: название отчёта + URL сайта
3. Строка периода/даты

Для чеклиста: заголовок `SEO-чеклист сайта {siteUrl}`; дата — `Дата проверки: {checkedAt}`.  
Контакты: из env `REPORT_CONTACT_EMAIL` / `REPORT_CONTACT_PHONE` / `REPORT_CONTACT_SITE` (не копировать Аврору); если пусто — только бренд Meta Calculator.

## Checklist

- [x] `server/pdf/checklist-report.ts` — pdfkit + Roboto: титул (page--start) → page-break → сводка → секции/пункты со статусами
- [x] `server/routes/audit-checklist-report.ts` — `POST /api/audit/checklist-report`, body = `ChecklistAuditResult`
- [x] Регистрация маршрута в `server/app.ts`
- [x] Тесты: `server/pdf/checklist-report.test.ts` (`%PDF`), `server/app.test.ts` (валидация + Content-Type)
- [x] Строка в `docs/architecture/server.md` и `docs/map.md`
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** PDF SEO-чеклиста: титул page--start (бренд + опциональные контакты из `REPORT_CONTACT_*`), сводка и секции со статусами; API `POST /api/audit/checklist-report`.
- **Paths:** `server/pdf/checklist-report.ts`, `server/pdf/checklist-report.test.ts`, `server/routes/audit-checklist-report.ts`, `server/app.ts`, `server/app.test.ts`, `docs/architecture/server.md`, `docs/map.md`, `.env.example`
- **Tests:** 219 тестов (`npm test`), `npm run lint`, `npm run typecheck` — ok
