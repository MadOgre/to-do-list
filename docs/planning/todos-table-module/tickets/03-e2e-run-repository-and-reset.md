# 03 - The e2e run uses DATABASE=e2e, and the Repository and the reset take their table from the module

**Status:** todo
**Blocked by:** 01, 02
**Model:** opus
**Skills:** `tdd` for the test-first loop at the reset's exported functions
**Pattern:** `api/dev/reset-local-db.ts` with `api/tests/database/reset-local-db.test.ts`: copy `resetTodosTable`, which takes its clients, its table name and the `SEED_OWNER_ID` value as parameters, and the tests that run it without DynamoDB. Copy the order of the script's top-level code: the `SEED_OWNER_ID` check before DynamoDB Local starts. Don't copy the `TODOS_TABLE` read or its message. `api/src/resources/todos/todos-repository.ts`: keep the Table, the Entity and every exported function. Change only where the table name and the client come from. `e2e/playwright.config.ts`: keep the `webServer` command and every other variable. Change only `DATABASE` and `TODOS_TABLE`, and the comment above them.

## What to build

The e2e run, the Repository and Reset Local Database switch to the module together. They must switch in one ticket:

- If only the Repository switches, the Repository reads `tdl-dev-todos` while the reset fills `tdl-e2e-todos`. The e2e run fails and touches the developer's Todos.
- If only the reset switches, the reset reads `DATABASE=local` from the e2e config and resets the developer's `tdl-dev-todos`.
- If only the e2e config switches to `DATABASE=e2e`, the old client settings give the SDK's defaults, and the old Repository reaches AWS.

After this ticket:

- The Repository asks the module for its table name and its client, with `process.env`, at import time as today. The Route Handlers and their tests don't change.
- Reset Local Database reads `DATABASE` through the module's first function. `local`, `staging` and `prod` reset `tdl-dev-todos`. `e2e` resets `tdl-e2e-todos`. The reset always uses DynamoDB Local, with the module's client for `local`. A missing or unknown `DATABASE` stops the reset with the rule 6 message, also when `TODOS_TABLE` is set. The `SEED_OWNER_ID` check runs first, then the `DATABASE` check, and both run before DynamoDB Local starts.
- The e2e config sets `DATABASE: "e2e"` and no `TODOS_TABLE`. A variable that the process already has wins over the root `.env`, so the e2e run uses `tdl-e2e-todos` whatever `.env` says.
- The comment in the CI workflow's e2e job says that the e2e run sets `DATABASE=e2e` and no table. Only the comment changes, not the job's steps.
- ADR 0003 gets an update note that points to ADR 0018: the e2e run now sets `DATABASE=e2e`, not `TODOS_TABLE=tdl-e2e-todos`.
- The old todos table name file goes, with its test.

## Seam under test

Seam 2 of the spec's Testing Decisions for rule 11: the reset's exported functions, with the dependencies that they take as parameters. Seam 3, `pnpm test:e2e`, for the "E2e run" scenario.

## Do not

- Don't make the Repository take its table as a parameter, and don't build its table at the first request. Candidate 4 of the architecture review makes that change.
- Don't add Repository tests against DynamoDB Local. The Route Handler tests keep `vi.mock` of the whole Repository.
- Don't stop the reset for `staging` and `prod`. The developer must then change `.env` to reset the local table.
- Don't add a command-line argument to the reset. The table would then have two ways to be chosen.
- Don't make the reset or Seed Staging import the Repository.
- Invariant 6: Reset Local Database starts DynamoDB Local when nothing answers on port 8000, and stops it at the end, also after a failure.
- Invariant 7: the e2e run uses its own table, `tdl-e2e-todos`, and never touches `tdl-dev-todos` or AWS.
- Invariant 9: the Repository's exported functions keep their names, parameters and results.
- Invariant 10: CI's e2e job keeps working with `cp .env.example .env` and no other setup.
- Reset Local Database never reaches AWS.

## Testing acceptance criteria

### Rule 11: Reset Local Database always resets a local table

- [ ] **Local**: given `pnpm db:reset` with `DATABASE=local`; then prints `Reset tdl-dev-todos: 6 Todos written.`.
- [ ] **E2e**: given `pnpm db:reset` with `DATABASE=e2e`; then prints `Reset tdl-e2e-todos: 6 Todos written.`.
- [ ] **Staging in `.env`**: given `pnpm db:reset` with `DATABASE=staging`, no AWS sign-in; then prints `Reset tdl-dev-todos: 6 Todos written.`, and nothing reaches AWS.
- [ ] **No DATABASE**: given `pnpm db:reset` with `DATABASE` not set, DynamoDB Local not running; then stops with `DATABASE must be local, e2e, staging or prod (see .env.example)`, and DynamoDB Local doesn't start.
- [ ] **Both missing**: given `pnpm db:reset` with `DATABASE` and `SEED_OWNER_ID` not set; then stops with the `SEED_OWNER_ID` message first, as today, and DynamoDB Local doesn't start.

The `SEED_OWNER_ID` message is `SEED_OWNER_ID must be set in the root .env (see .env.example)`.

### Rules 8 to 10: the dev server and pnpm invoke accept only their own databases

- [ ] **Dev server, e2e**: given `pnpm dev` with `DATABASE=e2e`; then the server starts, the todos routes use `tdl-e2e-todos` in DynamoDB Local, no sign-in check runs.

"Dev server, e2e" is in "Verified another way": tick it when the code review checks it. Ticket 05's manual check sees it in the running app.

### Rules 12 to 14: Seed Staging, the e2e run, pnpm dev:offline and the template each have one fixed place

- [ ] **E2e run**: given `pnpm test:e2e`; then the reset and the dev server use `tdl-e2e-todos`. `tdl-dev-todos` doesn't change.

## Acceptance criteria

- [ ] A missing `DATABASE` stops the reset also when `TODOS_TABLE` is set, in a unit test.
- [ ] `pnpm test:e2e` passes. Ask the developer to stop their `pnpm dev` first, and run it as the project's `CLAUDE.md` says: `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`.
- [ ] The commit checks in the project's verification doc pass: ESLint on the committed files, and the type check of the `api` and `e2e` packages.
- [ ] The structure file, the API's code map and the e2e code map say the new truth.

## Notes

(Empty. `/forge:implement` adds notes here.)
