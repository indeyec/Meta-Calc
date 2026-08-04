# Positon.ru — JSON API v2

> As-built контракт для [`TZ_positon_automation.md`](../../tz/specs/positon_automation/TZ_positon_automation.md).  
> Официальная справка: [методы](https://positon.ru/support.php?id=60) · [формат](https://positon.ru/support.php?id=57) · [коды ошибок](https://positon.ru/support.php?id=59)

## Endpoint

```
POST http://positon.ru/api-json-v2/
```

Тело запроса — поля формы (как в PHP-примерах Positon):

| Поле | Тип | Описание |
|------|-----|----------|
| `login` | string | Логин аккаунта |
| `key` | string | API-ключ |
| `method` | string | Имя метода (см. ниже) |
| `param` | string | JSON-строка параметров метода |

## Ответ

```json
{ "data": {}, "error": 0 }
```

| Поле | Описание |
|------|----------|
| `data` | Результат; при ошибке — пустой массив/object |
| `error` | `0` — OK; иначе код ошибки |

---

## Коды ошибок

### Общие (0–5)

| Код | Описание |
|-----|----------|
| 0 | Ошибки отсутствуют |
| 1 | Ошибка авторизации |
| 2 | Метод не существует |
| 3 | `param` пуст или невалидный JSON |
| 4 | Некорректные значения параметров |
| 5 | Отсутствуют обязательные параметры |

### Бизнес (1001+)

| Код | Описание |
|-----|----------|
| 1001 | Техработы; запуск проверки невозможен |
| 1002 | Недопустимые значения; проект/группа не найдены |
| 1003 | По проекту уже идёт проверка |
| 1004 | Недостаточно баланса |
| 1005 | Домены не проверяются за бонус; не хватает реальных средств |
| 1006 | Проект не запущен — обратиться в поддержку |
| 1008 | Нет фраз или поисковых систем в проекте |
| 2013 | Проект с таким названием уже существует |
| 2014 | Некорректный режим проверки |
| 2015 | Некорректная частота проверок |
| 2016 | Дни проверки не указаны или неверны |
| 2017 | Некорректное время запуска |
| 2018 | Раздел не существует |
| 2024 | Домены отсутствуют или неверны |
| 2025 | Список поисковых систем задан неверно |
| 2035 | Фразы отсутствуют или уже есть в группе |

Полный список: [support.php?id=59](https://positon.ru/support.php?id=59).

---

## Семантика позиций (API)

| Значение | Смысл |
|----------|--------|
| `> 0` | Номер позиции (глубина проверки до 150) |
| `0` | Сайт не найден в выдаче |
| `-1` | Данных нет / позиция ещё не проверялась |

### Маппинг UI → API ([Просмотр данных](https://positon.ru/support.php?id=46))

| UI | API / нормализация |
|----|-------------------|
| `3` (без стрелки) | position=3; delta=0 или first_check |
| `5 ↑ 7` | position=5; delta=+7; improved |
| `17 ↓ 2` | position=17; delta=-2; declined |
| `21 ↑ …` | entered (появился в выдаче) |
| `0 ↓ …` | dropped (вылетел) |
| `0` | not_found |
| `—` | `-1` / not_checked |

Delta в API: разница `PositionsLast` vs `PositionsPrev` в `GetProjectParams` (`BySearchers[i]` ↔ `Searchers[i]`).

Иконки посадочных (`st_alert_np`, `st_alert_ln`) — **только UI**, в JSON API и HTML-экспорте №4 **нет**.

---

## Методы (13)

### 1. PingAPI

Проверка соединения.

**param:** `{ "Ping": 1 }` (обязательно единица)

**data:** `{ "Result": 1 }`

---

### 2. GetBalance

**param:** `[0]` (формальный массив с одним элементом 0)

**data:** `{ "Units": number }` — баланс в юнитах

---

### 3. SearchRegion

**param:**

| Поле | Обяз. | Описание |
|------|-------|----------|
| Searcher | да | Англ. имя ПС, напр. `"Yandex"` |
| Region | да | Часть или полное имя региона; пусто = весь список |

**data:** `{ "Searchers": ["Yandex.ru - Москва", ...] }`

---

### 4. GetDirectoryList

**param:** `[0]`

**data:** `[ { "DirectoryID", "Name", "SortNumber" }, ... ]`

---

### 5. GetProjectsList

**param:** `[0]`

**data:** массив проектов:

| Поле | Описание |
|------|----------|
| ProjectID | ID |
| Name | Название |
| DirectoryID | ID раздела |
| DateLastCheck | DD.MM.YYYY; `00.00.0000` если не проверялся |
| PhrasesAll | Число фраз |
| RequestsUp / Down / Visible / Top3 / Top10 | Сводка динамики |
| CheckNow | 1 — проверяется сейчас |
| CheckTimer | HH:MM при CheckNow=1 |
| FrequencyMode | 0=по требованию, 1=ежедневно, 2=еженедельно |

---

### 6. GetProjectParams

**param:**

| Поле | Обяз. | Default | Описание |
|------|-------|---------|----------|
| ProjectID | да | — | ID проекта |
| ShowProject | нет | 1 | Параметры проекта |
| ShowGroups | нет | 1 | Группы |
| ShowPhrases | нет | 1 | Фразы |
| ShowLastCheck | нет | 1 | Актуальная проверка |
| ShowPreviousCheck | нет | 1 | Предыдущая проверка |
| DateCheck | нет | — | DD.MM.YYYY; даты — `GetDateChecks` |

**data:** `ProjectData` + `Groups[]`:

- **GroupsData:** GroupID, Name, Domains[], Searchers[], Phrases[], Statistics (`Y` = Wordstat)
- **PhrasesData:** PhraseID, Name, Wordstat (-1 = нет), PositionsLast/Prev.BySearchers[]

---

### 7. GetPhraseChecks

**param:** `{ "PhraseID": int }`

**data:** PhraseID, GroupID, Name, CheckDate[], Searchers[], Positions.BySearchers[][] (даты × ПС)

---

### 8. GetProjectStatistic

**param:** `{ ProjectID, DateBegin?, DateEnd? }` — даты DD.MM.YYYY

**data:** Statistic[] по дням: Visibility, Top3, Top10, Top30 — AllSearchers + Searchers[]

---

### 9. GetDateChecks

**param:** `{ "ProjectID": int }`

**data:** `{ ProjectID, DateCreate, DateLastCheck, DateChecks[] }`

---

### 10. CreateProject

**param:** ProjectName, ProjectCheckMode, ProjectCheckDay, ProjectCheckHour, GroupName, Domains[], Searchers[], Phrases[]; опц. DirectoryID

**data:** `{ ProjectID, Result: "success"|"error", Description }`

---

### 11. PhrasesAdd

**param:** `{ ProjectID, Phrases[], GroupID? }` — без GroupID → первая группа

**data:** `{ Result, Description }`

---

### 12. StartProject

**param:** `{ "ProjectIDs": [int, ...] }`

**data:** `[ { ProjectID, Result, Description, ErrorCode }, ... ]`

---

### 13. DeleteProject

**param:** `{ "ProjectID": int }`

**data:** `{ Result, Description }`

---

## Ограничения (не в JSON API)

| Возможность | Альтернатива в проекте |
|-------------|------------------------|
| URL посадочных | HTML экспорт №4 — [positon-html-landing-export.md](./positon-html-landing-export.md) |
| Webhook / push | Polling (`CheckNow`, cron) |
| Yandex Metrica | Нет |
| Экспорт XLS/CSV/HTML через API | UI экспорт; HTML — импорт |
| CRUD групп, сортировка | Нет |
| Редактирование проекта (кроме PhrasesAdd) | Нет |

---

## Связанные документы

- [positon-html-landing-export.md](./positon-html-landing-export.md) — отчёт 2
- [TZ_positon_automation.md](../../tz/specs/positon_automation/TZ_positon_automation.md)
