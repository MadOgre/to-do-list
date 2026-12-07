# Spec review: ticket 01, the module

Scope: commit ec3dd78 against base 6155382. Contract: `tickets/01-the-module.md`. Rulings: none.

## Summary

The diff builds what the ticket asks for. `readDatabase`, `databaseClient` and `todosTable` match the spec's Builder's Discretion: the files, the names, the union type, and a new `DynamoDBClient` at each call. The ticket lets the builder add the `env` parameter to `todosTable`. The diff keeps the one message, ignores a leftover `TODOS_TABLE` when `DATABASE` is set, treats an empty `DATABASE` as unknown, and treats an empty `TODOS_TABLE` as missing for `deployed`. It changes no caller, no Terraform and no table name. The diff has no scope creep. No test is tautological: each test checks literal values.

I opened all eleven ticked scenario tests and the empty-`TODOS_TABLE` test. Each test sets up its Given through seam 1 (`readDatabase` + `todosTable`, the same path the Repository will use), and each test checks its Then as literal values. One gap follows.

## Findings

### F1: partial, new, no severity class

Ticket, `## Seam under test`: "The tests also check the client half of rule 9: the client's endpoint, region and credentials for each database." Ticket, `## Do not`, invariant 2: "with the fake region `local` and the fake credentials `local`/`local`."

`api/tests/resources/todos/todos-table.test.ts:135-151`: the `local` and `e2e` tests check the endpoint and the region, but not the credentials. A change of `accessKeyId`/`secretAccessKey` in `api/src/database/database.ts:56` passes every test. The staging and prod tests (`:153-169`) don't check credentials either. That is acceptable for staging and prod, because those databases use the SDK's credential chain on purpose. The deployed test (`:171-183`) does check credentials. The code is correct today. The gap is only in the tests: a seam requirement that the ticket names is only partly tested.

Suggested check: `expect(await table.client.config.credentials()).toMatchObject({ accessKeyId: "local", secretAccessKey: "local" })` in the local and e2e tests.

## Not findings

- `todosTable(database, env)` differs from the spec's `todosTable(database)`. The ticket explicitly lets the builder choose this.
- The `deployed` client returns `needsAwsSignIn: false`. No rule states this value. It is consistent with rule 9, which checks the sign-in only for staging and prod.
- The docs items in the spec (ADR notes, the local development guide, the progress record, `.env.example`) belong to later tickets. Ticket 01 asks only for the structure file and the API code map, and the diff updates both.
