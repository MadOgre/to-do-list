# api/: the Lambda API (`@to-do-list/api`)

A routing map for this package. Read a file only when this map points there. For a one-line note on each file, read the `api/` part of `docs/structure.md`.

**Status:** the API has one resource, todos, with all its routes (see `routes.json`). The frontend reads and changes its Todos through these routes.

## Request path

API Gateway HTTP API (`infra/modules/app/`) → `handler` in `src/index.ts`, which is the router in `src/router/router.ts` → the `RouteHandler` for `event.routeKey` → a `Result` (response, outcome, message) → one log line with the outcome.

- `routes.json` is the one route list. `src/router/router.ts` and `src/router/routes.ts` check it at startup, and Terraform makes one API Gateway route from each entry.
- `src/router/handler-registry.ts` exports each route handler under the name that `routes.json` uses. The route handlers are in `src/resources/<resource>/route-handlers/`, one file per route, named after the route handler.
- Locally, `dev/server.ts` (Express) plays API Gateway's part and calls the same `handler`. It listens on the fixed port 3000, reads `DATABASE` from the root `.env`, and stops unless `DATABASE` is `local`, `e2e`, `staging` or `prod` (the check is `serverDatabase` in `dev/server-database.ts`, which refuses the deployed database that `readDatabase` returns for an absent `DATABASE`). With `staging` or `prod`, it checks the AWS sign-in at startup with the client from `databaseClient`, the same settings as the requests. Before each Route Handler, it runs the token step in `dev/dev-auth.ts` (`readToken`): no valid token gives `401` `{"message":"Unauthorized"}`, and a valid one puts its claims in `event.requestContext.authorizer.jwt.claims`. `DEV_AUTH=e2e` (the e2e config only; `devAuth` checks it, and any other value stops the server) makes every request act as `e2e-user`. With `prod`, it warns at each startup that the todos routes change Production's real data.
- `src/database/database.ts` is the new database part, which names no Resource. `readDatabase(env)` returns `local`, `e2e`, `staging`, `prod`, or `deployed` when `DATABASE` is absent, and throws `DATABASE must be local, e2e, staging or prod (see .env.example)` for any other value. `databaseClient(database)` gives a new `DynamoDBClient` and whether an AWS sign-in is needed. `src/resources/todos/todos-table.ts` (`todosTable(database, env)`) gives the todos table's name with them: `tdl-dev-todos` for `local`, `tdl-<database>-todos` for the others, and `TODOS_TABLE` for `deployed`. The dev server uses `readDatabase` and `databaseClient`. No caller uses `todos-table.ts` yet: the old files below still serve the Repository, Reset Local Database and Seed Staging.
- `src/database/dynamodb-client-config.ts` turns `DATABASE` into the DynamoDB client's settings: DynamoDB Local on port 8000 for `local`, the real DynamoDB in `us-east-1` for `staging` and `prod`, and the SDK's defaults for anything else, as in the deployed Lambda, which has no `DATABASE`.
- `src/database/todos-table-name.ts` chooses the todos table: `tdl-staging-todos` for `staging` and `tdl-prod-todos` for `prod`, whatever `TODOS_TABLE` says (ADR 0008), and `TODOS_TABLE` otherwise, as for `local` and the deployed Lambda.
- `pnpm build` writes `dist/index.mjs`. Terraform zips `dist/` and uploads it.
- `pnpm test` runs the unit tests in `tests/` (Vitest, `vitest.config.ts`). `tests/` has the same folders as `src/`. A route handler's test replaces the repository with `vi.mock` and builds its event with `makeEvent` from `tests/fixtures/events.ts`, so no test reaches DynamoDB.

## Where to find

| Task | Go to |
| --- | --- |
| Add or remove a resource (routes, handlers, table, policy, env var, sample events, docs) | `docs/adding-and-removing-resources.md`: it lists every place, with templates |
| The route handler and result types | `src/route-handler-tools/route-handler.ts` |
| The method type, and the startup check of `routes.json` | `src/router/routes.ts` |
| Build a response, or a failed request's whole result | `src/route-handler-tools/responses.ts` |
| Get the request's Owner (the token's `sub`) | `src/route-handler-tools/owner.ts` (`readOwnerId`): every route handler passes it to the repository |
| Read and check a JSON request body | `src/route-handler-tools/json-body.ts` (`readJsonBody`) |
| Outcome codes and the log format | `src/route-handler-tools/outcome-codes.ts` (its error codes come from `common/src/error-body.ts`), `docs/logging.md` |
| The shapes of the request, response and error bodies | `common/src/` (the package `@to-do-list/common`) |
| How the dev server differs from Lambda | `docs/local-development.md` |
| Run the built function with a sample event | `dev/invoke.ts` (`pnpm invoke`, only with `DATABASE=local`, which `dev/invoke-database.ts` (`checkInvokeDatabase`) checks, as the Owner `SEED_OWNER_ID` names, which `dev/invoke-event.ts` (`withOwner`) puts into the event's claims), `dev/sample-events/` |
| Reset the local todos table to the Demo Todos | `dev/reset-local-db.ts` (`pnpm db:reset`), with the Seed in `dev/seeds/todos.ts`, written under `SEED_OWNER_ID` (`dev/seeds/seed-owner.ts`) |
| Replace the staging Todos in AWS with the Demo Todos | `dev/seed-staging.ts` (`pnpm seed:staging`), which writes the Seed with `dev/seeds/write-todos-seed.ts` |
| The dev server's token step and the `DEV_AUTH` check | `dev/dev-auth.ts` (`readToken`, `devAuth`) |
| Recognize a missing or rejected AWS login in the dev tools | `dev/aws-credentials-error.ts` (`isCredentialsError`) |
| Test a route handler | `tests/resources/<resource>/route-handlers/<name>.test.ts`, with `tests/fixtures/events.ts` |
