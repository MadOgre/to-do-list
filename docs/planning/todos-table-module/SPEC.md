# Spec: Todos table module

## Scope

**Outcome:** A developer finds the answer to "which todos table does this code use, and is the table in DynamoDB Local or in AWS?" in one module. The Repository, the dev server, Reset Local Database and Seed Staging all take the table name, the DynamoDB client and the AWS sign-in need from that module. Nobody sets the local table's name in `.env`.

**Smallest useful version:** five items.

1. One new module has a database part and a table name for each Resource. The module replaces the three old places that check `DATABASE`: the todos table name, the DynamoDB client settings, and the dev server's `DATABASE` checks. The module gives the table name, a DynamoDB client, and whether an AWS sign-in is needed.
2. The four callers use the module. They are the Repository, the dev server's sign-in check at startup, Reset Local Database, and Seed Staging (in its code and its messages).
3. `TODOS_TABLE` leaves `.env.example`. The local table `tdl-dev-todos` becomes a constant in code. The e2e run chooses `tdl-e2e-todos` with `DATABASE=e2e`.
4. The template for a new Resource, sections 2 and 7 of the guide to adding a resource, uses the module's pattern. So a new Resource follows ADR 0008.
5. The docs follow. ADR 0008 and ADR 0003 get update notes that point to ADR 0018. The API's code map, the structure file, the local development guide, the e2e code map and the architecture review's progress record say the new truth. The comment in the CI workflow's e2e job says the new truth too.

**Out of scope:**

- The Repository receives its table as a parameter. The Repository keeps asking the module at import time. Candidate 4 of the architecture review of 2026-12-04 makes that change.
- New Repository tests against DynamoDB Local (candidate 4 of the same review). The Route Handler tests keep `vi.mock` of the whole Repository.
- The local auth adapter (candidate 3 of the same review). `DEV_AUTH` stays a separate check in the dev server's auth file.
- One module for every Resource's table. The module answers only for the todos table, and no shared code serves two Resources yet. Only the database part is shared.
- A change to Terraform, to the Lambda's environment, or to the table names.

## Behavior

The developer accepted all fourteen rules. Each scenario table below covers the rules in its heading.

1. `DATABASE=local` gives DynamoDB Local on `http://localhost:8000` with fake credentials, the table `tdl-dev-todos`, and no AWS sign-in. Why: local work needs no AWS account (ADR 0002).
2. `DATABASE=e2e` gives DynamoDB Local, the table `tdl-e2e-todos`, and no AWS sign-in. Why: the e2e run never touches the developer's Todos.
3. `DATABASE=staging` gives the real DynamoDB in `us-east-1`, the table `tdl-staging-todos`, and an AWS sign-in. Why: ADR 0008.
4. `DATABASE=prod` gives the real DynamoDB in `us-east-1`, the table `tdl-prod-todos`, and an AWS sign-in. Why: ADR 0008.
5. No `DATABASE` gives the deployed database: the table that `TODOS_TABLE` names, and the SDK's default client settings. Why: the deployed Lambda stays as it is.
6. No `DATABASE` and no `TODOS_TABLE`, or an unknown `DATABASE`, stops the caller with `DATABASE must be local, e2e, staging or prod (see .env.example)`. Why: the message names the setting that the developer must fix.
7. When `DATABASE` is set, a `TODOS_TABLE` is ignored. Why: ADR 0008, and the developers' old `.env` files still have `TODOS_TABLE`.
8. The dev server accepts `local`, `e2e`, `staging` and `prod`, and refuses the deployed database with the rule 6 message. Why: nobody reaches AWS without meaning to.
9. The dev server checks the AWS sign-in at startup only for `staging` and `prod`, with the module's client. Why: the check then uses the same settings as the requests.
10. `pnpm invoke` accepts only `local`, and refuses `e2e` with today's message, `pnpm invoke runs only with DATABASE=local (see .env.example)`. Why: `INTENT.md`'s Constraints.
11. Reset Local Database resets `tdl-dev-todos` for `local`, `staging` and `prod`, and `tdl-e2e-todos` for `e2e`, always in DynamoDB Local. A missing or unknown `DATABASE` stops the reset with the rule 6 message before DynamoDB Local starts. Why: round 3, Q1.
12. Seed Staging always uses the `staging` database, whatever `.env` says, and its messages name the table that the module gives. Why: Seed Staging never reaches DynamoDB Local, and the table name lives in one place.
13. The e2e run sets `DATABASE=e2e` and no `TODOS_TABLE`. `pnpm dev:offline` keeps `DATABASE=local`. Why: round 2, Q1, and invariant 8.
14. An articles Resource built from the template uses `tdl-dev-articles`, `tdl-e2e-articles`, `tdl-staging-articles` or `tdl-prod-articles`, and `ARTICLES_TABLE` for the deployed database. Why: round 2, Q3.

