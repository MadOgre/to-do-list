# Ticket breakdown: e2e-testing

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

The spec has 29 scenarios in `## Behavior`, and 3 entries in "Verified another way". Each scenario goes into exactly one ticket. The tickets follow the spec's groups of rules, so each ticket after 02 adds one or two spec files from "Builder's Discretion".

## Tickets

### 01 - Fix the API's port 3000 in code

- **Blocked by:** None
- **What it delivers:** The API's dev server always listens on port 3000, as Vite fixes 9000 and `dev:db` fixes 8000. `PORT` leaves `.env.example` with its comment, and the dev server no longer reads `PORT`. The startup check for a missing `PORT` goes away. The startup line and the `pnpm dev` output stay the same. The docs that name `PORT` change with the code: `docs/local-development.md` ("The proxy", "Settings" and the `PORT=3001 pnpm dev` example), `api/CLAUDE.md`, and the proxy's comment in `frontend/vite.config.ts`.
- **Scenarios (0):** none. The spec says that the fixed port needs no seam of its own. The `pnpm dev` start in the project's checks proves the change, and every e2e test in ticket 02 and later reaches the API on port 3000.

### 02 - Run `pnpm test:e2e`, with the tests for creating Todos

- **Blocked by:** 01 (same file: `docs/local-development.md`)
- **What it delivers:** The walking skeleton. `pnpm test:e2e` at the repo root runs the new `@to-do-list/e2e` package in headless WebKit (ruling 02). Playwright's `webServer` runs `node e2e/check-ports-free.ts && pnpm db:reset && pnpm dev` (ruling 02) with `TODOS_TABLE=tdl-e2e-todos` and `DATABASE=local`, and waits for `http://localhost:9000/api/todos`. One fixture deletes every Todo through the API before each test, and creates Active or Completed Todos for a test. The ticket also adds the install of `@playwright/test` `^1.65.1` and WebKit, `.gitignore` entries, the README's "Scripts" row, the "End-to-end tests" section, `docs/structure.md`, `e2e/CLAUDE.md`, and `pnpm test:e2e` in the `CLAUDE.md` rule for `env -u CLAUDECODE -u AI_AGENT`. The first spec file proves rules 1 to 3.
- **Scenarios (5):** New Todo goes on top, Spaces around the title, Spaces only, Title of 500 characters, Title of 501 characters.
- **Also:** the three entries in "Verified another way": rule 17 (the developer's table stays unchanged), rule 18 (a running `pnpm dev` stops the run), and the servers stop after a run.

### 03 - Tests for completing and deleting Todos

- **Blocked by:** 02 (the run and the fixture; same files: `docs/structure.md`, the `e2e/` folder)
- **What it delivers:** The tests prove rules 4 to 6: the check toggles a Todo between Active and Completed, a reload keeps the state, and each deletion asks first.
- **Scenarios (7):** Complete, then reload, Back to Active, Delete after the dialog, Cancel the delete, Clear two Completed, Clear one Completed, Nothing to clear.

### 04 - Tests for seeing the list

- **Blocked by:** 03 (same file: `docs/structure.md`)
- **What it delivers:** The tests prove rules 7 to 10: the filters, the empty messages, the count of Active Todos, and the filter card below the `sm` breakpoint. The phone-width test sets its own viewport.
- **Scenarios (8):** Each filter, Empty list, Empty Active filter, Empty Completed filter, Count of one, Count of two, Phone width, Desktop width.

### 05 - Tests for the theme

- **Blocked by:** 04 (same file: `docs/structure.md`)
- **What it delivers:** The tests prove rule 11: the app starts in the OS's color scheme, the toggle switches the scheme, and a reload keeps the choice.
- **Scenarios (2):** Starts in the OS's dark scheme, Switch, then reload.

### 06 - Tests for other tabs and failures

- **Blocked by:** 05 (same file: `docs/structure.md`)
- **What it delivers:** The tests prove rules 12 to 15. Two pages in one browser prove the `version_conflict` and `not_found` pop-ups against the real API. Playwright's `page.route` fakes only the server error and the network failure.
- **Scenarios (5):** Changed in another tab, Deleted in another tab, Server error on a change, Network failure on a create, List fails to load.

### 07 - Tests for the NotFound Page

- **Blocked by:** 06 (same file: `docs/structure.md`)
- **What it delivers:** The tests prove rule 16: any unknown URL shows "Page not found", and "Back to your todos" leads to the list.
- **Scenarios (2):** Unknown URL, Back to the list.

Total: 0 + 5 + 7 + 8 + 2 + 5 + 2 = 29 scenarios.

## Same-file chains

- **`docs/local-development.md`:** 01 → 02. Ticket 01 changes "The proxy" and "Settings". Ticket 02 adds "End-to-end tests".
- **`docs/structure.md`:** 02 → 03 → 04 → 05 → 06 → 07. Each ticket adds a spec file, and the project's `CLAUDE.md` asks for `docs/structure.md` to list each new file.

Together, the chains make the order fully linear: 01, 02, 03, 04, 05, 06, 07. Tickets 03 to 07 really depend only on ticket 02. The edges between 03 and 07 exist only for `docs/structure.md`.

## Prefactoring

None proposed. The fixture can delete every Todo with the API's existing routes: List Todos, then Delete Todo for each Todo. The app's code in `frontend/src/` must not change (invariant 5).

## Questions

❓ **Q1** - **Granularity**: Is the size of the tickets right, or too coarse, or too fine?

➡️ Right. Ticket 02 is the largest, because it builds the whole run, the fixture, the install and the docs. Its 5 create scenarios are short, so ticket 02 still fits one builder. Tickets 03 to 07 add only tests and a `docs/structure.md` line each.

**Answer:**
Yes

---

❓ **Q2** - **Blocking edges**: Is each edge right? Does each ticket wait only for tickets that really block it?

➡️ Yes, keep every edge. Edge 02 → 03 is a real dependency, because every test needs the run and the fixture. Edge 01 → 02 and the edges from 03 to 07 exist only for shared files. `/forge:implement` builds one ticket at a time, so those edges cost no time.

**Answer:**
Yes

---

❓ **Q3** - **Merge or split**: Should any tickets be merged or split? Tickets 05 and 07 have only 2 scenarios each, and could merge into one ticket. Ticket 02 could split by behavior: 02 keeps the run and "New Todo goes on top", and a new ticket adds the other 4 create scenarios.

➡️ No merge and no split. Tickets 05 and 07 prove different Pages and different rules, and each one is cheap. A split of ticket 02 would leave a ticket with only 4 short tests.

**Answer:**
Yes

---
