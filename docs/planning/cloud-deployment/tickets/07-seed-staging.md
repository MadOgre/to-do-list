# 07 - `pnpm seed:staging` replaces the staging Todos with the Demo Todos

**Status:** done
**Blocked by:** 05, 06
**Model:** opus
**Skills:** `tdd` for the test-first loop at the confirmation step
**Pattern:** `api/dev/reset-local-db.ts`, with `TODOS_SEED` from `api/dev/seeds/todos.ts`: copy the run with `node --env-file=../.env`; the usage comment at the top; the final count line. Write the Seed through the shared write function that Reset Local Database now uses. Don't copy starting and stopping DynamoDB Local; deleting and creating the table; `dynamoDbClientConfig("local")`. The test: `api/tests/database/dynamodb-client-config.test.ts`: copy its style for the confirmation step's test.

## What to build

The developer runs `pnpm seed:staging`, types `yes` after a warning, and the staging table then holds exactly the six Demo Todos.

- A new script, next to the Reset Local Database script, and a root `seed:staging` command that runs it in the API package.
- The script names `tdl-staging-todos` itself, and never reads `TODOS_TABLE` from the root `.env`. It makes its client with `dynamoDbClientConfig("staging")`.
- In order, the script:
  1. Checks the AWS login. If the credentials can't load, or AWS rejects them, it prints "Not logged in to AWS. Run aws login, then run pnpm seed:staging again." and exits with code 1.
  2. Checks that the table exists. If not, it prints "The table tdl-staging-todos doesn't exist. Run pnpm deploy:staging first." and exits with code 1.
  3. Prints "This deletes every Todo in the AWS table tdl-staging-todos, then writes the 6 Demo Todos. Type yes to continue:" and reads one line.
  4. If the line isn't exactly `yes`, it prints "Stopped. Nothing changed." and exits. Node's `readline` removes the line ending, and the script removes no spaces. Closed input with no line also stops it, with the same message.
  5. Deletes every Todo in the table, reading every page of the scan.
  6. Writes the Seed's Todos, with their fixed IDs.
  7. Prints "Deleted N Todos. Wrote 6 Todos.", with the counts it found.
- On any other error, before or after `yes`, the script prints the error's own message, prints no counts, and exits with code 1.
- The confirmation step is an exported function: it takes the typed line and says whether to continue. The warning text is exported with it. The script runs its steps only when it is run as a script, so a test can import the confirmation step without an AWS call.
- The docs: `docs/local-development.md` (Seed Staging), `api/CLAUDE.md` (Seed Staging in the "where to find" table), and `docs/structure.md` (the script and its test).

## Seam under test

Seam 3: Seed Staging's confirmation step, the exported function and the warning text, with no AWS call. Seam 1, a manual check on real AWS, for the scenarios that change the table.

## Do not

- Don't merge Seed Staging into `pnpm db:reset`: `pnpm db:reset` never reaches AWS (invariant 2).
- Don't add the Demo Todos and keep the rest, and don't write only into an empty table: Seed Staging deletes every Todo first.
- Don't trim spaces from the typed line.
- Don't read `TODOS_TABLE`, and don't use `dynamoDbClientConfig("local")`.
- Don't reach AWS from a test.

## Testing acceptance criteria

### Rules 14 to 17: Seed Staging

- [x] **The warning**: given you run `pnpm seed:staging`; then the warning: "This deletes every Todo in the AWS table tdl-staging-todos, then writes the 6 Demo Todos. Type yes to continue:".
  Test: `api/tests/database/seed-staging.test.ts::Seed Staging's confirmation step > warns that it deletes every Todo in tdl-staging-todos and asks for yes`
- [x] **Not quite yes**: given you type `y`, or `YES`, or press Enter; then "Stopped. Nothing changed.", and the table stays as it was.
  Test: `api/tests/database/seed-staging.test.ts::Seed Staging's confirmation step > stops at y, YES and an empty line`
- [x] **A space after yes**: given you type `yes ` (with a space), or the input closes with no line; then "Stopped. Nothing changed.", and the table stays as it was.
  Test: `api/tests/database/seed-staging.test.ts::Seed Staging's confirmation step > stops at yes with a space, and at closed input with no line`
- [x] **Test Todos in staging**: given staging has the 6 Demo Todos and 3 test Todos, and you type `yes`; then "Deleted 9 Todos. Wrote 6 Todos.", and staging has the 6 Demo Todos only.
- [x] **An empty table**: given staging has no Todos, and you type `yes`; then "Deleted 0 Todos. Wrote 6 Todos.".
- [x] **Two runs**: given you run Seed Staging twice; then after each run, the same 6 Todos, with the same IDs from the Seed.
- [x] **No AWS login**: given your AWS session has expired; then "Not logged in to AWS. Run aws login, then run pnpm seed:staging again." No warning, nothing deleted.
- [x] **Not deployed**: given the table `tdl-staging-todos` doesn't exist; then "The table tdl-staging-todos doesn't exist. Run pnpm deploy:staging first." No warning, nothing deleted.
- [x] **A failure part-way**: given the network drops after 3 of 9 deletes; then AWS's error message, and the exit code 1. Staging can then hold fewer Todos. A rerun gives the 6 Demo Todos.

## Acceptance criteria

- [x] The manual check passes, with step 15 of the spec's closing check, written out with the project's real values. Add 3 test Todos through the app first, for the Test Todos in staging scenario. Run Seed Staging a second time, and compare the IDs. The developer checks the No AWS login scenario only if the session expires during the check. The Not deployed and A failure part-way scenarios aren't forced.
- [x] `pnpm db:reset` still works as before.
- [x] The commit checks of `docs/agents/verification.md` pass: lint and the type check on the committed files.

## Notes

Base: 58db9f26887f68577d10040556871f7f09548f23

Review (round one fixed everything that blocked; reports in `reviews/07/`):
- Fixed: Spec F2. A rejected login (`InvalidSignatureException`) skipped the login message. The ticket says that the script prints the message when AWS rejects the credentials. The shared `isCredentialsError` now knows `InvalidSignatureException` and `TokenProviderError`.
- Fixed: Spec F1. The scenario tests checked only a boolean. `seedStagingStopMessage` now returns the text, and the tests check "Stopped. Nothing changed.".
- Fixed with F2: Standards S1. The credential error names live once, in `api/dev/aws-credentials-error.ts`, for the dev server and Seed Staging.
- Deferred: 0.
- Checks: the developer passed the manual check, with two runs that gave the same 6 IDs. `pnpm db:reset` still works. The API unit tests, lint and the type check passed.
- Not forced, as the ticket says: An empty table, No AWS login, Not deployed and A failure part-way. Their boxes are ticked from the code paths and the builder's offline run of the login path.

Handoff for later tickets:
- Use `isCredentialsError` from `api/dev/aws-credentials-error.ts` in any dev tool that prints "Not logged in to AWS".
- `pnpm seed:staging` replaces the staging Todos with the 6 Demo Todos, after an exact `yes`.
