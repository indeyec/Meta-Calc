# TZ: meta_calculator

> Ретроспективная спека. Волны 1–5 сданы (TASK_01–31). SHIPPED: [SHIPPED.md](../../status/meta_calculator/SHIPPED.md).

## Назначение

Визуальный контроль списка поисковых фраз при заполнении meta title, description и keywords.

## Волна 1 — интерактивный калькулятор (сдана)

| Решение | Значение |
|---------|----------|
| Формат | SPA, только клиент (без backend) |
| Популярность | Частота вхождения в исходном списке |
| Ввод | Textarea, одна фраза на строку |
| Левая колонка | Исходный порядок, дубликаты сохраняются |
| Средняя колонка | Уникальные фразы, count ↓, tie-break по первому появлению |
| Title / Description | Substring, case-insensitive → метки `t` / `d` |
| Keywords | Точное совпадение (trim, split по запятой) → подсветка в левой колонке |
| Стек | TypeScript, Vite, vanilla DOM, Vitest + happy-dom |

As-built: [`docs/architecture/overview.md`](../../../docs/architecture/overview.md).

## Волна 2 — аудит сайта и PDF (сдана)

- Backend (Node API), краулер (sitemap + BFS), scoring 90/10, PDF-отчёт
- UI: URL, «Проверить сайт», прогресс, таблица, «Скачать PDF»

### Coverage matrix (волна 2)

| Пункт | TASK |
|-------|------|
| Server scaffold, health, dev scripts | TASK_10 |
| Краулер (sitemap + BFS) | TASK_11 |
| Извлечение meta (title, description, keywords) со страниц | TASK_12 |
| Scoring 90/10 | TASK_13 |
| PDF-отчёт | TASK_14 |
| UI: URL, прогресс, таблица, «Скачать PDF» | TASK_15 |
| Cleanup, документация as-built волны 2 | TASK_16 |

## Волна 3 — правый блок + аудит одной страницы (сдана)

- Правый блок: URL сайта, URL страницы, фразы с частотностью (Яндекс.Вебмастер)
- Аудит одной страницы: сниппет, H1-проверки, топ-4 неиспользованных ВЧ

### Coverage matrix (волна 3)

| Пункт | TASK |
|-------|------|
| Парсинг частотности + правый блок ввода | TASK_17 |
| Извлечение H1 | TASK_18 |
| API аудита одной страницы | TASK_19 |
| UI аудита одной страницы | TASK_20 |
| Cleanup, as-built docs | TASK_21 |

## Волна 4 — LSI, интенты, gap-аудит (сдана)

- Core: LSI по ко-встречаемости стемов, классификация интентов, движок релевантности
- API gap-аудита: релевантные недостающие фразы по страницам
- UI gap-аудита: двухколоночный список, PDF-отчёт
- Scoring 90/10 сохранён параллельно

### Coverage matrix (волна 4)

| Пункт | TASK |
|-------|------|
| LSI + intent + движок релевантности | TASK_22 |
| API gap-аудита | TASK_23 |
| UI gap-аудита + PDF | TASK_24 |
| Cleanup, as-built docs | TASK_25 |

## Non-goals (волна 1)

- Внешние API (Wordstat и т.п.)
- Персистентность, авторизация
- Аудит сайта, PDF

## Coverage matrix (волна 1)

| Пункт | TASK |
|-------|------|
| Парсинг и частоты | TASK_01 |
| Матчеры t/d/keywords | TASK_02 |
| Layout, переключение режимов | TASK_03 |
| Рендер колонок | TASK_04 |
| Meta-панель, live-обновление | TASK_05 |
| Стили, адаптивность | TASK_06 |
| Tooling (Vite, lint, typecheck) | TASK_07 |
| Документация as-built | TASK_08 |
| Cleanup, checkpoint | TASK_09 |

## Волна 5 — cluster-meta UX + PDF SEO-чеклиста

- Кнопка meta по кластерам сразу открывает `/cluster-meta-report` (как SEO-чеклист)
- UI/UX страницы отчёта cluster-meta (шапка, loading, summary, suggestions, карточки)
- PDF SEO-чеклиста: кнопка на `/checklist`, титульный лист по структуре `page--start` (референс Аврора), тело — сводка + секции

### Coverage matrix (волна 5)

| Пункт | TASK |
|-------|------|
| Навигация cluster-meta + запуск аудита на странице отчёта | TASK_27 |
| UI/UX `/cluster-meta-report` | TASK_28 |
| PDF чеклиста: генератор + API + титул page--start | TASK_29 |
| UI: «Скачать PDF» на `/checklist` | TASK_30 |
| Cleanup, docs, checkpoint | TASK_31 |

### Checkpoint (волна 5)

1. Meta по кластерам → сразу страница отчёта → прогресс → отчёт (+ модалка suggestions)
2. UI отчёта cluster-meta читаем на desktop и mobile
3. SEO-чеклист → **Скачать PDF** → титул (бренд/контакты/URL/дата) + секции
4. `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` — ok
5. Явное подтверждение пользователя в чате

## Checkpoint (волна 4)

1. Правый блок: фразы с частотностью, URL сайта и страницы
2. **Gap-аудит** → двухколоночный список (сниппет | недостающие фразы) → **Скачать PDF**
3. **Проверить сайт (90/10)** — scoring-таблица работает параллельно
4. `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` — ok
5. Явное подтверждение пользователя в чате

## Checkpoint (волна 2)

1. Ручная проверка: фразы + URL → «Проверить сайт» → прогресс → таблица → «Скачать PDF»
2. `npm run dev` + `npm run dev:server` — API доступен через proxy
3. `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` — ok
4. Явное подтверждение пользователя в чате

## Checkpoint (перед волной 2)

1. Ручная проверка: ввод фраз → Рассчитать → колонки → метки `t`/`d` → подсветка keywords
2. `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` — ok
3. Явное подтверждение пользователя в чате
