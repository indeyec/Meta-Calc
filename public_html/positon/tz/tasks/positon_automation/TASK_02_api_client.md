# TASK_02: HTTP-клиент Positon API

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md)

## Checklist

- [x] `src/api/positon-client.ts` — POST на `api-json-v2/`
- [x] `src/api/types.ts` — типы для всех 13 методов
- [x] Парсинг `{ data, error }`; `PositonApiError` при error ≠ 0; `isRetryablePositonError` для 1001
- [x] Unit-тест с mock fetch (PingAPI, GetBalance, error paths)

## Outcome

- **Done:** `PositonClient` с typed-методами для 13 API-вызовов, form-urlencoded POST, `createPositonClientFromEnv`, тесты vitest (5 passed).
- **Paths:** `src/api/positon-client.ts`, `src/api/types.ts`, `src/api/errors.ts`, `src/api/positon-client.test.ts`, `package.json`, `tsconfig.json`, `vitest.config.ts`
- **Tests:** `npm test` — 5 passed; `npm run typecheck` — OK
