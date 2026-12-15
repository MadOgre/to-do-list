# Architecture review: progress

What has happened to each candidate of the architecture reviews in this folder, and how the work changes them. Each feature that comes from a candidate updates this file in its own commits.

## Review of 2026-12-04

The report is `architecture-review-2026-12-04.html`. `/mattpocock-skills:improve-codebase-architecture` produced it. The developer picked candidate 1 to start. The other candidates get a fresh look after candidate 1 ships.

| # | Candidate | Rating | Status | Feature |
| --- | --- | --- | --- | --- |
| 1 | One todos table module for every caller | Strong | Shipped (PR #26) | `docs/planning/todos-table-module/` |
| 2 | A deep Sign In status module on the frontend | Worth exploring | Not now (2026-12-08) | |
| 3 | One local auth adapter, which refuses the e2e user with an AWS table | Strong | The refusal shipped (PR #32); the tidy-up part is optional | |
| 4 | Test the Repository through its interface, against DynamoDB Local | Strong | Done (PR #33) | |
| 5 | Move the Promote decision's GitHub reading into the tested core | Worth exploring | Won't do (2026-12-15) | |
| 6 | Test the router and the local API Gateway as one module | Speculative | Done in a small version (2026-12-15) | |

## Log

### 2026-12-06

- **Candidate 3:** PR #24 makes `pnpm dev:offline` set `DATABASE=local`, so the dev server can no longer act as `e2e-user` on an AWS table through that script. Only the risk is fixed: `api/dev/server.ts` still checks `DEV_AUTH` and `DATABASE` separately, and the one local auth adapter of the candidate doesn't exist.
- **Candidate 1:** the feature `todos-table-module` starts. Its intent adds one change that the review didn't propose: the local table's name becomes a constant in code, and `TODOS_TABLE` leaves the root `.env`.
- **Candidate 1:** the feature `todos-table-module` shipped. The database module and the todos table's name now live in one place for the Repository, the dev server, `pnpm invoke`, Reset Local Database, Seed Staging and the Resource template. `DATABASE` alone chooses the table, and the root `.env` and `.env.example` have no `TODOS_TABLE`. The old client settings file is gone.

### 2026-12-08

- **Candidate 2:** the developer decided "Not now", after a look at its cost. Nothing is broken, users would see no change, and the rewrite touches all the frontend sign-in code. Look again when another screen needs a Sign In, or the app gets another way to sign in.
- **Candidate 3:** `pnpm dev:offline` is removed, with its dev dependency `cross-env`. The e2e config is now the only place that sets `DEV_AUTH=e2e`. The pair check of the candidate still doesn't exist: a hand-set `DEV_AUTH=e2e` with `DATABASE=staging` still acts as `e2e-user` on the Staging table.

### 2026-12-14

- **Candidate 3:** PR #32 adds the pair check. `devAuth` in `api/dev/dev-auth.ts` takes `needsAwsSignIn` from `databaseClient`, and stops the dev server when `DEV_AUTH=e2e` comes with `staging` or `prod`. The tidy-up part (one e2e Owner definition, one claims builder) is optional, and not in the order of `docs/planning/next-work.md`.
- **Candidate 4:** PR #33 adds `makeTodosRepository(table)` and its integration tests (`pnpm test:integration`), with two Owners, against a DynamoDB Local of their own. `createTodosTable` in `api/dev/reset-local-db.ts` holds the table's keys for Reset Local Database and the tests. Terraform still has its own copy of the keys.

### 2026-12-15

- **Candidate 5:** the developer decided "Won't do". A reading of `infra/deploy-decision/decide-promote.ts` found no bug: it handles a timed-out run and both kinds of tag correctly, and a renamed step or an unknown choice stops the run before the AWS login. Look again when the way that deploys work changes.
- **Candidate 6:** done in a small version. `api/tests/router/router.test.ts` checks the response, the outcome log line, a crash, an unknown route, and that `handler-registry.ts` holds exactly the handlers that `routes.json` names. No app code changed. The dev server stays without a unit test, because the e2e tests run it.
