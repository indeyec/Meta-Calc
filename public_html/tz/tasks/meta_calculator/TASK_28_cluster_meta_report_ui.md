# TASK_28 — UI/UX страницы cluster-meta-report

**Волна:** 5 · **Статус:** done

## Цель

Поднять читаемость и иерархию `/cluster-meta-report` до уровня SEO-чеклиста, без смены глобальной дизайн-системы.

## Checklist

- [x] Шапка: subtitle с URL сайта (из query/результата)
- [x] Loading: блок шагов прогресса (таблица → анализ → подбор URL → отчёт), `aria-live`
- [x] Summary: muted-карточки, акценты «С URL» / «Без URL» / «Проаудировано», meta-строка (сайт · дата)
- [x] Подобранные URL: карточки строк + краткий intro (не список со стрелкой)
- [x] Секция кластеров: заголовок + счётчик; карточки с padding; вложенные блоки без лишней «карточка³»
- [x] Empty / error: понятный текст + CTA «На главную»
- [x] Стили в `src/ui/styles.css` (`.cluster-meta-report*`), паритет с `.checklist-*`
- [x] Модалка suggestions в том же визуальном языке
- [x] UI-тесты / снимок селекторов при изменении разметки
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** UI `/cluster-meta-report` выровнен с чеклистом: subtitle с сайтом, 4 шага прогресса, muted summary с акцентами, карточки suggestions + intro, секция кластеров со счётчиком, empty/error с CTA, вложенные блоки без тройных card.
- **Paths:** `src/ui/cluster-meta-report-page.ts`, `src/ui/page-audit-render.ts`, `src/ui/styles.css`, `src/ui/cluster-meta-modal.ts`, `src/ui/cluster-meta-report-page.test.ts`
- **Tests:** 214 тестов (`npm test`), `npm run lint`, `npm run typecheck` — ok
