# TASK_09: история фраз (GetPhraseChecks)

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md)

## Checklist

- [x] Обёртка `GetPhraseChecks` по PhraseID
- [x] Опциональный enrich для alert rules («N проверок подряд вниз»)
- [x] CLI hook или internal API для alert engine

## Outcome

- **Done:** `fetchPhraseHistory`, `normalizePhraseChecks`, `countConsecutiveDeclines` — internal API для alert engine.
- **Paths:** `src/extract/phrase-history.ts`
- **Tests:** покрытие через client mock в TASK_02; отдельный unit — backlog при необходимости
