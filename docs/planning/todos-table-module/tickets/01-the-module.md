# 01 - The module gives the table, the client and the sign-in need for each database

**Status:** done
**Blocked by:** None
**Model:** opus
**Skills:** `tdd` for the test-first loop at the module's exported functions
**Pattern:** `api/src/database/dynamodb-client-config.ts` and `api/src/database/todos-table-name.ts`: copy the local endpoint, the fake region and credentials, the `us-east-1` region, the fixed AWS table names and the short "why" comments. Don't copy the old signatures that take raw strings, the old error message, or the rule that `TODOS_TABLE` chooses among DynamoDB Local's tables. Tests: `api/tests/database/dynamodb-client-config.test.ts` and `api/tests/database/todos-table-name.test.ts`: copy the style of one `it` for each case with literal values. Don't copy the folder: the spec puts the new tests in folders that mirror `api/src/`.

## What to build

One module answers "which todos table does this code use, and is the table in DynamoDB Local or in AWS?". The module has two parts.

- The database part names no Resource. Its first function reads the environment and returns the database: `local`, `e2e`, `staging`, `prod`, or the deployed database when `DATABASE` is absent. An unknown or empty `DATABASE` is an error with the rule 6 message. Its second function takes a database and returns a DynamoDB client and whether an AWS sign-in is needed.
- The todos table name takes a database and gives the table name, the client and the sign-in need together. The name follows the pattern `tdl-<name>-<resource>`, where the name is `dev` for `local`. For the deployed database, the name comes from `TODOS_TABLE`. A missing or empty `TODOS_TABLE` there throws the rule 6 message.

The spec's Builder's Discretion gives the files, the names (`readDatabase`, `databaseClient`, `todosTable`), the type of the database and the shape of the client. The builder chooses whether `todosTable` takes the environment as a parameter.

No caller uses the module in this ticket. The Repository, the dev scripts and the old files stay as they are. Later tickets move the callers and remove the old files.

## Seam under test

Seam 1 of the spec's Testing Decisions: the module's exported functions. The tests also check the client half of rule 9: the client's endpoint, region and credentials for each database.

## Do not

- Don't make the module read `process.env` once at import and export the answer. Reset Local Database and Seed Staging can't then ask for their own place.
- Don't make a todos-only module for the template to copy. The database part serves every Resource.
- Don't keep `TODOS_TABLE` as a local-only override, and don't add a new variable such as `LOCAL_TABLE`.
- Don't keep the `TODOS_TABLE` message. The only message is `DATABASE must be local, e2e, staging or prod (see .env.example)`.
- Invariant 2: DynamoDB Local is at `http://localhost:8000`, with the fake region `local` and the fake credentials `local`/`local`.
- Invariant 3: `DATABASE=staging` and `DATABASE=prod` use the region `us-east-1`.
- Don't change any caller, Terraform, or the table names.

## Testing acceptance criteria

### Rules 1 to 7: the module gives the right database for each environment

- [x] **Local**: given `DATABASE=local`, `TODOS_TABLE` not set; then table `tdl-dev-todos`, endpoint `http://localhost:8000`, region `local`, no AWS sign-in.
  Test: `api/tests/resources/todos/todos-table.test.ts::uses tdl-dev-todos in DynamoDB Local, with no AWS sign-in, for local`
- [x] **E2e**: given `DATABASE=e2e`, `TODOS_TABLE` not set; then table `tdl-e2e-todos`, endpoint `http://localhost:8000`, region `local`, no AWS sign-in.
  Test: `api/tests/resources/todos/todos-table.test.ts::uses tdl-e2e-todos in DynamoDB Local, with no AWS sign-in, for e2e`
- [x] **Staging**: given `DATABASE=staging`; then table `tdl-staging-todos`, region `us-east-1`, no endpoint, AWS sign-in needed.
  Test: `api/tests/resources/todos/todos-table.test.ts::uses tdl-staging-todos in the real DynamoDB in us-east-1, with an AWS sign-in, for staging`
