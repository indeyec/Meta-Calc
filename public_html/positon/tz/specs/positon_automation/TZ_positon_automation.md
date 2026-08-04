# TZ: автоматизация Positon.ru

**Тема:** `positon_automation`  
**Этап:** draft  
**Обновлено:** 2026-08-03  
**Статус:** [TZ_positon_automation_STATUS.md](../../status/positon_automation/TZ_positon_automation_STATUS.md)

## Назначение

Node.js/TypeScript-сервис для работы с [Positon.ru](https://positon.ru/): извлечение отчётных данных, мониторинг позиций, алерты на email, запуск проверок и управление проектами через JSON API v2.

## Outcome (целевой результат эпика)

- Два нормализованных отчёта (ТОП20 через API; посадочные через HTML №4)
- CLI-команды и планировщик опроса
- Email-уведомления при изменении позиций / посадочных / входе-выходе из ТОП20
- Документированный контракт API и HTML-экспорта
- Тесты на парсер HTML (fixture) и ключевую бизнес-логику

---

## Стек

| Слой | Технология |
|------|------------|
| Runtime | Node.js 20+ |
| Язык | TypeScript |
| HTTP-клиент | `fetch` (native) |
| HTML-парсер | `cheerio` |
| Хранилище снимков | SQLite (рекомендация, см. Open decisions) |
| Email | SMTP через env |
| CLI | `commander` или аналог |
| Тесты | `vitest` или `node:test` |

---

## Учётные данные (локально)

| Переменная | Назначение |
|------------|------------|
| `POSITON_LOGIN` | Логин аккаунта Positon |
| `POSITON_API_KEY` | API-ключ из настроек аккаунта |

- Значения — **только** в [`.env`](../../../.env) (файл в [`.gitignore`](../../../.gitignore)).
- Шаблон без секретов — [`.env.example`](../../../.env.example).
- **Запрещено** хранить ключи в `tz/`, `docs/`, коде и git.

---

## Отчёт 1: ТОП20 (JSON API)

### Требования

| ID | Требование |
|----|------------|
| R1.1 | Забирать **наименование проекта** (`Name`) |
| R1.2 | Забирать **дату отчёта** (`DateLastCheck` или `DateCheck`) |
| R1.3 | Забирать **позиции ТОП20** (1–20) по **всем** настроенным регионам **Яндекс** и **Google** |
| R1.4 | Фильтр фраз: включать, если позиция 1–20 **хотя бы в одной** ПС Яндекс/Google |
| R1.5 | Семантика: `0` — not_found; `-1` — no_data; `>20` — out_of_top20 (исключить) |
| R1.6 | Вычислять `delta` и `status` из `PositionsLast` / `PositionsPrev` ([UI id=46](https://positon.ru/support.php?id=46)) |
| R1.7 | Primary method: `GetProjectParams`; inventory: `GetProjectsList` |

### Модель данных

```json
{
  "projectName": "string",
  "reportDate": "DD.MM.YYYY",
  "source": "api",
  "phrases": [
    {
      "phrase": "string",
      "positions": [
        {
          "searcher": "Yandex.ru - Москва",
          "position": 5,
          "delta": 7,
          "status": "improved"
        }
      ]
    }
  ]
}
```

`status`: `unchanged` | `first_check` | `improved` | `declined` | `entered` | `dropped` | `not_found` | `not_checked`

---

## Отчёт 2: посадочные страницы (HTML №4)

### Требования

| ID | Требование |
|----|------------|
| R2.1 | Импорт `.html` из Positon UI: **тип таблицы №4** + формат **HTML** |
| R2.2 | Парсить: projectName, groupName, reportDate, список ПС, фразы |
| R2.3 | На каждую ПС: `phrase`, `position`, `landingUrl`, опционально `wordstat` |
| R2.4 | Включать записи с `position` 1–150 и `landingUrl` ≠ `-` |
| R2.5 | Группировать отчёт: **landingUrl → список фраз** |
| R2.6 | Записи с `landingUrl === "-"` — в `unmapped` (лог), не в группировку |
| R2.7 | Смена посадочной — diff URL между снимками (иконок UI в HTML нет) |
| R2.8 | Fallback: CSV того же типа таблицы (TASK_06, вторичный парсер) |

### Модель данных

```json
{
  "projectName": "string",
  "groupName": "string",
  "reportDate": "DD.MM.YYYY",
  "source": "html",
  "landingPages": [
    {
      "url": "https://example.com/page",
      "phrases": [
        { "phrase": "string", "searcher": "string", "position": 5, "wordstat": 7583 }
      ]
    }
  ],
  "unmapped": []
}
```

Структура HTML — [positon-html-landing-export.md](../../../docs/architecture/positon-html-landing-export.md). Fixture: [fixtures/positon-landing-report-sample.html](../../../fixtures/positon-landing-report-sample.html).

---

## Автоматизация и алерты

| ID | Требование |
|----|------------|
| R3.1 | Периодический опрос проектов (configurable cron) |
| R3.2 | Snapshot store + diff между проверками |
| R3.3 | Алерты: delta позиции, вход/выход ТОП20, смена landing URL |
| R3.4 | Email через SMTP (env) |
| R3.5 | Dedup: не повторять ту же дельту в течение N часов (config) |
| R3.6 | `StartProject` с guard `GetBalance` |
| R3.7 | `CreateProject`, `PhrasesAdd`, `SearchRegion` — provisioning |
| R3.8 | Обработка кодов ошибок API ([id=59](https://positon.ru/support.php?id=59)) |

---

## CLI (минимум)

| Команда | Назначение |
|---------|------------|
| `extract-top20` | Отчёт 1 по projectId / всем проектам |
| `import-landing-html <file>` | Парс HTML → нормализованный JSON |
| `landing-report <file>` | Отчёт 2 (группировка по URL) |
| `sync` | Inventory проектов |
| `alert-run` | Один прогон diff + email |
| `start-check` | StartProject + balance guard |

---

## Non-goals

- UI-дашборд
- Фразы вне ТОП20 в отчёте 1
- ПС кроме Яндекс/Google в обоих отчётах
- Yandex Metrica (визиты)
- Авто-экспорт из Positon UI (только импорт готового HTML)
- XLS как primary для посадочных
- CRUD групп, гостевой доступ, WordPress-плагин

---

## Open decisions

| # | Вопрос | Рекомендация |
|---|--------|--------------|
| OD-1 | SMTP-провайдер | Generic SMTP через env |
| OD-2 | Хранилище | SQLite, файл `data/snapshots.db` |
| OD-3 | Интервал polling | Cron env, default 30 min |
| OD-4 | Dedup алертов | Default 24 h, env `ALERT_DEDUP_HOURS` |
| OD-5 | Deployment | Docker Compose (минимум) |
| OD-6 | Фразы без посадочной | `unmapped` в лог + счётчик в CLI output |

---

## Coverage matrix

| Пункт спеки | TASK |
|-------------|------|
| R-API контракт | [TASK_01_api_contract.md](../../tasks/positon_automation/TASK_01_api_contract.md) |
| R-HTTP клиент | [TASK_02_api_client.md](../../tasks/positon_automation/TASK_02_api_client.md) |
| R-Config | [TASK_03_config.md](../../tasks/positon_automation/TASK_03_config.md) |
| R-Inventory | [TASK_04_project_inventory.md](../../tasks/positon_automation/TASK_04_project_inventory.md) |
| R1.* Отчёт ТОП20 | [TASK_05_top20_extract.md](../../tasks/positon_automation/TASK_05_top20_extract.md) |
| R2.1–R2.2 HTML parser | [TASK_06_html_landing_import.md](../../tasks/positon_automation/TASK_06_html_landing_import.md) |
| R2.4–R2.5 Landing report | [TASK_07_landing_report.md](../../tasks/positon_automation/TASK_07_landing_report.md) |
| R3.2 Snapshots | [TASK_08_position_snapshots.md](../../tasks/positon_automation/TASK_08_position_snapshots.md) |
| R-History | [TASK_09_phrase_history.md](../../tasks/positon_automation/TASK_09_phrase_history.md) |
| R3.3 Alerts | [TASK_10_alert_rules.md](../../tasks/positon_automation/TASK_10_alert_rules.md) |
| R3.4 Email | [TASK_11_email_notifier.md](../../tasks/positon_automation/TASK_11_email_notifier.md) |
| R3.1 Scheduler | [TASK_12_scheduler.md](../../tasks/positon_automation/TASK_12_scheduler.md) |
| R3.6 StartProject | [TASK_13_check_runner.md](../../tasks/positon_automation/TASK_13_check_runner.md) |
| R3.7 Provisioning | [TASK_14_project_provisioning.md](../../tasks/positon_automation/TASK_14_project_provisioning.md) |
| CLI | [TASK_15_cli.md](../../tasks/positon_automation/TASK_15_cli.md) |
| Tests | [TASK_16_tests.md](../../tasks/positon_automation/TASK_16_tests.md) |
| Cleanup | [TASK_17_cleanup.md](../../tasks/positon_automation/TASK_17_cleanup.md) |

---

## Архитектура

- [positon-api-integration.md](../../../docs/architecture/positon-api-integration.md)
- [positon-html-landing-export.md](../../../docs/architecture/positon-html-landing-export.md)

## Структура репозитория (целевая)

```
src/
  api/
  extract/
  import/
  config/
  sync/
  alerts/
  notify/
  scheduler/
  cli/
fixtures/
  positon-landing-report-sample.html
```

## Риски

- API без webhook → задержка алертов = polling + время проверки
- Посадочные в Positon — 30 дней после проверки
- `GetProjectParams` тяжёлый для больших проектов → фильтр `Show*` и project filter
- Расхождение дат среза API vs HTML → всегда `reportDate` + `source`

## Ссылки

- [Positon API методы](https://positon.ru/support.php?id=60)
- [Формат API](https://positon.ru/support.php?id=57)
- [Просмотр данных UI](https://positon.ru/support.php?id=46)
- [Экспорт / формат №4](https://positon.ru/news.php?page=11)
