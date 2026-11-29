# Round 2 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Separate test data**: Should the e2e run use its own local table, `tdl-e2e-todos`, in DynamoDB Local, with the same Demo Owner?

In round 1, Q2, you asked for "a separate owner so that the tables don't clash". Two facts make a separate Owner hard:

- `GLOSSARY.md` defines the Owner: "Until the app has logins, every Todo has the same Owner, the Demo Owner."
- The Owner is a constant in the code: `DEMO_OWNER_ID = "demo-owner"` in `api/src/resources/todos/todos-repository.ts`. The frontend can't choose an Owner.

A separate table keeps your local Todos safe with no code change:

- The repository reads the table's name from `TODOS_TABLE` (`todos-repository.ts`, line 19).
- `pnpm db:reset` reads `TODOS_TABLE` too (`api/dev/reset-local-db.ts`).
- A variable set in the shell wins over `.env` (`docs/local-development.md`, "Settings"). So the e2e run can start the API and the reset with `TODOS_TABLE=tdl-e2e-todos`.

The options:

- A. A separate local table, `tdl-e2e-todos`, with the Demo Owner. The e2e run resets that table only. Your `tdl-dev-todos` table in DynamoDB Local stays as it is.
- B. A separate Owner in the same table. `todos-repository.ts` would read the Owner's ID from a new setting. This changes the API's code, and conflicts with the glossary's Owner.
- C. One shared table, reset before each run. This deletes your local Todos. You rejected this in round 1.

📏 **Scope:** Option B changes the API's code.
   **Now:** It keeps one table. But the API gets a setting that only the tests use, and the glossary's Owner changes before logins exist.
   **Follow-up:** The login feature will bring real Owners. The e2e tests can then use their own Owner at no extra cost.

➡️ A. A separate local table, `tdl-e2e-todos`, with the Demo Owner.

**Answer:**
as recommended

---

❓ **Q2** - **Where the e2e tests live**: Should the e2e tests be a new workspace package, `e2e/` (`@to-do-list/e2e`), next to `api/`, `common/` and `frontend/`?

Facts:

- `pnpm-workspace.yaml` lists the three packages. Each package has its own `package.json`, `eslint.config.js` and `tsconfig.json`.
- The root's `pnpm lint` runs `eslint .` at the root, then `pnpm -r lint` in each package (root `package.json`).
- The root's `pnpm test` runs `pnpm -r test`. A package script named `test` would make `pnpm test` run the e2e tests too, against invariant 1. So the new package names its script `test:e2e`, and the root's `test:e2e` runs that script.

The options:

- A. A new package, `e2e/`. The package holds Playwright, its config and the tests. The package lints and type-checks like the other packages.
- B. A folder in the frontend, `frontend/e2e/`. Playwright joins the frontend's dependencies. The tests drive the API and DynamoDB Local too, so the frontend package gets more than its own concerns.
- C. A folder at the root, with Playwright in the root's `package.json`. The root today holds only the tools that every package shares.

➡️ A. A new package, `e2e/`.

**Answer:**
A

---

❓ **Q3** - **The new dependency**: May the builder add `@playwright/test`, at `^1.65.1`, and download Playwright's Chromium?

Facts:

- `@playwright/test` is Playwright's test runner for TypeScript. 1.65.1 is the latest version on npm today (`pnpm view @playwright/test version`).
- Playwright's browsers don't come with the package. `pnpm exec playwright install chromium` downloads Chromium into your user's cache folder, outside the repo.
- On Linux and WSL, Chromium can need system libraries. `pnpm exec playwright install-deps chromium` installs them with `sudo apt`.
- Your rules say: name the package and the version, and wait for your approval. The builder will still ask you to stop `pnpm dev` before the install.

➡️ Yes. Add `@playwright/test` `^1.65.1` to the new package, and download Chromium only.

**Answer:**
as recommended

---

❓ **Q4** - **The e2e run before a commit**: Should `pnpm test:e2e` join the checks before a commit, only when the commit changes code in `frontend/`, `api/` or `common/`?

Facts:

- `CLAUDE.md` ("Keep the build green") lists the checks before every commit: install, lint, build, test and a short `pnpm dev` start.
- The `pnpm dev` check already needs your `pnpm dev` stopped. The e2e run needs the same.
- A commit that changes only docs or `infra/` can't break what the e2e tests check.

The options:

- A. Before every commit that changes code in `frontend/`, `api/` or `common/`.
- B. Before every commit.
- C. Never as a rule. You run `pnpm test:e2e` by hand.

➡️ A. Only when the commit changes code in `frontend/`, `api/` or `common/`.

**Answer:**
C I think they will be running when the PR is created, but in every commit, I feel it is excessive. Especially as the frontend grows, every commit will require a long time to run all the end-to-end tests. 

---
