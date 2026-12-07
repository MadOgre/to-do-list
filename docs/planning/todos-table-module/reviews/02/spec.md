# Spec review: ticket 02 (dev server and pnpm invoke)

Diff: 615538277552cce0242d6e52298efdb366a94afc..e61639f. Rulings: none.

## Summary

The diff meets the ticket. Rules 8 to 10 work as the ticket asks:

- `serverDatabase` refuses the deployed database and unknown values with the rule 6 message.
- The sign-in check uses `databaseClient`'s client. It runs only when `needsAwsSignIn` is true, which is only for `staging` and `prod`.
- `checkInvokeDatabase(process.env)` runs before the bundle import (`api/dev/invoke.ts:17`, `:28`).
- The `prod` warning and the "Not logged in to AWS" handling stay.
- The old file and its test are gone.

Both ticked scenario tests set up the Given at seam 2 and check the literal message. There are no tautological tests. The unticked "Verified another way" items (rule 9, prod warning, staging and local sign-in behavior, invoke local) hold in `api/dev/server.ts:19-41` and `:184`.

## Findings

### F1 | wrong | new | - | docs/local-development.md:288

Spec/ticket: "In this ticket the Repository still uses the old table name and client settings. The todos routes use `tdl-e2e-todos` only after ticket 03."

The guide now says: "The server also accepts `e2e`, the value for the e2e run's own table in DynamoDB Local." At this commit, that is not true. With `DATABASE=e2e`, the Repository gets `dynamoDbClientConfig("e2e")`, which returns `{}` (`api/src/database/dynamodb-client-config.ts:22`). So the Repository uses the SDK's defaults (the real DynamoDB in AWS) and `TODOS_TABLE`. Also, `databaseClient("e2e")` reports that no sign-in is needed, so the startup sign-in check is skipped. The e2e config still sets `DATABASE: "local"` (`e2e/playwright.config.ts:33`), so only a developer who sets `e2e` by hand reaches this case.

The ticket accepts the interim code. The guide states the ticket 03 behavior early. Either word the sentence for this commit, or accept it as correct only after ticket 03.

## Notes (not findings)

- The ticket file in the diff says `Status: in-progress`. The working tree says `in-review`. This is bookkeeping only.
- The old test "refuses the old value dev" was not carried over. "refuses an unknown value" covers the same path.
