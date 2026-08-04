# TASK_11: email-уведомления

Спека: [TZ_positon_automation.md](../../specs/positon_automation/TZ_positon_automation.md) · R3.4

## Checklist

- [x] `src/notify/email.ts` — SMTP через env
- [x] Шаблон письма: проект, фраза, ПС, было → стало
- [x] Отдельные секции для top20 и landing alerts
- [x] Ошибки SMTP — лог, не падать весь scheduler

## Outcome

- **Done:** nodemailer transport, `renderAlertEmailBody`, `sendAlertEmail` с graceful skip/error.
- **Paths:** `src/notify/email.ts`
- **Tests:** manual/SMTP integration; unit — через dry-run CLI
