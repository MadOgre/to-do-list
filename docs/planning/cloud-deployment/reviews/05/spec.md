# Spec review: ticket 05, `DATABASE=staging` replaces `DATABASE=dev`

Diff: commit bbe46c3 against base 8260c72. Rulings: none apply to ticket 05.

## Findings

### S1 | partial | new | - | docs/local-development.md:187

Ticket: "`api/CLAUDE.md` and `docs/local-development.md` describe the `DATABASE` values." and "names `tdl-staging-todos` as the table for `DATABASE=staging`."

The diff changes the `DATABASE` row of the Settings table. The `TODOS_TABLE` row stays as it was: "Locally, the code uses the dev environment's table name, `tdl-dev-todos`, for DynamoDB Local and for AWS alike." That row contradicts the new `DATABASE` row one line above it, which says "for `staging`, use `tdl-staging-todos`". It also contradicts step 7 of the setup. A reader who follows the `TODOS_TABLE` row with `DATABASE=staging` points the server at `tdl-dev-todos`. Ticket 08 removes that table.

## Checked, no finding

- `devDatabase` (`api/dev/dev-database.ts:44`) returns `local` or `staging`, and throws the exact message for `dev`, other values and no value. `server.ts:17` calls it in place of its own check.
- `usesAws` (`server.ts:20`) is `staging`. The startup warning and the credentials-error warning both use `NOT_LOGGED_IN_MESSAGE`, and the server keeps running.
- `dynamoDbClientConfig("staging")` returns `{ region: "us-east-1" }`. `local` and the other values are unchanged.
- `api/tests/database/dev-database.test.ts` checks literal values for `local`, `staging`, `dev`, an unknown value and `undefined`. No test is tautological. The `dynamodb-client-config` test changes its `dev` case to `staging` and keeps its no-value case, as Seam 4 asks.
- `.env.example` describes `staging`, warns that Staging's real data changes, names `tdl-staging-todos`, and says that the server doesn't check that `TODOS_TABLE` fits `DATABASE`.
- `docs/structure.md` names the two new files.
- No change to the e2e tests, the Lambda settings or `local`. No test reaches AWS.
- The testing acceptance criteria are manual (Seam 1) and not ticked yet, so no `Test:` line exists to check.
- No scope creep.
