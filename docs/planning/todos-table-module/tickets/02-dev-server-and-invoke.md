# 02 - The dev server and pnpm invoke check DATABASE with the module

**Status:** todo
**Blocked by:** 01
**Model:** opus
**Skills:** `tdd` for the test-first loop at the dev scripts' exported check functions
**Pattern:** `api/dev/dev-database.ts` with `api/tests/database/dev-database.test.ts`: copy the small exported check function that takes the environment value and throws a literal message, and its tests. Don't copy the `DevDatabase` type or `usesAws`: the module's database part gives the database and the sign-in need. `api/dev/server.ts`: keep the startup order, the `DATABASE=prod` warning and the "Not logged in to AWS" handling. Don't copy the bare `new DynamoDBClient()` in the sign-in check: rule 9 wants the module's client.

## What to build

A developer who runs `pnpm dev` gets the same checks as today, now from the module:

- The dev server reads `DATABASE` through the module's first function. The server accepts `local`, `e2e`, `staging` and `prod`. The server refuses the deployed database and every unknown value with `DATABASE must be local, e2e, staging or prod (see .env.example)`, at startup, before it serves a request.
- The server checks the AWS sign-in at startup only when the module says that a sign-in is needed, and the check uses the module's client. So the check has the same settings as the requests.
- The server still prints `DATABASE=prod: the todos routes read and change Production's real data.` for `prod`. For a table in AWS only, the server still prints its "Not logged in to AWS" message at startup and on a sign-in error during a request. The server keeps running.
- `pnpm invoke` still accepts only `local`, and refuses every other value, also a missing one, with `pnpm invoke runs only with DATABASE=local (see .env.example)`, before it loads the built function.

The old `DATABASE` check file of the dev scripts goes, with its test. Each check that stays is a small exported function that takes the environment.

In this ticket the Repository still uses the old table name and client settings. The todos routes use `tdl-e2e-todos` only after ticket 03. So the scenario "Dev server, e2e" belongs to ticket 03.

## Seam under test

Seam 2 of the spec's Testing Decisions: the dev scripts' exported functions. The tests cover the dev server's refusal of the deployed database and of unknown values, its acceptance of the four databases, and the `pnpm invoke` check. The top-level code of the server is in "Verified another way".

## Do not

- Don't catch the startup error. As today, Node prints the error, and nodemon waits until a watched file, such as `.env`, changes.
- Don't change the `DEV_AUTH` check. The local auth adapter is out of scope.
- Invariant 1: the dev server stops at startup when `DATABASE` is missing or unknown, before it serves a request.
- Invariant 4: the "Not logged in to AWS" message appears at startup and on a sign-in error during a request, only when the table is in AWS. The server keeps running.
- Keep the dev server's warning for `DATABASE=prod`, and `pnpm invoke`'s refusal of any `DATABASE` other than `local`.

## Testing acceptance criteria

### Rules 8 to 10: the dev server and pnpm invoke accept only their own databases

- [ ] **Dev server, old `.env` with no DATABASE**: given `pnpm dev` with `DATABASE` not set, `TODOS_TABLE=tdl-dev-todos`; then the server stops at startup with `DATABASE must be local, e2e, staging or prod (see .env.example)`.
- [ ] **Dev server, prod**: given `pnpm dev` with `DATABASE=prod`, signed in to AWS; then the server prints `DATABASE=prod: the todos routes read and change Production's real data.` and starts.
- [ ] **Dev server, staging, not signed in**: given `pnpm dev` with `DATABASE=staging`, no AWS sign-in; then the server prints the "Not logged in to AWS" message and keeps running.
- [ ] **Dev server, local, not signed in**: given `pnpm dev` with `DATABASE=local`, no AWS sign-in; then no sign-in message, and the server starts.
- [ ] **Invoke, e2e**: given `pnpm invoke …` with `DATABASE=e2e`; then stops with `pnpm invoke runs only with DATABASE=local (see .env.example)`, before it runs the function.
- [ ] **Invoke, local**: given `pnpm invoke dev/sample-events/todos/list-todos.json` with `DATABASE=local`; then runs the function against `tdl-dev-todos` in DynamoDB Local.

"Dev server, old `.env` with no DATABASE" and "Invoke, e2e" have unit tests at the seam: the check functions with those inputs. The other four scenarios are in "Verified another way": tick each one when the code review checks it. Ticket 05's manual check sees them in the running app.

## Acceptance criteria

- [ ] The dev server's check refuses the deployed database with the rule 6 message, in a unit test.
- [ ] `pnpm invoke` refuses a missing `DATABASE` with the invoke message, in a unit test.
- [ ] Rule 9: the code review checks that the dev server's sign-in check uses the module's client, and runs only for `staging` and `prod`.
- [ ] The commit checks in the project's verification doc pass: ESLint on the committed files, and the `api` package's type check.
- [ ] The structure file, the API's code map and the local development guide say the new truth: the dev server accepts `e2e`, and its message names `e2e`.

## Notes

(Empty. `/forge:implement` adds notes here.)
