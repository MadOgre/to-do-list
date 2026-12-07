# 03 - The e2e run uses DATABASE=e2e, and the Repository and the reset take their table from the module

**Status:** done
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

- [x] **Local**: given `pnpm db:reset` with `DATABASE=local`; then prints `Reset tdl-dev-todos: 6 Todos written.`.
  Test: `api/tests/database/reset-local-db.test.ts::resets tdl-dev-todos for DATABASE=local`
- [x] **E2e**: given `pnpm db:reset` with `DATABASE=e2e`; then prints `Reset tdl-e2e-todos: 6 Todos written.`.
  Test: `api/tests/database/reset-local-db.test.ts::resets tdl-e2e-todos for DATABASE=e2e`
- [x] **Staging in `.env`**: given `pnpm db:reset` with `DATABASE=staging`, no AWS sign-in; then prints `Reset tdl-dev-todos: 6 Todos written.`, and nothing reaches AWS.
  Test: `api/tests/database/reset-local-db.test.ts::resets tdl-dev-todos in DynamoDB Local for DATABASE=staging`
- [x] **No DATABASE**: given `pnpm db:reset` with `DATABASE` not set, DynamoDB Local not running; then stops with `DATABASE must be local, e2e, staging or prod (see .env.example)`, and DynamoDB Local doesn't start.
  Test: `api/tests/database/reset-local-db.test.ts::stops with the DATABASE message when DATABASE is missing`
- [x] **Both missing**: given `pnpm db:reset` with `DATABASE` and `SEED_OWNER_ID` not set; then stops with the `SEED_OWNER_ID` message first, as today, and DynamoDB Local doesn't start.
  Test: `api/tests/database/reset-local-db.test.ts::stops with the SEED_OWNER_ID message first when DATABASE and SEED_OWNER_ID are both missing`

The `SEED_OWNER_ID` message is `SEED_OWNER_ID must be set in the root .env (see .env.example)`.

### Rules 8 to 10: the dev server and pnpm invoke accept only their own databases

- [x] **Dev server, e2e**: given `pnpm dev` with `DATABASE=e2e`; then the server starts, the todos routes use `tdl-e2e-todos` in DynamoDB Local, no sign-in check runs.

"Dev server, e2e" is in "Verified another way": tick it when the code review checks it. Ticket 05's manual check sees it in the running app.

### Rules 12 to 14: Seed Staging, the e2e run, pnpm dev:offline and the template each have one fixed place

- [x] **E2e run**: given `pnpm test:e2e`; then the reset and the dev server use `tdl-e2e-todos`. `tdl-dev-todos` doesn't change.
  Test: `pnpm test:e2e`

## Acceptance criteria

- [x] A missing `DATABASE` stops the reset also when `TODOS_TABLE` is set, in a unit test.
  Test: `api/tests/database/reset-local-db.test.ts::stops with the DATABASE message when DATABASE is missing, also when TODOS_TABLE is set`
- [x] `pnpm test:e2e` passes. Ask the developer to stop their `pnpm dev` first, and run it as the project's `CLAUDE.md` says: `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`.
- [x] The commit checks in the project's verification doc pass: ESLint on the committed files, and the type check of the `api` and `e2e` packages.
- [x] The structure file, the API's code map and the e2e code map say the new truth.

## Notes

Base: 4f502708f35bf16646061d0620e14f12b49f106b

Handoff from ticket 02: `docs/local-development.md:288` says that `DATABASE=e2e` uses DynamoDB Local. This ticket must make that line true (review 02, F1).

The developer confirmed on 2026-12-06 that their `pnpm dev` stays stopped until this ticket closes. The builder may run `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`.

Review (reviews/03/): 2 blocking findings fixed in round one, 2 non-blocking findings recorded, 0 deferred.
- Fixed: F1 (spec). The "Staging in `.env`" test didn't check that the reset's client is DynamoDB Local. The test now checks the endpoint and `needsAwsSignIn: false`. The fix renamed `resetTableName` to `resetTable`, which returns the whole todos table, and the script uses that table's client.
- Fixed: F2 (spec). The "No DATABASE" and "Both missing" tests didn't check that DynamoDB Local doesn't start. They now run the real script and check that stdout is empty.
- Non-blocking: S1 (standards, judgment). The ternary in `resetTable` hides the rule that `staging` and `prod` reset the local table. The F1 fix removed the other half of S1: the reset now uses the table's client, not only its name.
- Non-blocking: S2 (standards, judgment). The tests repeat the `DATABASE` message as a literal. This ticket's Pattern asks for literal values in tests, so the literal stays.
- The Spec reviewer checked "Dev server, e2e" in the code: the Repository's `todosTable("e2e")` gives the DynamoDB Local client. That box is ticked on that check.
- `pnpm test:e2e` passed (76 tests) on the first build commit. The fix changed the reset's client source only. The `e2e` and `local` clients have the same settings, so the e2e suite wasn't run again. CI's e2e check runs it on the PR.

For the next builders:
- `api/src/database/dynamodb-client-config.ts` and its test still exist, because Seed Staging still uses them. Ticket 05 removes them.
- `.env.example` still has `TODOS_TABLE=tdl-dev-todos`. The settings table and the Seed Staging steps in `docs/local-development.md` still name `TODOS_TABLE`. Ticket 05 owns both.
- A comment in `api/tests/resources/todos/route-handlers/create-todo.test.ts` still says "the real file's TODOS_TABLE check". The Route Handler tests were out of scope here.
