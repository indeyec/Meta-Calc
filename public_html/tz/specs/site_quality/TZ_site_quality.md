# TZ: site_quality (волна 8)

> Site-wide аудит качества meta: title, description, контент — по всем страницам сайта.

## Назначение

Расширить `computePageQuality` (волна 4, аудит одной страницы) на весь сайт: краул, оценка каждой страницы, сводка и PDF.

## Scope

| # | Функция |
|---|---------|
| P1 | Site-wide quality audit: краул → `computePageQuality` на каждой странице (с `bodyText`) |
| P2 | Ключевой запрос — топ фраза по частотности (как в page-audit) |
| P3 | API `POST /api/audit/site-quality` |
| P4 | UI на главной: сводка + таблица страниц (балл, title / description / content) |
| P5 | PDF-отчёт качества сайта + `POST /api/audit/site-quality-report` |
| P6 | Кнопка «Скачать PDF» в UI |

## Архитектура

- Переиспользование: `computePageQuality`, `fetchPagesMeta`, `discoverUrls`, `page-audit.resolveKeyQuery`
- Новый модуль: `server/audit/site-quality-audit.ts`
- PDF: `server/pdf/site-quality-report.ts`
- UI: `src/ui/site-quality-audit.ts`, режим `site-quality-audit` в `app.ts`

## Coverage matrix

| Требование | TASK |
|------------|------|
| P1–P3, оркестратор, API, тесты | TASK_01 |
| P5, PDF + API route | TASK_02 |
| P4, P6, клиент + UI | TASK_03 |
| UI-тесты | TASK_04 |
| Cleanup, docs | TASK_05 |

## Non-goals

- Изменение формул `computePageQuality`
- Per-page разные списки фраз (один список на сайт)
- Серверное хранение проектов (волна 9)
