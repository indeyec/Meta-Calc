# TASK_30 — UI: «Скачать PDF» на странице SEO-чеклиста

**Волна:** 5 · **Статус:** done

## Цель

На `/checklist` рядом с «На главную» — кнопка скачивания PDF после успешного аудита.

## Checklist

- [x] В `src/ui/checklist-page.ts` toolbar: кнопка «Скачать PDF» (`data-testid="checklist-download-pdf-btn"`)
- [x] Кнопка disabled/hidden до успешного результата; после — активна
- [x] `downloadChecklistReport` в `src/api/checklist-client.ts` → blob → `checklist-report.pdf`
- [x] Ошибка скачивания — сообщение пользователю (как у gap PDF)
- [x] Тесты `checklist-page.test.ts` (+ клиент при необходимости)
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** На `/checklist` кнопка «Скачать PDF» (hidden/disabled до успеха аудита); клиент `POST /api/audit/checklist-report` → blob `checklist-report.pdf`; ошибка скачивания в `checklist-error`.
- **Paths:** `src/ui/checklist-page.ts`, `src/ui/checklist-page.test.ts`, `src/api/checklist-client.ts`, `src/api/checklist-client.test.ts`
- **Tests:** 223 теста (`npm test`), `npm run lint`, `npm run typecheck` — ok
