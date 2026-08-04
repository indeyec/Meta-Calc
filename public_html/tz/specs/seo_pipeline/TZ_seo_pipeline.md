# TZ: seo_pipeline (волна 7)

> Сквозной workflow SEO-специалиста: семантика → meta → gap → контент-бриф.

## Назначение

Связать кластеризацию запросов, cluster-meta аудит, gap по кластерам и генерацию контент-брифа в один сценарий без ручной перекладки данных между инструментами.

## Scope

| # | Функция |
|---|---------|
| P1 | Сквозной сценарий: результат query_clustering → cluster-meta аудит (без ручной перекладки) |
| P2 | Gap-аудит **по каждому кластеру** (фразы кластера vs URL кластера) |
| P3 | **Контент-бриф** на кластер: топ-7 фраз, рекомендуемый H1, лимиты title (30–60) / description (70–160) |
| P4 | Страница `/seo-pipeline` — wizard: шаг 1 кластеризация → шаг 2 meta → шаг 3 gap → шаг 4 бриф |
| P5 | Экспорт брифа: XLSX + PDF |

## Архитектура

- Переиспользование: `server/audit/run-cluster-meta-audit.ts`, `gap-audit.ts`, `page-audit.ts`
- Новый оркестратор: `server/audit/run-seo-pipeline.ts`
- API: `POST /api/audit/seo-pipeline`
- UI: `src/ui/seo-pipeline-*.ts`, маршрут `/seo-pipeline`
- Типы: `shared/seo-pipeline/types.ts`

## Coverage matrix

| Требование | TASK |
|------------|------|
| P1, оркестратор pipeline, типы, API | TASK_01 |
| P2, gap по кластерам | TASK_02 |
| P3, генератор контент-брифа | TASK_03 |
| P4, UI wizard | TASK_04 |
| P5, экспорт XLSX/PDF брифа | TASK_05 |
| Cleanup, docs | TASK_06 |

## Non-goals

- Wordstat / внешние API частотности
- AI-генерация текстов
- Серверное хранение проектов (волна 9 — workspace)
