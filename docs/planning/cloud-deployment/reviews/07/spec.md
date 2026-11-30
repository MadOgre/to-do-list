# Spec review: ticket 07, Seed Staging

Diff: commit 5ac01f7 against base 8260c72. The ticket's base is 58db9f2, and the diff holds only 5ac01f7. No ruling applies to ticket 07.

The script, the root and API commands, the order of the steps, the messages, the exit codes, the paginated scan, the shared `writeTodosSeed`, the `import.meta.main` guard and the three docs all match the ticket. The script names `tdl-staging-todos` and uses `dynamoDbClientConfig("staging")`. It never reads `TODOS_TABLE`. The scan projects `owner_id, todo_id`, which matches the table's keys in `infra/modules/app/dynamodb.tf:4-5`. The tests check literal values. I found no tautological test and no scope creep. The extra test "continues at exactly yes" supports the step-4 rule.

## F1 | partial | new | - | api/tests/database/seed-staging.test.ts:144-153

Criteria: "**Not quite yes**: ... then "Stopped. Nothing changed.", and the table stays as it was." and "**A space after yes**: ... then "Stopped. Nothing changed."".

The tests check only `confirmsSeedStaging(...) toBe(false)`. No test checks the literal "Stopped. Nothing changed.". That string is inline at `api/dev/seed-staging.ts:97`, and the script doesn't export it. A typo in the message passes every test. The rest of the Then ("the table stays as it was") can't be tested at Seam 3. The ticket allows that, but the message can be tested. Fix: export the stop message next to `SEED_STAGING_WARNING` and assert it as a literal, or add both scenarios to the manual check.

## F2 | partial | new | wrong behavior on a reachable input | api/dev/seed-staging.ts:38

Ticket step 1: "If the credentials can't load, or AWS rejects them, it prints "Not logged in to AWS. ...""

`CREDENTIALS_ERROR_NAMES` has `CredentialsProviderError`, `ExpiredTokenException` and `UnrecognizedClientException`. It doesn't have `InvalidSignatureException`, which DynamoDB returns for a bad secret key, or a token-provider error name. In those cases the script prints AWS's own message and still exits with 1, but it doesn't print the ticket's login message. The list is copied from `api/dev/server.ts:37`, so the dev server has the same gap. Confidence is medium: an expired `aws login` session most likely gives `ExpiredTokenException`, which the list covers.

## Not findings

The unticked criteria (the Seam 1 scenarios) belong to the manual check, and the ticket says so.
