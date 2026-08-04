# TASK_06: парсер HTML №4 (посадочные)

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md) · R2.1–R2.3  
Shard: [positon-html-landing-export.md](../../../docs/architecture/positon-html-landing-export.md)

## Checklist

- [x] `src/import/html-landing-parser.ts` (cheerio)
- [x] Парс `#sheet0`: projectName, groupName, reportDate, searchers[]
- [x] Динамический разбор N ПС (2 + 2N колонок)
- [x] Строки данных → `{ phrase, searcher, position, landingUrl, wordstat? }`
- [x] Тест на [fixtures/positon-landing-report-sample.html](../../../fixtures/positon-landing-report-sample.html)
- [ ] (Опционально) `csv-landing-parser.ts` fallback

## Outcome

- **Done:** cheerio-парсер HTML №4 с динамическим числом ПС; тест на fixture B-uspeh.ru.
- **Paths:** `src/import/html-landing-parser.ts`, `html-landing-parser.test.ts`
- **Tests:** fixture parse — OK; CSV fallback не реализован (non-goal)
