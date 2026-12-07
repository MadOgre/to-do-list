# Correctness review: refactor/todos-table-module (whole branch)

Base: 615538277552cce0242d6e52298efdb366a94afc. Rulings read: `docs/planning/todos-table-module/rulings.md`.

## Result

No findings. I found no failure path that I can trigger from the code.

## What I traced

- **`readDatabase` (`api/src/database/database.ts`).** An absent `DATABASE` gives `deployed`. An empty value (`DATABASE=`) and any unknown value throw `UNKNOWN_DATABASE_MESSAGE`. No other value reaches `databaseClient` or `todosTable`.
- **`todosTable` (`api/src/resources/todos/todos-table.ts`).** For `deployed`, a missing or empty `TODOS_TABLE` throws. Otherwise the name comes from a fixed set (`tdl-dev-todos`, `tdl-e2e-todos`, `tdl-staging-todos`, `tdl-prod-todos`), so a leftover `TODOS_TABLE` can't choose a table while `DATABASE` is set.
- **Deployed Lambda.** `infra/modules/app/main.tf` sets `TODOS_TABLE` and no `DATABASE`. The Repository then gets `deployed`, the Terraform table name and `new DynamoDBClient()`, which matches the old `dynamoDbClientConfig(undefined)` (`{}`).
- **Repository import order in the dev server.** `server.ts` imports `handler`, and the import runs the Repository's top-level `todosTable(readDatabase(process.env), ...)` before `serverDatabase` runs. With an unknown or empty `DATABASE`, the Repository throws the same message first. With an old `.env` that has no `DATABASE` but has `TODOS_TABLE`, the Repository builds a client and sends no request, and then `serverDatabase` stops the server. In both cases nothing reaches AWS.
- **e2e run.** `playwright.config.ts` sets `DATABASE=e2e` in the `webServer` env. The scripts load the root `.env` with `node --env-file`, which doesn't replace a variable that is already set. As a result, `pnpm db:reset` resets `tdl-e2e-todos`, and the API reads and writes the same table. CI copies `.env.example`, which has `DATABASE=local` and no `TODOS_TABLE`, and the shell's `e2e` wins. `scripts/check-dev-start.js` passes the developer's own env, as it did before.
- **Reset Local Database.** `resetTable` checks `SEED_OWNER_ID` first, then refuses `deployed`, then maps `e2e` to `tdl-e2e-todos` and `local`, `staging` and `prod` to `tdl-dev-todos`. Its client is always the DynamoDB Local client, so the reset can't reach AWS. Creating the client sends no request, so `resetTable` runs safely before DynamoDB Local starts.
- **Seed Staging.** `seedStagingTable` always asks for `staging`, so `.env` can't change the table or the client (us-east-1). `checkLoginAndTable`, `deleteSeedOwnersTodos` and `writeTodosSeed` all get the same `table.name`. The order is the same as before: `SEED_OWNER_ID`, then sign-in and table, then the warning, then the `yes`.
- **`pnpm invoke`.** `checkInvokeDatabase(process.env)` accepts only `local`, the same rule as before. Then the bundle's Repository uses `tdl-dev-todos` in DynamoDB Local.
- **Dev server sign-in check.** The check now uses the `databaseClient` client (us-east-1) in place of a default client. It only loads credentials, and the result decides only which message the server prints.
- **Removed modules.** No code outside `docs/` still imports `dynamodb-client-config.ts`, `todos-table-name.ts` or `dev-database.ts`. `.github/`, `bin/`, `scripts/` and the `package.json` files don't name `TODOS_TABLE`.
- **Resource template (`docs/adding-and-removing-resources.md`).** `articlesTable` copies `todosTable` exactly, and the template's Repository uses it the same way. A new Resource gets the same behavior.

## Not findings

- If a developer sets `DATABASE=e2e` in the root `.env` and runs `pnpm dev` without `pnpm db:reset`, every todos route answers 500, because `tdl-e2e-todos` doesn't exist. `.env.example` says not to set `e2e` there, and the spec gives `e2e` to the e2e run only.
- If `DATABASE` is `staging` or `prod`, the reset resets `tdl-dev-todos`. The spec, `api/CLAUDE.md` and the code comment all decide this on purpose.
