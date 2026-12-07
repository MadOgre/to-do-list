# Breakdown: todos-table-module

Five tickets. "Rules N" and scenario names refer to `SPEC.md`, `## Behavior`.

## Why the cut has this order

Three callers must switch to the module in one ticket: the Repository, Reset Local Database and the e2e config.

- If only the Repository switches, the e2e config still sets `DATABASE=local` and `TODOS_TABLE=tdl-e2e-todos`. The Repository then ignores `TODOS_TABLE` and reads `tdl-dev-todos`, but the reset fills `tdl-e2e-todos`. The e2e run fails and touches the developer's Todos (invariant 7 in `SPEC.md`, `## Invariants`).
- If only the reset switches, the reset reads `DATABASE=local` from the e2e config and resets `tdl-dev-todos`. That deletes the developer's Todos.
- If only the e2e config switches to `DATABASE=e2e`, the old client settings give the SDK's defaults for `e2e`, and the old Repository reaches AWS.

So ticket 01 adds the module with no caller (expand). Ticket 02 moves the dev server, which must accept `e2e` before the e2e config sets it. Ticket 03 moves the three callers together.

## Tickets

### 01 - The module gives the table, the client and the sign-in need for each database

- **Blocked by:** None
- **What it delivers:** the database part (`readDatabase`, `databaseClient`) and the todos table name (`todosTable`), with unit tests. No caller uses them yet. The old files stay.
- **Proves:** Local, E2e, Staging, Prod, Deployed, Nothing set, Old name, Wrong case, Empty DATABASE, Leftover TODOS_TABLE, AWS, Leftover TODOS_TABLE, local (rules 1 to 7, 11 scenarios).

### 02 - The dev server and pnpm invoke check DATABASE with the module

- **Blocked by:** 01
- **What it delivers:** the dev server reads `DATABASE` through the module, accepts `e2e`, refuses the deployed database with the rule 6 message, and checks the sign-in with the module's client. The `pnpm invoke` check keeps its message. `api/dev/dev-database.ts` and its test go.
- **Proves:** Dev server, old `.env` with no DATABASE; Dev server, prod; Dev server, staging, not signed in; Dev server, local, not signed in; Invoke, e2e; Invoke, local (6 scenarios). All but Invoke, e2e and the deployed-database refusal are in "Verified another way".

### 03 - The e2e run uses DATABASE=e2e, and the Repository and the reset take their table from the module

- **Blocked by:** 01, 02
- **What it delivers:** the Repository asks the module for its table and client. Reset Local Database takes its table from `DATABASE` and its client from the module. The e2e config sets `DATABASE: "e2e"` and no `TODOS_TABLE`. The CI workflow's e2e comment, ADR 0003's update note and the e2e code map follow. `todos-table-name.ts` and its test go.
- **Proves:** rule 11's Local, E2e, Staging in `.env`, No DATABASE, Both missing; Dev server, e2e; E2e run (7 scenarios).

### 04 - The template for a new Resource uses the module's pattern

- **Blocked by:** 01
- **What it delivers:** sections 2 and 7 of the guide to adding a resource. The articles Repository asks the database part for the client, and builds its table name as the todos table name does. Section 7 has no `ARTICLES_TABLE` for local work.
- **Proves:** Template, local; Template, deployed (2 scenarios, both in "Verified another way").

### 05 - Nobody sets TODOS_TABLE locally, and Seed Staging takes its table from the module

- **Blocked by:** 03, 04
- **What it delivers:** Seed Staging takes its client and its table name from the module, and its messages name that table. `dynamodb-client-config.ts` and its test go. `.env.example` loses `TODOS_TABLE` and gains the `e2e` line. ADR 0008's update note, the local development guide and the architecture review's progress record follow. The end-of-feature manual check runs here.
- **Proves:** Seed Staging, local in `.env`; Offline, staging in `.env` (2 scenarios).

## Coverage

11 + 6 + 7 + 2 + 2 = 28 scenarios, the same count as `SPEC.md`.

## Same-file chains

- `docs/structure.md` and `api/CLAUDE.md`: 01 → 02 → 03 → 05. Each ticket adds or removes files that both docs list.
- `docs/local-development.md`: 02 (the dev server's message with `e2e`) → 05.
- 04 touches only `docs/adding-and-removing-resources.md`. Its edge to 05 isn't a file edge: 05 records the shipped feature in the progress record and runs the end-of-feature manual check, so 05 comes last.

## Prefactoring

None proposed. Ticket 01 is itself the expand step: the module arrives beside the old files.

## A pattern question

The spec has no `## Prior Art`. For tickets 01 to 03 and 05, the existing files serve as the pattern: the old client settings, the old table name, `dev-database.ts`, and their tests in `api/tests/database/`. Ticket 04's template must copy the todos table name file, which ticket 01 builds. The skill says that a `Pattern:` never names another ticket's work. The spec settled the shape, though: "builds its table name the same way as the todos table name". See Q4.

---

❓ **Q1** - **Granularity**: Is the size of the tickets right, or too coarse, or too fine?

➡️ Right. Ticket 01 has 11 scenarios, over the hint of 8. All 11 test one pure module with table-driven unit tests, so ticket 01 still fits one context window.

**Answer:**
Yes

---

❓ **Q2** - **Blocking edges**: Is each edge right? Does each ticket wait only for tickets that really block it?

➡️ Yes. The edge 02 → 03 is real: the dev server must accept `e2e` before the e2e config sets it. The edge 04 → 05 exists only so that 05 records the finished feature and runs the final manual check.

**Answer:**
Yes

---

❓ **Q3** - **Merge or split**: Should any tickets be merged or split? Ticket 05 mixes Seed Staging with the `.env.example` cleanup and the docs. Ticket 03 is the largest code change.

➡️ Keep all five. Seed Staging can't move earlier, because `dynamodb-client-config.ts` can go only after the Repository and the reset leave it. Ticket 03 can't split: its three callers must switch together.

**Answer:**
Yes

---

❓ **Q4** - **Ticket 04's pattern**: Should ticket 04's `Pattern:` name the todos table name file and the database part that ticket 01 builds?

A. Yes. The spec already decides the shape, and the files exist when ticket 04 starts, because 04 is blocked by 01.
B. No. Write "first of its kind", and let the code review compare the template with the todos table name file, as "Verified another way" says.

➡️ A.

**Answer:**
A

---
