# AGENTS.md

Agent navigation map. Rules — [`.cursor/rules/`](.cursor/rules/) (`alwaysApply` + `globs`). Full cycle — [`agent-context.mdc`](.cursor/rules/agent-context.mdc) → [`agent-workflow.mdc`](.cursor/rules/agent-workflow.mdc).

Handoff: [`docs/handoff.md`](docs/handoff.md)

## Start

1. [`PROJECT_STATUS.md`](PROJECT_STATUS.md)
2. This file
3. Bridge `TZ:` → [`tz-workflow.mdc`](.cursor/rules/tz-workflow.mdc)

## If the task is about…

| Scenario | Read |
|----------|------|
| New feature / epic | [`scope-fidelity.mdc`](.cursor/rules/scope-fidelity.mdc) (final product, not MVP/v1), [`tz-workflow.mdc`](.cursor/rules/tz-workflow.mdc), [`plan-mode-fidelity.mdc`](.cursor/rules/plan-mode-fidelity.mdc) |
| Plan Mode only | [`scope-fidelity.mdc`](.cursor/rules/scope-fidelity.mdc), [`agent-workflow.mdc`](.cursor/rules/agent-workflow.mdc) § Plan Mode — `tz/` + handoff, no code |
| Russian documentation | [`communication.mdc`](.cursor/rules/communication.mdc), [`documentation-structure.mdc`](.cursor/rules/documentation-structure.mdc) — `docs/` and `tz/` |
| Architecture | `docs/PROJECT.md` → `docs/map.md` → one `docs/architecture/` shard |
| Legacy / brownfield | [`legacy.mdc`](.cursor/rules/legacy.mdc) — fill **Hot zones** below |
| Git | [`git-workflow.mdc`](.cursor/rules/git-workflow.mdc) |

## Commands (customize)

| Action | Command |
|--------|---------|
| Unit tests | `npm test` |
| Lint / typecheck | `npm run lint` · `npm run typecheck` |
| Local dev | `npm run dev` · `npm run dev:server` |
| Production | `npm start` (фронтенд + API) |

## Repository boundaries (customize)

| Zone | Path | Notes |
|------|------|-------|
| Core | `src/core/` | Parsing, frequency, matchers |
| UI | `src/ui/` | Layout (TASK_03), колонки (TASK_04+) |
| Server | `server/` | Node API (волна 2): health, краулер, scoring, PDF-отчёт |

## Legacy (brownfield)

_(Leave empty until onboarding. Fill hot zones when activating [`legacy.mdc`](.cursor/rules/legacy.mdc).)_

| Hot zone | Paths |
|----------|-------|
| Auth | |
| Migrations | |
| Billing | |

## AlwaysApply core

`agent-core`, `agent-context`, `agent-workflow`, `ground-truth`, `safety-checks`, `communication`, `error-recovery`, `code-quality`, `code-conventions` · globs: `scope-fidelity` (when `tz/` / bridge `TZ:`)

Don't commit/push without user request. Verify with tools and tests — don't assume from memory.
