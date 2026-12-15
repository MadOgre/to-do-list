# Next work (handout, 2026-12-08, updated 2026-12-14)

The open work after the feature `todos-table-module` (PR #26), the cleanups in PRs #28 and #29, and the workflow rename in PR #30. All four PRs are merged.

Each item starts as its own feature with `/forge:kickoff <slug>`. The slugs below are suggestions. The follow-up numbers and the candidate numbers stay fixed, because `architecture-review-2026-12-08.html` refers to them.

## Where things stand (2026-12-14)

- **Follow-up 2 (remove `pnpm dev:offline`) is done, but not shipped.** The branch `chore/remove-dev-offline` has one commit, `10beb37`. `pnpm verify` and `pnpm check:dev-start` passed on 2026-12-08, and `master` hasn't moved since. The branch isn't pushed and has no PR.
- **This handout and the 2026-12-08 review aren't committed.** A stash held them from 2026-12-08 to 2026-12-14 (`stash@{0}`, "architecture review 2026-12-08 and next-work.md"). They're back in the working tree of `chore/remove-dev-offline`. The stash stays as a backup until they're committed.
- **Candidate 2 is "Not now".** On 2026-12-08 the developer decided not to do it, after a look at its cost. The reasons are under candidate 2 below.
- **Loose ends in git:** four older stashes (`stash@{1}` to `stash@{4}`, 2026-11-27 to 2026-11-29) and the local branch `bad_branch` ("test commit"). Later work seems to replace the stashes: `scripts/check-dev-start.js` and `bin/setup-local-deps.sh` are on `master`. Nothing deletes them without the developer's yes.

## Plan

1. **Ship follow-up 2.** Push `chore/remove-dev-offline` and open a quick PR. The push waits for the developer's yes.
2. **Commit this handout and the 2026-12-08 review,** in the same PR or in a docs PR of their own.
3. **Candidate 3: the refusal first.** The dev server refuses `DEV_AUTH=e2e` with an AWS table. It's small (about one ticket) and closes the one way to touch real data with no sign-in. With `dev:offline` gone, it has one caller less. The tidy-up part of the candidate is optional. Start: `/forge:kickoff local-auth-adapter`
4. **Candidate 4: test the Repository against DynamoDB Local.** The review's top recommendation: it closes the biggest test gap. Start: `/forge:kickoff repository-integration-tests`
5. **Follow-up 3: `pnpm invoke` starts DynamoDB Local itself.** Small, and independent of the others.
6. **Follow-up 1: turn CloudFront off when the budget alert fires.** It changes AWS, so each step waits for the developer's yes.
7. **Clean up the old stashes and `bad_branch`,** after the developer checks them.

Candidates 5 and 6 stay open, with no place in the order yet.

## Follow-up features

The full entries are in `docs/planning/observations.md`.

### 1. Turn CloudFront off automatically when the budget alert fires

- **Why:** AWS refused the CloudFront Free flat-rate plan (ADR 0017). Nothing caps the CloudFront bill. The monthly budget alert in `infra/account/main.tf` only sends an email.
- **Plan:** the budget alert starts a Lambda function, and the function disables the CloudFront distributions. A flood of requests then stops costing money.
- **Start:** `/forge:kickoff cloudfront-budget-shutdown`

### 2. Remove `pnpm dev:offline` (done on 2026-12-08, waiting for its PR)

- **Done in:** commit `10beb37` on `chore/remove-dev-offline`. It removes the script, the dev dependency `cross-env` 10.1.0 (approved by the developer), the offline section of `docs/local-development.md`, and the other mentions. It also drops the observation, notes in `todos-table-module`'s spec that invariant 8 no longer applies, and logs the change for candidate 3 in `docs/architecture-review/progress.md`.
- **Why:** the mode served a contributor without Staging access. The developer works alone and has Staging access, so the mode had no user. Its sign-in also needed a console snippet. The e2e run didn't use it.

### 3. Make `pnpm invoke` start DynamoDB Local itself

- **Why:** `pnpm invoke` runs only with `DATABASE=local`, but it doesn't start DynamoDB Local. Without a running `pnpm dev`, it fails with `connect ECONNREFUSED 127.0.0.1:8000`.
- **Plan:** reuse the start-and-stop step of Reset Local Database (`api/dev/reset-local-db.ts`). That step starts DynamoDB Local when nothing answers on port 8000, and stops it at the end, also after a failure.
- **Touches:** `api/dev/invoke.ts`, and the `pnpm invoke` paragraph of `docs/local-development.md`.
- **Start:** `/forge:kickoff invoke-starts-dynamodb-local`

## Architecture review candidates

The first report is `docs/architecture-review/architecture-review-2026-12-04.html`. The report `architecture-review-2026-12-08.html` is a copy of it, checked against `master` after candidate 1 shipped. Its last section names candidate 4 as the top recommendation. The status of each candidate is in `docs/architecture-review/progress.md`. Candidate 1 shipped as `todos-table-module`. Each feature that comes from a candidate updates `progress.md`.

### Candidate 3: One local auth adapter (Strong)

- **Problem:** the dev server checks `DEV_AUTH` and `DATABASE` separately. With `DEV_AUTH=e2e` and `DATABASE=staging` set by hand, every local request acts as `e2e-user` on the Staging table, with no sign-in and no warning. The value `e2e-user` is written in four places, and the fake claims are built by hand in several files.
- **Status:** PR #24 fixed the risk for `pnpm dev:offline`, and follow-up 2 removes that script. The e2e config is now the only place that sets `DEV_AUTH=e2e`. The pair check doesn't exist yet.
- **Solution:** one local authorizer module chooses between a token adapter and an e2e adapter. It refuses the e2e adapter with an AWS table: `databaseClient(database)` from candidate 1 already returns `needsAwsSignIn`, which answers "is this table in AWS?". It exports the e2e Owner and the claims builder that the tests use.
- **Cost (estimate of 2026-12-08):** the refusal alone is about 10 to 20 lines and a few tests, one ticket. The full candidate is about 8 files and 100 to 200 lines, one or two tickets. The risk is low: the code runs only locally and in the tests.

### Candidate 4: Test the Repository through its interface, against DynamoDB Local (Strong)

- **Problem:** the Repository (`api/src/resources/todos/todos-repository.ts`) builds its table at import time from `process.env`. So the Route Handler tests can only mock the whole Repository. Owner scoping, the conditional writes, the 404 or 409 mapping and the newest-first order have no test below e2e. The e2e run uses one Owner, so no test checks that one User can't see another User's Todos.
- **Solution:** the Repository receives its table from the todos table module of candidate 1. Integration tests run the Repository against DynamoDB Local with two Owners. The table's key definition lives in one place, shared by Reset Local Database and the Seed.
- **Ready:** candidate 1 shipped, so this candidate no longer waits.

### Candidate 2: A deep Sign In status module on the frontend (Not now, decided 2026-12-08)

- **Problem:** each of four screens (the Sign In Page, the Sign In callback, the sign-in guard and the Not Found Page) works out "where does this person go, and with which message" again from two or three auth hooks. Nothing below e2e tests that logic.
- **Solution:** one module owns the Sign In status, including the 401 rule in `frontend/src/query-client.ts`. Pages only read one status, such as "signed in", "renewing" or "Sign In needed (session ended)".
- **Why not now:** nothing is broken, and users would see no change. The rewrite touches all the frontend sign-in code (about 370 lines in 11 files), about the size of `todos-table-module`. A mistake there can lock everyone out of the app. The e2e specs already cover the sign-in flows.
- **When to look again:** when another screen needs a Sign In, or the app gets another way to sign in.

### Candidate 5: Move the Promote decision's GitHub reading into the tested core (Worth exploring)

- **Problem:** `infra/deploy-decision/deploy-decision.ts` is pure and well tested. But `infra/deploy-decision/decide-promote.ts` maps the GitHub run results, matches step names and parses tags, with no tests. A timed-out run, a renamed step or an annotated tag goes through that untested code.
- **Solution:** the caller only fetches the raw GitHub runs and the raw tag lines. The tested core does the mapping and the parsing, and owns the choice strings that `promote.yml` copies three times.

### Candidate 6: Test the router and the local API Gateway as one module (Speculative)

- **Problem:** five files turn a Route Handler's result into a response and an Outcome log line: `api/src/router/router.ts`, `routes.ts`, `logger.ts`, `api/src/route-handler-tools/responses.ts` and `outcome-codes.ts`. They have no test of their own. A mismatched `routeKey` shows only in e2e or after a deploy. An unused handler in `handler-registry.ts` goes unnoticed.
- **Solution:** keep the files, but test the router through its one interface: an event in, a response and a log line out. Check the handler registry against `api/routes.json` in both directions.

## Not on this list

- **Deferred:** lighter libraries for the frontend bundle (`docs/planning/observations.md`).
- **Done, won't do:** the 65-minute renewal check, the refused e2e run, and quotes in git tags (`docs/planning/observations.md`, `## Done, won't do`).
