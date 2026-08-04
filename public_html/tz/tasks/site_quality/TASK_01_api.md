# TASK_01 — API site-quality audit

**Волна:** 8 · **Статус:** done

## Checklist

- [x] `server/audit/site-quality-audit.ts`
- [x] `server/routes/audit-site-quality.ts`
- [x] Регистрация в `server/app.ts`
- [x] Unit-тесты
- [x] `npm test` · `npm run lint` · `npm run typecheck`

## Outcome

- **Done:** Site-wide аудит качества: `auditSiteQuality`, API `POST /api/audit/site-quality`; экспорт `resolveKeyQuery` из page-audit.
- **Paths:** `server/audit/site-quality-audit.ts`, `server/routes/audit-site-quality.ts`, `server/app.ts`, `server/audit/page-audit.ts`
- **Tests:** `site-quality-audit.test.ts`, `app.test.ts` — ok
