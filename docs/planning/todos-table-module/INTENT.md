# Intent: Todos table module

> Claude wrote this whole file. The feature is Claude's proposal, and the developer chose it.

## Goal (required)
_What is true when this feature ships._

One module answers the question "which todos table does this code use, and is the table in DynamoDB Local or in AWS?". The module reads `DATABASE` (and `TODOS_TABLE` only in the deployed Lambda), and gives each caller the todos table name, a DynamoDB client for that table, and whether an AWS sign-in is needed. The Repository, the dev server, Reset Local Database and Seed Staging use the module. The template for a new Resource in `docs/adding-and-removing-resources.md` shows how to use it. The local todos table's name is a constant in code, not a setting in `.env`.

## Constraints (optional)
_Binding: hard limits and no-go zones. The grilling asks about one only if it is unclear or conflicts with something._

- Keep the behavior of ADR 0008: `DATABASE=staging` or `DATABASE=prod` chooses the AWS table.
- The root `.env` and `.env.example` have no `TODOS_TABLE`. The developer's local table, `tdl-dev-todos`, is named by a constant in code, because no developer has a reason to change it (the developer's decision, 2026-12-06).
- Keep the table names, the dev server's warning for `DATABASE=prod`, and `pnpm invoke`'s refusal of any `DATABASE` other than `local`.
- Keep the deployed Lambda as it is: it gets `TODOS_TABLE` from Terraform and no `DATABASE`, and uses the SDK's default client settings.
- Reset Local Database never reaches AWS, and Seed Staging never reaches DynamoDB Local.
- Don't change the Terraform configurations in `infra/`.
- Keep `docs/architecture-review/progress.md` current: when this feature changes what a candidate of the review needs, or ships, record it there, in the same commit (the developer's decision, 2026-12-06).

## Technical notes (optional)
_Binding: techniques and libraries already chosen. The grilling asks about one only if it is unclear or conflicts with something._

## References (optional)
_Pointers, not rules. Designs, docs, links and examples to read first._

- The architecture review of 2026-12-04, candidate 1, rated "Strong" and named the top recommendation: `docs/architecture-review/architecture-review-2026-12-04.html`; its progress record is `docs/architecture-review/progress.md`.
- `docs/adr/0008-database-chooses-the-aws-table.md`
- `api/src/database/todos-table-name.ts`, `api/src/database/dynamodb-client-config.ts`, `api/dev/dev-database.ts`
- `api/src/resources/todos/todos-repository.ts`, `api/dev/server.ts`, `api/dev/reset-local-db.ts`, `api/dev/seed-staging.ts`
- `docs/adding-and-removing-resources.md`, section 2

## Brain dump (optional, encouraged)
_Free-form. The grilling interprets it. Nothing here is a requirement until a round confirms it._

No single module answers the question today. Each caller puts the answer together itself:

- Three small modules each check `"local"`, `"staging"` and `"prod"`. `todos-table-name.ts` gives the table name. `dynamodb-client-config.ts` gives the client's settings. `dev-database.ts` checks `DATABASE` for the dev server, and says whether an AWS sign-in is needed.
- The Repository reads `DATABASE` and `TODOS_TABLE` from `process.env` when it is imported, and combines two of the modules itself. A test can't give the Repository a different table, so every Route Handler test mocks the whole Repository.
- Seed Staging hard-codes `tdl-staging-todos` in its code and its messages, so it repeats the table name from `todos-table-name.ts`.
- Reset Local Database reads `TODOS_TABLE` itself, with its own copy of the error message.
- The dev server's sign-in check at startup uses `new DynamoDBClient()`, not the client settings for `DATABASE`.
- The template for a new Resource reads a table name from an environment variable and uses `new DynamoDBClient()`. A Resource built from the template doesn't follow ADR 0008.

The local table as a constant: the e2e run uses its own local table, `tdl-e2e-todos`, because it deletes every Todo in its table before each test. Today `e2e/playwright.config.ts` chooses that table with `TODOS_TABLE`, so the e2e run needs another way to choose it, for example `DATABASE=e2e`. `pnpm db:reset` and `pnpm invoke` also read `TODOS_TABLE` from `.env` today. ADR 0008 may need an update.

The review named this candidate first, because two other candidates build on it. Candidate 3 (one local auth adapter that refuses the e2e user with an AWS table) needs one answer to "is this table in AWS?". Candidate 4 (Repository tests against DynamoDB Local) needs a Repository that receives its table.
