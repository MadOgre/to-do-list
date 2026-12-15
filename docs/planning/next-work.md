# Next work (handout, 2026-12-08, updated 2026-12-15)

The open work after the feature `todos-table-module` (PR #26). The developer works through it one item at a time, in the order of the table below. Small items go as a quick change with one PR; a bigger item may start as its own feature with `/forge:kickoff <slug>`.

The follow-up numbers and the candidate numbers in the sections below stay fixed, because `architecture-review-2026-12-08.html` refers to them.

## Where things stand (2026-12-15)

| # | Item | Source | Status |
| --- | --- | --- | --- |
| 1 | Remove the `pnpm dev:offline` command | Follow-up 2 | Done: PR #31, merged |
| 2 | The dev server refuses to start when the test user is pointed at a real AWS database | Candidate 3 | Done: PR #32, merged. The tidy-up part of the candidate is optional, and not in the order |
| 3 | Tests for the code that reads and writes to-dos, run against the local database | Candidate 4 | Done: PR #33 |
| 4 | `pnpm invoke` starts the local database itself | Follow-up 3 | Done: PR #34 |
| 5 | Turn CloudFront off automatically when the AWS budget alert fires | Follow-up 1 | Not started. It changes AWS, so each step waits for the developer's yes |
| 6 | Tests for the deploy decision's GitHub reading | Candidate 5 | Won't do, decided on 2026-12-15. The reason is under candidate 5 below |
| 7 | Tests for the API router | Candidate 6 | Done, in a small version: the router's tests, without the dev server |
| 8 | One module for the sign-in state on the frontend | Candidate 2 | Dropped on 2026-12-08 ("Not now") |

Loose ends in git, outside the table: five stashes (`stash@{0}` to `stash@{4}`) and the local branch `bad_branch` ("test commit"). Later work seems to replace all of them. Nothing deletes them without the developer's yes.

## Follow-up features

The full entries are in `docs/planning/observations.md`.

### 1. Turn CloudFront off automatically when the budget alert fires

- **Why:** AWS refused the CloudFront Free flat-rate plan (ADR 0017). Nothing caps the CloudFront bill. The monthly budget alert in `infra/account/main.tf` only sends an email.
- **Plan:** the budget alert starts a Lambda function, and the function disables the CloudFront distributions. A flood of requests then stops costing money.
- **Findings of 2026-12-15, before the kickoff:**
  - The budget reacts late: AWS updates its cost data only a few times a day (ADR 0017). At 1,000 requests per second, a flood costs about 86 USD a day, so the shutdown limits the damage but doesn't cap it at 10 USD.
  - An idea to check in the AWS docs: a CloudWatch alarm on the number of requests could react within minutes, with the budget alert as a backup.
  - The next `terraform apply` can turn a disabled distribution on again, and each merge into `master` deploys Staging. The design must handle that.
  - The budget covers the whole AWS account, so an unrelated cost can also start the shutdown.
  - The function can take Production down, so its permission must be narrow.
- **Start:** `/forge:kickoff cloudfront-budget-shutdown`

### 2. Remove `pnpm dev:offline` (done: PR #31)

- **Done in:** PR #31. It removes the script, the dev dependency `cross-env` 10.1.0 (approved by the developer), the offline section of `docs/local-development.md`, and the other mentions. It also drops the observation, notes in `todos-table-module`'s spec that invariant 8 no longer applies, and logs the change for candidate 3 in `docs/architecture-review/progress.md`.
- **Why:** the mode served a contributor without Staging access. The developer works alone and has Staging access, so the mode had no user. Its sign-in also needed a console snippet. The e2e run didn't use it.

### 3. Make `pnpm invoke` start DynamoDB Local itself (done)

- **Done:** `withDynamoDbLocal` in `api/dev/dynamodb-local.ts` starts DynamoDB Local when nothing answers on port 8000, and stops it at the end, also after a failure. `pnpm invoke` and Reset Local Database both use it.
- **Why:** `pnpm invoke` failed with `connect ECONNREFUSED 127.0.0.1:8000` unless `pnpm dev` ran.

## Architecture review candidates

The first report is `docs/architecture-review/architecture-review-2026-12-04.html`. The report `architecture-review-2026-12-08.html` is a copy of it, checked against `master` after candidate 1 shipped. Its last section names candidate 4 as the top recommendation. The status of each candidate is in `docs/architecture-review/progress.md`. Candidate 1 shipped as `todos-table-module`. Each feature that comes from a candidate updates `progress.md`.

### Candidate 3: One local auth adapter (Strong; the refusal is done: PR #32)

- **Problem:** the dev server checks `DEV_AUTH` and `DATABASE` separately. With `DEV_AUTH=e2e` and `DATABASE=staging` set by hand, every local request acts as `e2e-user` on the Staging table, with no sign-in and no warning. The value `e2e-user` is written in four places, and the fake claims are built by hand in several files.
- **Status:** PR #32 adds the pair check: the dev server refuses `DEV_AUTH=e2e` with `DATABASE=staging` or `prod`. The tidy-up part (one e2e Owner definition, one claims builder) is optional, and not in the order.
- **Solution:** one local authorizer module chooses between a token adapter and an e2e adapter. It refuses the e2e adapter with an AWS table: `databaseClient(database)` from candidate 1 already returns `needsAwsSignIn`, which answers "is this table in AWS?". It exports the e2e Owner and the claims builder that the tests use.
- **Cost (estimate of 2026-12-08):** the refusal alone is about 10 to 20 lines and a few tests, one ticket. The full candidate is about 8 files and 100 to 200 lines, one or two tickets. The risk is low: the code runs only locally and in the tests.

### Candidate 4: Test the Repository through its interface, against DynamoDB Local (Strong; done: PR #33)

- **Problem:** the Repository (`api/src/resources/todos/todos-repository.ts`) builds its table at import time from `process.env`. So the Route Handler tests can only mock the whole Repository. Owner scoping, the conditional writes, the 404 or 409 mapping and the newest-first order have no test below e2e. The e2e run uses one Owner, so no test checks that one User can't see another User's Todos.
- **Solution:** the Repository receives its table from the todos table module of candidate 1. Integration tests run the Repository against DynamoDB Local with two Owners. The table's key definition lives in one place, shared by Reset Local Database and the Seed.
- **Ready:** candidate 1 shipped, so this candidate no longer waits.

### Candidate 2: A deep Sign In status module on the frontend (Not now, decided 2026-12-08)

- **Problem:** each of four screens (the Sign In Page, the Sign In callback, the sign-in guard and the Not Found Page) works out "where does this person go, and with which message" again from two or three auth hooks. Nothing below e2e tests that logic.
- **Solution:** one module owns the Sign In status, including the 401 rule in `frontend/src/query-client.ts`. Pages only read one status, such as "signed in", "renewing" or "Sign In needed (session ended)".
- **Why not now:** nothing is broken, and users would see no change. The rewrite touches all the frontend sign-in code (about 370 lines in 11 files), about the size of `todos-table-module`. A mistake there can lock everyone out of the app. The e2e specs already cover the sign-in flows.
- **When to look again:** when another screen needs a Sign In, or the app gets another way to sign in.

### Candidate 5: Move the Promote decision's GitHub reading into the tested core (Won't do, decided 2026-12-15)

- **Problem:** `infra/deploy-decision/deploy-decision.ts` is pure and well tested. But `infra/deploy-decision/decide-promote.ts` maps the GitHub run results, matches step names and parses tags, with no tests. A timed-out run, a renamed step or an annotated tag goes through that untested code.
- **Solution:** the caller only fetches the raw GitHub runs and the raw tag lines. The tested core does the mapping and the parsing, and owns the choice strings that `promote.yml` copies three times.
- **Why not:** a reading of the untested code found no bug. A timed-out run counts as failed, and both kinds of tag are read correctly. A renamed step or an unknown choice stops the run with an error before the AWS login. All nine Production deploys so far, two of them Rollbacks, ran this code and passed.
- **When to look again:** when the way that deploys work changes.

### Candidate 6: Test the router and the local API Gateway as one module (Speculative; a small version is done)

- **Problem:** five files turn a Route Handler's result into a response and an Outcome log line: `api/src/router/router.ts`, `routes.ts`, `logger.ts`, `api/src/route-handler-tools/responses.ts` and `outcome-codes.ts`. They have no test of their own. A mismatched `routeKey` shows only in e2e or after a deploy. An unused handler in `handler-registry.ts` goes unnoticed.
- **Solution:** keep the files, but test the router through its one interface: an event in, a response and a log line out. Check the handler registry against `api/routes.json` in both directions.
- **Done on 2026-12-15:** `api/tests/router/router.test.ts` tests the router through `handler`, with the Repository replaced, and checks the registry against `routes.json`. The dev server's part of API Gateway has no unit test, because the e2e tests run it.

## Not on this list

- **Deferred:** lighter libraries for the frontend bundle (`docs/planning/observations.md`).
- **Done, won't do:** the 65-minute renewal check, the refused e2e run, and quotes in git tags (`docs/planning/observations.md`, `## Done, won't do`).