- [x] **Prod**: given `DATABASE=prod`; then table `tdl-prod-todos`, region `us-east-1`, no endpoint, AWS sign-in needed.
  Test: `api/tests/resources/todos/todos-table.test.ts::uses tdl-prod-todos in the real DynamoDB in us-east-1, with an AWS sign-in, for prod`
- [x] **Deployed**: given `DATABASE` not set, `TODOS_TABLE=tdl-staging-todos`; then table `tdl-staging-todos`, no region, no endpoint and no credentials set (the SDK's defaults).
  Test: `api/tests/resources/todos/todos-table.test.ts::uses the table that TODOS_TABLE names, with the SDK's default settings, for the deployed database`
- [x] **Nothing set**: given `DATABASE` and `TODOS_TABLE` not set; then stops with `DATABASE must be local, e2e, staging or prod (see .env.example)`.
  Test: `api/tests/resources/todos/todos-table.test.ts::stops with the DATABASE message when neither DATABASE nor TODOS_TABLE is set`
- [x] **Old name**: given `DATABASE=dev`; then stops with the same message.
  Test: `api/tests/database/database.test.ts::refuses the old name dev`
- [x] **Wrong case**: given `DATABASE=Local`; then stops with the same message.
  Test: `api/tests/database/database.test.ts::refuses a value in the wrong case`
- [x] **Empty DATABASE**: given `DATABASE` empty, `TODOS_TABLE=tdl-dev-todos`; then stops with the same message: an empty value is unknown, not missing. Only an absent `DATABASE` means the deployed database.
  Test: `api/tests/database/database.test.ts::refuses an empty DATABASE as an unknown value, even with a TODOS_TABLE`
- [x] **Leftover TODOS_TABLE, AWS**: given `DATABASE=staging`, `TODOS_TABLE=tdl-prod-todos`; then table `tdl-staging-todos`.
  Test: `api/tests/resources/todos/todos-table.test.ts::ignores a leftover TODOS_TABLE for staging`
- [x] **Leftover TODOS_TABLE, local**: given `DATABASE=local`, `TODOS_TABLE=tdl-e2e-todos`; then table `tdl-dev-todos`.
  Test: `api/tests/resources/todos/todos-table.test.ts::ignores a leftover TODOS_TABLE for local`

## Acceptance criteria

- [x] For the deployed database, an empty `TODOS_TABLE` counts as missing, and gives the rule 6 message.
  Test: `api/tests/resources/todos/todos-table.test.ts::stops with the DATABASE message when TODOS_TABLE is empty for the deployed database`
- [x] The commit checks in the project's verification doc pass: ESLint on the committed files, and the `api` package's type check.
- [x] The structure file and the API's code map list the new files.

## Notes

Base: 015aac9c66bd4593daa2e684588a4383323af8e1

Review (reviews/01/): 1 blocking finding fixed in round one, 2 non-blocking findings recorded, 0 deferred.
- Fixed: F1 (spec). The local and e2e tests didn't check the fake credentials `local`/`local`. Invariant 2 and the seam require that check.
- Non-blocking: S1 (standards, judgment). The client settings and the table names duplicate the old files. Ticket 02 or a later ticket removes the old files, and the duplication goes away with them.
- Non-blocking: S2 (standards, judgment). `todosTable` branches on the Database value more than once. The function is small, so the code stays as it is.

For the next builders:
- `todosTable(database, env)` takes the environment as a parameter. The Repository calls `todosTable(readDatabase(process.env), process.env)`. Seed Staging can call `todosTable("staging", process.env)`.
- The sign-in need is `false` for the deployed database. Rule 9 checks the sign-in only for staging and prod.
- The Repository already has a local variable named `todosTable` (the DynamoDB Toolbox `Table`). Rename one of the two when the Repository imports the function.
- A caller that needs a document client wraps the client: `DynamoDBDocumentClient.from(table.client)`.
- `database.ts` exports `UNKNOWN_DATABASE_MESSAGE`. The template can reuse it for a missing `ARTICLES_TABLE`.
- The old files `dynamodb-client-config.ts` and `todos-table-name.ts`, and their tests, still exist. Their entries in `docs/structure.md` and `api/CLAUDE.md` still exist too.
