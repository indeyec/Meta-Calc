# Positon.ru — HTML-экспорт посадочных (тип таблицы №4)

> As-built для парсера отчёта 2. Fixture: [`fixtures/positon-landing-report-sample.html`](../../fixtures/positon-landing-report-sample.html).

## Источник в Positon

| Параметр | Значение |
|----------|----------|
| Тип таблицы | **№4** — «Вывод посадочных страниц» ([новость 24.03.2014](https://positon.ru/news.php?page=11)) |
| Формат файла | HTML (также доступны CSV, XLS — [about.php](https://positon.ru/about.php)) |
| Срок данных | Посадочные хранятся **30 дней** после проверки |

## Файл

| Свойство | Значение (образец) |
|----------|-------------------|
| Кодировка | UTF-8 |
| `<title>` | «История проверок» |
| Таблица | `#sheet0.sheet0` (одна на файл) |

## Заголовок таблицы

| Строка | Содержимое |
|--------|------------|
| row0 | **projectName** (`colspan` на всю ширину), напр. `B-uspeh.ru` |
| row1 | **groupName**, напр. `Основная` |
| row2 | «Фраза», «Запросы», **reportDate** |
| row3 | «Wordstat», названия **ПС** (по 2 col: позиция + страница) |
| row4 | Подзаголовки «Позиция», «Страница» для каждой ПС |

## Колонки (2 ПС — 6 col)

| col | Поле | Пример |
|-----|------|--------|
| 0 | `phrase` | `1с бизнес успех` |
| 1 | `wordstat` | `931` |
| 2 | Yandex `position` | `1`, `0`, `99` |
| 3 | Yandex `landingUrl` | `https://b-uspeh.ru/` или `-` |
| 4 | Google `position` | `13` |
| 5 | Google `landingUrl` | `https://b-uspeh.ru/o-nas/` |

При **N** поисковых систем: `2 + 2N` колонок (col0=фраза, col1=wordstat, далее пары position/page).

## Правила парсинга

1. Данные — строки после row4 до `</tbody>`
2. `position`: целое; `0` = not_found — **не включать** в landing report
3. `landingUrl`: `-` = нет URL → **unmapped**, не группировать
4. Включать в отчёт 2: `1 <= position <= 150` и URL ≠ `-`
5. Позиции — **числа без** ↑/↓ и без `<img>` (иконки [id=46](https://positon.ru/support.php?id=46) в HTML не экспортируются)
6. Одна фраза может иметь **разные** URL у Yandex и Google

## Пример строки

```html
<td class="column0 style6 s">1с бизнес успех</td>
<td class="column1 style6 n">0</td>
<td class="column2 style7 n">1</td>
<td class="column3 style8 s">https://b-uspeh.ru/</td>
<td class="column4 style9 n">1</td>
<td class="column5 style6 s">https://b-uspeh.ru/</td>
```

## Fallback CSV

Тот же тип таблицы №4 в CSV — вторичный парсер (TASK_06). Структура колонок должна соответствовать HTML; маппинг уточняется при появлении образца CSV.

## Смена посадочной

Определяется **diff `landingUrl`** между снимками `(project, phrase, searcher)`, не флагами из HTML.
