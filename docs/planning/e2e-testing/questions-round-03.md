# Round 3 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Who starts the servers**: Should `pnpm test:e2e` start its own `pnpm dev`, with `TODOS_TABLE=tdl-e2e-todos`, and fail at once if your `pnpm dev` already runs?

Facts:

- The ports are fixed (invariant 3). `frontend/vite.config.ts` sets `strictPort: true` on port 9000. The API's port is `PORT=3000` in `.env`.
- Your own `pnpm dev` reads `tdl-dev-todos`. Tests against your running servers would write to your local Todos, against round 2, Q1.
- Playwright's `webServer` setting starts a command before the tests, waits until a URL answers, and stops the command after the tests. With `reuseExistingServer: false`, Playwright stops with an error when the port is taken already.
- `pnpm dev` also starts DynamoDB Local on port 8000 (`api/package.json`, `dev:db`).

The options:

- A. The e2e run starts `pnpm dev` itself, with `TODOS_TABLE=tdl-e2e-todos`, through `webServer`. If your `pnpm dev` runs, the e2e run fails at once and says to stop it.
- B. The e2e run uses your running `pnpm dev`. The tests would then write to `tdl-dev-todos`.
- C. The e2e run tests a production build (`vite build`, then `vite preview`) in place of the dev server. This checks the built bundle, but `vite preview` uses another port, 4173 by default, and adds a build to each run.

➡️ A. The e2e run starts its own `pnpm dev`, and fails at once if yours runs.

**Answer:**
A

---

❓ **Q2** - **The state at the start of each test**: Should each test start from an empty `tdl-e2e-todos` table, and create the Todos that it needs through the API?

Facts:

- Every test uses the same Owner, the Demo Owner. Tests that run side by side would see each other's Todos. So the tests run one at a time, with one Playwright worker.
- The API has the Routes to set up a test: `POST /api/todos` creates a Todo, and `DELETE /api/todos/{todo_id}` deletes one (`api/routes.json`).
- `pnpm db:reset` creates the table and writes the six Demo Todos (`api/dev/reset-local-db.ts`). The e2e run needs the reset once, at the start, so that the table exists.

The options:

- A. Before each test, delete every Todo through the API. Then each test creates its own Todos through the API, and names them in the test. A reader sees each test's data in the test itself.
- B. Before each test, run the reset, so that each test starts from the six Demo Todos. The tests then depend on the Seed's titles, and the reset starts a new process for each test.
- C. Reset once, and let the tests share the Demo Todos in a fixed order. A failed test then breaks the tests after it.

➡️ A. An empty table before each test, and each test creates its own Todos through the API.

**Answer:**
A

---

❓ **Q3** - **The e2e run at PR time**: Should `CLAUDE.md` say to run `pnpm test:e2e` before a PR is opened, when the branch changes code in `frontend/`, `api/` or `common/`?

In round 2, Q4, you wrote: "I think they will be running when the PR is created". Facts:

- The repo has no CI, so nothing runs the tests on GitHub. A CI pipeline is out of scope (round 1, Q3).
- `CLAUDE.md` ("Working rules") holds the rules that Claude follows. The rules today name the checks before a commit, and say nothing about a PR.
- `/forge:pr` pushes the branch and opens the PR, after your yes.

The options:

- A. Add one rule to `CLAUDE.md`: before a PR opens, run `pnpm test:e2e` when the branch changes code in `frontend/`, `api/` or `common/`. A failure stops the PR until you settle it.
- B. The same rule for every PR.
- C. No rule. You run `pnpm test:e2e` by hand before a PR.

➡️ A. One rule in `CLAUDE.md`, for a branch that changes code.

**Answer:**
C I didn't mean we run it at the opening of the PR. I meant that eventually it'll be part of GitHub Actions to run it


---
