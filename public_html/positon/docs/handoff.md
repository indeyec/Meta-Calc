# Handoff: where to put details (anti-bloat)

> **Agents:** table duplicated in [`agent-context.mdc`](../.cursor/rules/agent-context.mdc). This file — when unsure where to move a long narrative.

Memory between chats — in **short** files. Specs, API, architecture — in `tz/` and `docs/`, not in session status.

## File limits

| File | Max lines | Contains | Must not contain |
|------|-----------|----------|------------------|
| `PROJECT_STATUS.md` | 80 | Focus, WIP, blocked, next, last session (2–4 bullets) | Full spec body, OpenAPI, architecture essays |
| `AGENTS.md` | 120 | Navigation, commands, boundaries | TASK checklists, duplicate `PROJECT_STATUS` |
| `tz/BOARD.md` | ~40 | In progress, blocked, backlog, drafts | TASK, Outcome, spec body |
| `tz/STATUS.md` | — | Catalog of **active** topics (spec + status; stage — one word) | TASK, next steps |
| `tz/ARCHIVE.md` | — | Shipped epics | Active work |
| `tz/status/<topic>/TZ_*_STATUS.md` | ~40 | Stage, updated, current TASK, next, all TASKs | Full session journal (→ Outcome in TASK) |

## `PROJECT_STATUS.md` — exactly five `##` sections

1. `Current focus` — one sentence
2. `In progress` — ≤3 items; epic → one bridge line `TZ: …`
3. `Blocked` — open blockers or `(none)`
4. `Next steps` — numbered list, ≤7; next chat starts with **#1**
5. `Last session` — 2–4 bullets; **replace** each session (don't accumulate history)

Optional in header: `Last updated` (ISO date).

## Where to put details

| Need to record… | Write here | In `PROJECT_STATUS` at most… |
|-----------------|------------|------------------------------|
| Multi-session spec | `tz/specs/`, `tz/tasks/`, row in `tz/STATUS.md` (+ `tz/BOARD.md` if in progress) | One line: `TZ: <topic> — stage — tz/status/<topic>/TZ_*_STATUS.md` |
| TZ overview | `tz/BOARD.md` | Don't duplicate WIP lists |
| Epic shipped | `tz/ARCHIVE.md`, stage in `TZ_*_STATUS` | Bridge only if tails remain |
| Task result (paths, tests) | **## Outcome** in `tz/tasks/…/TASK_*.md` | Don't duplicate |
| Topic stage, task links | `tz/status/<topic>/TZ_*_STATUS.md` | Bridge line |
| Contract / how to test | `docs/`, optional `docs/development/testing-matrix/` | Topic + link, one line |
| Architecture / boundaries | `docs/architecture/` | Topic + link |
| Dev/test commands | `README.md`, `docs/map.md` | Don't duplicate commands |
| Blocker | **Blocked** | One line + link |
| Ship history | `SHIPPED.md` in `tz/status/<topic>/` (optional) + task Outcomes | **Last session** only |

## Trim at end of session

1. **Replace** `Last session` (don't append archive).
2. Remove completed from **In progress**; follow-ups → **Next steps**.
3. Remove resolved from **Blocked**.
4. Sync **`tz/BOARD.md`** and **`TZ_*_STATUS`** (current TASK, next) with focus/WIP.
5. If file **>60 lines** — move text per table above first.
6. If **`PROJECT_STATUS` >80 lines** — trim in same session.

## Forbidden in handoff files

- Sections like: `Done recently`, `History`, `Notes`, `Log`, `Changelog`
- Pasting spec body, OpenAPI, long lists
- Duplicating same content in `PROJECT_STATUS` and `AGENTS.md`
- More than one bridge line `TZ:` (one active topic per session unless user expanded scope)