"Round N" means `questions-round-0N.md` in this folder. "Invariant 8" means item 8 under `## Invariants` below.

### Rules 1 to 7: the module gives the right database for each environment

The module answers one question for many inputs, and a wrong answer sends a write to the wrong table. "Not set" means absent from the environment. "Empty" means the line `DATABASE=` in `.env`. An empty `DATABASE` is an unknown value, not a missing one. Only an absent `DATABASE` means the deployed database. For the deployed database, an empty `TODOS_TABLE` counts as missing, as today.

| Scenario | Given | Then |
| --- | --- | --- |
| Local | `DATABASE=local`, `TODOS_TABLE` not set | table `tdl-dev-todos`, endpoint `http://localhost:8000`, region `local`, no AWS sign-in |
| E2e | `DATABASE=e2e`, `TODOS_TABLE` not set | table `tdl-e2e-todos`, endpoint `http://localhost:8000`, region `local`, no AWS sign-in |
| Staging | `DATABASE=staging` | table `tdl-staging-todos`, region `us-east-1`, no endpoint, AWS sign-in needed |
| Prod | `DATABASE=prod` | table `tdl-prod-todos`, region `us-east-1`, no endpoint, AWS sign-in needed |
| Deployed | `DATABASE` not set, `TODOS_TABLE=tdl-staging-todos` | table `tdl-staging-todos`, no region, no endpoint and no credentials set (the SDK's defaults) |
| Nothing set | `DATABASE` and `TODOS_TABLE` not set | stops with `DATABASE must be local, e2e, staging or prod (see .env.example)` |
| Old name | `DATABASE=dev` | stops with the same message |
| Wrong case | `DATABASE=Local` | stops with the same message |
| Empty DATABASE | `DATABASE` empty, `TODOS_TABLE=tdl-dev-todos` | stops with the same message: an empty value is unknown, not missing. Only an absent `DATABASE` means the deployed database |
| Leftover TODOS_TABLE, AWS | `DATABASE=staging`, `TODOS_TABLE=tdl-prod-todos` | table `tdl-staging-todos` |
| Leftover TODOS_TABLE, local | `DATABASE=local`, `TODOS_TABLE=tdl-e2e-todos` | table `tdl-dev-todos` |

Also checked, nothing to decide: duplicates and concurrency (the module stores nothing), time (the module reads no clock), sensitive data (the messages name only settings and table names).

### Rules 8 to 10: the dev server and pnpm invoke accept only their own databases

The dev server and `pnpm invoke` are the places where a developer reaches a database by hand.

| Scenario | Given | Then |
| --- | --- | --- |
| Dev server, e2e | `pnpm dev` with `DATABASE=e2e` | the server starts, the todos routes use `tdl-e2e-todos` in DynamoDB Local, no sign-in check runs |
| Dev server, old `.env` with no DATABASE | `pnpm dev` with `DATABASE` not set, `TODOS_TABLE=tdl-dev-todos` | the server stops at startup with `DATABASE must be local, e2e, staging or prod (see .env.example)` |
| Dev server, prod | `pnpm dev` with `DATABASE=prod`, signed in to AWS | the server prints `DATABASE=prod: the todos routes read and change Production's real data.` and starts |
| Dev server, staging, not signed in | `pnpm dev` with `DATABASE=staging`, no AWS sign-in | the server prints the "Not logged in to AWS" message and keeps running |
| Dev server, local, not signed in | `pnpm dev` with `DATABASE=local`, no AWS sign-in | no sign-in message, and the server starts |
| Invoke, e2e | `pnpm invoke …` with `DATABASE=e2e` | stops with `pnpm invoke runs only with DATABASE=local (see .env.example)`, before it runs the function |
| Invoke, local | `pnpm invoke dev/sample-events/todos/list-todos.json` with `DATABASE=local` | runs the function against `tdl-dev-todos` in DynamoDB Local |

`pnpm invoke` refuses every `DATABASE` other than `local`, also a missing one, with the invoke message. The check runs before `pnpm invoke` loads the built function.

Also checked, nothing to decide: a sign-in that ends while the server runs (invariant 4 keeps today's message), the `DEV_AUTH` pairs (out of scope, candidate 3).

### Rule 11: Reset Local Database always resets a local table

The reset deletes a table, so the reset must always delete the right local one.

| Scenario | Given | Then |
| --- | --- | --- |
| Local | `pnpm db:reset` with `DATABASE=local` | prints `Reset tdl-dev-todos: 6 Todos written.` |
| E2e | `pnpm db:reset` with `DATABASE=e2e` | prints `Reset tdl-e2e-todos: 6 Todos written.` |
| Staging in `.env` | `pnpm db:reset` with `DATABASE=staging`, no AWS sign-in | prints `Reset tdl-dev-todos: 6 Todos written.`, and nothing reaches AWS |
| No DATABASE | `pnpm db:reset` with `DATABASE` not set, DynamoDB Local not running | stops with `DATABASE must be local, e2e, staging or prod (see .env.example)`, and DynamoDB Local doesn't start |
| Both missing | `pnpm db:reset` with `DATABASE` and `SEED_OWNER_ID` not set | stops with the `SEED_OWNER_ID` message first, as today, and DynamoDB Local doesn't start |

The `SEED_OWNER_ID` check stays first. The `DATABASE` check runs after the `SEED_OWNER_ID` check, and both checks run before DynamoDB Local starts. The `SEED_OWNER_ID` message is `SEED_OWNER_ID must be set in the root .env (see .env.example)`.

A missing `DATABASE` stops the reset also when `TODOS_TABLE` is set. The reset never resets the table that `TODOS_TABLE` names.

Also checked, nothing to decide: DynamoDB Local already running or not (invariant 6 keeps today's behavior), the reset run twice (the reset deletes and creates the table each time, as today).

### Rules 12 to 14: Seed Staging, the e2e run, pnpm dev:offline and the template each have one fixed place

Each of these callers has one fixed place, whatever `.env` says.

Node loads the root `.env` with `--env-file`, and a variable that the process already has wins over the file. So the `DATABASE` that the e2e config or `pnpm dev:offline` sets wins over `DATABASE` in `.env`. This feature doesn't change how the scripts load `.env`.

| Scenario | Given | Then |
| --- | --- | --- |
| Seed Staging, local in `.env` | `pnpm seed:staging` with `DATABASE=local` | uses `tdl-staging-todos` in `us-east-1`. The warning still reads `… in the AWS table tdl-staging-todos, then writes the 6 Demo Todos under …` |
| E2e run | `pnpm test:e2e` | the reset and the dev server use `tdl-e2e-todos`. `tdl-dev-todos` doesn't change |
| Offline, staging in `.env` | `pnpm dev:offline` with `DATABASE=staging` in `.env` | the todos routes use `tdl-dev-todos` in DynamoDB Local |
| Template, local | an articles Resource built from the template, `DATABASE=local` | table `tdl-dev-articles` in DynamoDB Local |
| Template, deployed | the same Resource, `DATABASE` not set, `ARTICLES_TABLE=tdl-prod-articles` | table `tdl-prod-articles`, the SDK's defaults |

### Verified another way

- **Template, local** and **Template, deployed**: the template's code lives in a Markdown file, so no automated test runs it. The code review verifies both scenarios, and checks the template against the todos table name file next to the Repository.
- **E2e run**: `pnpm test:e2e` verifies the scenario itself, because the run uses `DATABASE=e2e`.
- **Dev server, e2e**, **Dev server, prod**, **Dev server, staging, not signed in**, **Dev server, local, not signed in**, **Invoke, local** and **Offline, staging in `.env`**, and rule 9's use of the module's client in the dev server's sign-in check. This behavior is in the scripts' top-level code, which no unit test reaches. The code review and a manual check at the end of the feature verify these items. The manual check is a numbered checklist. The code review sees rule 9's client. The manual check sees the printed messages and the tables.

### Guarantees

- **The deployed Lambda always has `TODOS_TABLE` and never `DATABASE`.** Ensured by: the app module's Terraform sets `TODOS_TABLE` and no `DATABASE` for the Lambda, and this feature changes no Terraform. If broken: trusted, no handling. The Lambda stops at its first request with the rule 6 message, and the log shows it.

## Invariants

The developer accepted all ten items.

1. The dev server stops at startup when `DATABASE` is missing or unknown, before it serves a request (`api/dev/dev-database.ts`, `devDatabase`).
2. DynamoDB Local is at `http://localhost:8000`, with the fake region `local` and the fake credentials `local`/`local`. So `DATABASE=local` never needs an AWS sign-in (`api/src/database/dynamodb-client-config.ts`).
3. `DATABASE=staging` and `DATABASE=prod` use the region `us-east-1` (`dynamodb-client-config.ts`).
4. The dev server prints its "Not logged in to AWS" message at startup and on a sign-in error during a request, only when the table is in AWS. The server keeps running (`api/dev/server.ts`).
5. Seed Staging keeps its order and its words: the `SEED_OWNER_ID` check, then the sign-in and table check, then the warning, then exactly `yes`. Its messages keep naming `tdl-staging-todos` (`api/dev/seed-staging.ts`).
6. Reset Local Database starts DynamoDB Local when nothing answers on port 8000, and stops it at the end, also after a failure (`api/dev/reset-local-db.ts`, `resetLocalDb`).
7. The e2e run uses its own table, `tdl-e2e-todos`, and never touches `tdl-dev-todos` or AWS (`e2e/playwright.config.ts`, ADR 0003).
8. `pnpm dev:offline` always uses DynamoDB Local, whatever `.env` says (`package.json`, script `dev:offline`). *2026-12-08: the script was removed, so this invariant no longer applies.*
9. The Repository's exported functions keep their names, parameters and results, so the Route Handlers and their tests don't change (`api/src/resources/todos/todos-repository.ts`).
10. CI's e2e job keeps working with `cp .env.example .env` and no other setup (`.github/workflows/pr-checks.yml`, job `e2e`).

Invariant 1 keeps the stop. The stop's message gains `e2e`, as rule 6 says. As today, the dev server doesn't catch the error. The error comes from the Repository's import or from the dev server's own check. Node prints the error with the rule 6 message, and nodemon waits until a watched file, such as `.env`, changes.

Constraints from `INTENT.md`:

- Keep the behavior of ADR 0008: `DATABASE=staging` or `DATABASE=prod` chooses the AWS table.
- The root `.env` and `.env.example` have no `TODOS_TABLE`. The developer's local table, `tdl-dev-todos`, is named by a constant in code, because no developer has a reason to change it (the developer's decision, 2026-12-06).
- Keep the table names, the dev server's warning for `DATABASE=prod`, and `pnpm invoke`'s refusal of any `DATABASE` other than `local`.
- Keep the deployed Lambda as it is: it gets `TODOS_TABLE` from Terraform and no `DATABASE`, and uses the SDK's default client settings.
- Reset Local Database never reaches AWS, and Seed Staging never reaches DynamoDB Local.
- Don't change the Terraform configurations in `infra/`.
- Keep `docs/architecture-review/progress.md` current: when this feature changes what a candidate of the review needs, or ships, record it there, in the same commit (the developer's decision, 2026-12-06).

## Implementation Decisions

- **The database part and the table name for each Resource.** The database part answers "which database, which client, is a sign-in needed", and names no Resource. Each Resource's table name comes from the pattern `tdl-<name>-<resource>`. The name is `dev` for `local`, and `e2e`, `staging` or `prod` for the others. For the deployed database, the name comes from the Resource's own variable (`TODOS_TABLE`, `ARTICLES_TABLE`). Reason: the rule of ADR 0008 lives in one place for every Resource.
- **The databases.** The module names each database: `local`, `e2e`, `staging`, `prod`, and the deployed database. The deployed database is the Lambda's case: no `DATABASE`, and the table from `TODOS_TABLE`, which Terraform sets. `DATABASE=e2e` is new, and chooses DynamoDB Local with `tdl-e2e-todos`. Reason: one setting chooses the table everywhere, as ADR 0008 wants.
- **Two steps: read the environment, then give the table, the client and the sign-in need.**
  1. The first function reads the environment and returns the database. A `DATABASE` value gives that database, and an unknown value is an error. No `DATABASE` gives the deployed database. The first function checks nothing else.
  2. The second step takes a database and returns the table name, a DynamoDB client and whether an AWS sign-in is needed.
  3. The Repository calls both steps with `process.env`. The dev server calls the first function and refuses the deployed database. Seed Staging calls only the second step, with `staging`.

  Reason: Reset Local Database and Seed Staging can ask for their own fixed place, and tests need no change to `process.env`.
- **The table name checks the Resource's variable.** For the deployed database, the todos table name checks `TODOS_TABLE`. When `TODOS_TABLE` is missing, the todos table name throws `DATABASE must be local, e2e, staging or prod (see .env.example)`. The template's articles table name does the same with `ARTICLES_TABLE`. Reason: the database part names no Resource, so the database part can't know which variable a Resource uses.
- **One message when `DATABASE` and `TODOS_TABLE` are both missing.** The dev server imports the Repository before its own `DATABASE` check runs. So the Repository's call to the module fails first. With one message for both cases, the developer reads the message about `DATABASE`. Reason: the `TODOS_TABLE` message would point the developer at a setting that `.env.example` no longer has.
- **Reset Local Database takes its table from `DATABASE`.** The reset reads `DATABASE` through the module's first function. `local` resets `tdl-dev-todos`, and `e2e` resets `tdl-e2e-todos`. `staging` and `prod` reset `tdl-dev-todos`, as today. A missing or unknown `DATABASE` stops the reset with the dev server's message, before DynamoDB Local starts. The reset always uses DynamoDB Local. Reason: a developer who works against Staging can still reset the local table, and the reset never reaches AWS.
- **The e2e config.** The e2e config sets `DATABASE: "e2e"` and no `TODOS_TABLE`. `pnpm invoke` still accepts only `local`.
- **The template.** The template's articles Repository asks the database part for the client, and builds its table name the same way as the todos table name. Sections 2 and 7 of the guide to adding a resource change. Reason: the first new Resource would otherwise copy a template that breaks ADR 0008.
- **The glossary term "Database".** `GLOSSARY.md` already has the term, in the "Environments" section. Use "Database" for the set of tables that the API reads and writes. "Environment" means only a copy of the app in AWS.
- **ADRs.** ADR 0018 records "The local table names are constants, and `DATABASE=e2e` chooses the e2e table". The design changes ADR 0008, where `TODOS_TABLE` chose among DynamoDB Local's tables. The design also changes ADR 0003, where the e2e run set `TODOS_TABLE=tdl-e2e-todos`. ADR 0008 and ADR 0003 each get an update note that points to ADR 0018.
- **The docs.** Five docs say the new truth. They are the API's code map, the structure file, the local development guide, the e2e code map and the architecture review's progress record. The local development guide says that a leftover `TODOS_TABLE` is no longer used and can be deleted. The e2e job's comment in the CI workflow says that the e2e run sets `DATABASE=e2e` and no table. Only the comment changes, not the job's steps.

Starting points: verify before trusting.

- `api/src/database/` (`todos-table-name.ts` and `dynamodb-client-config.ts` go)
- `api/src/resources/todos/todos-repository.ts`
- `api/dev/dev-database.ts` (goes), `api/dev/server.ts`, `api/dev/invoke.ts`, `api/dev/reset-local-db.ts`, `api/dev/seed-staging.ts`
- `api/tests/database/` (the tests of the three old files go)
- `e2e/playwright.config.ts`
- `.env.example`
- `docs/adding-and-removing-resources.md` (sections 2 and 7)
- `docs/adr/0003-e2e-tests-against-the-real-api.md`, `docs/adr/0008-database-chooses-the-aws-table.md`
- `api/CLAUDE.md`, `e2e/CLAUDE.md`, `docs/structure.md`, `docs/local-development.md`, `docs/architecture-review/progress.md`
- `.github/workflows/pr-checks.yml` (the comment in the `e2e` job only)

## Testing Decisions

The developer accepted three seams:

1. **The module's exported functions:** the first function, which reads the environment, the database part's client, and the todos table name. This seam tests rules 1 to 7, and the client half of rule 9. This seam is the highest one that can see the table name, the endpoint, the region and the sign-in need without DynamoDB. The Repository hides all four values.
2. **The dev scripts' exported functions, as today.** Each `DATABASE` check of a script stays a small exported function that takes the environment. The checks are the dev server's refusal of the deployed database, the `pnpm invoke` check, and the reset's table choice. Seed Staging and the reset's table function keep the dependencies that they take as parameters. This seam tests rules 8, 10, 11 and 12. A unit test can't reach a higher seam without a start of the server, Java or AWS.
3. **`pnpm test:e2e`**, which exists today. This seam tests rule 13 and the "E2e run" scenario.

Rule 14 has no seam. The code review checks the template, as "Verified another way" says. Six scenarios and rule 9's client are outside the seams too. "Verified another way" says how the code review and the manual check cover them.

- A good test checks external behavior only. The test drives a scenario's Given through the seam, and checks its Then as literal values.
- Fit the testing to the feature: unit tests at seams 1 and 2, and no new browser test. `pnpm test:e2e` runs as it does today.
- Similar existing tests: the tests of the dev server's `DATABASE` check and the invoke check, and of the client settings. Also the tests of the todos table name, of Reset Local Database and of Seed Staging. All of them are in the API's tests, in the `database` folder.

## Builder's Discretion

The developer kept all eight values.

- **Files:** the database part in `api/src/database/database.ts`. The todos table name in `api/src/resources/todos/todos-table.ts`, next to the Repository, so that the template's `articles-table.ts` sits next to its own Repository. The three old files go, with their tests.
- **Names:** `readDatabase(env)` reads the environment. `databaseClient(database)` gives the client and whether an AWS sign-in is needed. `todosTable(database)` gives the table name, the client and the sign-in need together.
- **The database's type:** the string union `"local" | "e2e" | "staging" | "prod" | "deployed"`.
- **The client:** a `DynamoDBClient`, new at each call. A caller that needs a document client wraps it with `DynamoDBDocumentClient.from`, as the callers do today.
- **The table names:** built from the pattern `tdl-<name>-<resource>`, not listed one by one.
- **`.env.example`:** the `DATABASE` comment gets one line for `e2e`, which says that `pnpm test:e2e` sets it.
- **A leftover `TODOS_TABLE` in an old `.env`:** no warning in code. `docs/local-development.md` says that the setting is no longer used and can be deleted.
- **Tests:** unit tests for the new files in `api/tests/`, with the same folders as `api/src/`, one test for each rule that the files decide.

Everything else, the builder decides alone.

## Rejected Alternatives

- **Keep `TODOS_TABLE` as a local-only override:** rejected because the Goal says that only the deployed Lambda reads `TODOS_TABLE`.
- **A new variable such as `LOCAL_TABLE`:** rejected because two settings would again choose one table, which ADR 0008 rejected.
- **The module reads `process.env` once at import and exports the answer:** rejected because Reset Local Database and Seed Staging can't then ask for their own place.
- **One todos-only module that the template copies:** rejected because each Resource would get its own copy of the `DATABASE` rule.
- **Build the Repository's table at the first request:** rejected because round 1 left the Repository's shape to candidate 4.
- **Keep the `TODOS_TABLE` message:** rejected because the message points at the wrong setting.
- **Stop the reset for `staging` and `prod`:** rejected because the developer must then change `.env` to reset the local table.
- **A command-line argument for the reset:** rejected because the table then has two ways to be chosen.

## Open Questions

None.
