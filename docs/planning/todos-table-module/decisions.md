# Decisions: todos-table-module

## Scope

### Outcome

- **Question:** Which sentence says what is true when this feature ships?
- **Decision:** A developer finds the answer to "which todos table does this code use, and is the table in DynamoDB Local or in AWS?" in one module. The Repository, the dev server, Reset Local Database and Seed Staging all take the table name, the DynamoDB client and the AWS sign-in need from that module. Nobody sets the local table's name in `.env`.
- **Why:** The outcome from `INTENT.md`'s Goal.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q1

### Smallest useful version

- **Question:** Is the list below the least that delivers the outcome?
- **Decision:** Five items:
  1. One new module in `api/src/database/` has a database part and a table name for each Resource (see "A database part with no Resource in it, and a table name for each Resource"). The module replaces `todos-table-name.ts`, `dynamodb-client-config.ts` and the `DATABASE` checks in `api/dev/dev-database.ts`. The module gives the table name, a DynamoDB client, and whether an AWS sign-in is needed.
  2. The four callers use the module. They are the Repository, the dev server's sign-in check at startup, Reset Local Database, and Seed Staging (in its code and its messages).
  3. `TODOS_TABLE` leaves `.env.example`. The local table `tdl-dev-todos` becomes a constant in code. The e2e run gets another way to choose `tdl-e2e-todos`.
  4. The template for a new Resource in `docs/adding-and-removing-resources.md`, sections 2 and 7, uses the module's pattern, so a new Resource follows ADR 0008.
  5. The docs follow: ADR 0008 gets an update note, and `api/CLAUDE.md`, `docs/structure.md`, `docs/local-development.md`, `e2e/CLAUDE.md` and `docs/architecture-review/progress.md` say the new truth.
- **Why:** The recommended list.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q2

### The CI workflow's comment

- **Question:** Should the builder fix the stale comment in the e2e job of `.github/workflows/pr-checks.yml`?
- **Decision:** Yes, as part of the docs item (item 5 of "Smallest useful version"). The comment says that the e2e run sets its own table and `DATABASE=local`. After this feature, the e2e run sets `DATABASE=e2e` and no table. Only the comment changes, not the job's steps.
- **Why:** Every doc says the new truth, and a wrong comment misleads the next reader.
- **Rejected:** Leave the workflow unchanged.
- **Source:** spec-review round-01, Q3

### Out of scope

- **Question:** Should this feature leave out each item, even though someone could expect it?
- **Decision:** These items stay out of scope:
  - The Repository receives its table as a parameter. The Repository keeps asking the module at import time. Candidate 4 makes the change.
  - New Repository tests against DynamoDB Local (candidate 4). The Route Handler tests keep `vi.mock` of the whole Repository.
  - The local auth adapter (candidate 3). `DEV_AUTH` stays a separate check in `api/dev/dev-auth.ts`.
  - One module for every Resource's table. The module answers only for the todos table, and no shared code serves two Resources yet.
  - A change to Terraform, to the Lambda's environment, or to the table names.
- **Why:** The recommended list.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q3

### Extra rounds

- **Question:** Should the session run the extra rounds as recommended?
- **Decision:** Run the scenarios round. Skip the prior art question.
- **Why:** A wrong table choice sends a write to the wrong table, maybe to Production. No other module in the project chooses a database, so the prior art is the code that this feature replaces.
- **Rejected:** A prior art question, because no other module of the same kind exists.
- **Source:** questions-round-01.md, Q5

## From INTENT.md

### ADR 0008 stays

- **Item:** Keep the behavior of ADR 0008: `DATABASE=staging` or `DATABASE=prod` chooses the AWS table.
- **Kind:** Constraint
- **Source:** INTENT.md, Constraints

### No TODOS_TABLE in the root .env

- **Item:** The root `.env` and `.env.example` have no `TODOS_TABLE`. The developer's local table, `tdl-dev-todos`, is named by a constant in code, because no developer has a reason to change it (the developer's decision, 2026-12-06).
- **Kind:** Constraint
- **Source:** INTENT.md, Constraints

### Names, warning and refusal stay

- **Item:** Keep the table names, the dev server's warning for `DATABASE=prod`, and `pnpm invoke`'s refusal of any `DATABASE` other than `local`.
- **Kind:** Constraint
- **Source:** INTENT.md, Constraints

### The deployed Lambda stays

- **Item:** Keep the deployed Lambda as it is: it gets `TODOS_TABLE` from Terraform and no `DATABASE`, and uses the SDK's default client settings.
- **Kind:** Constraint
- **Source:** INTENT.md, Constraints

### Reset and Seed Staging each reach one place

- **Item:** Reset Local Database never reaches AWS, and Seed Staging never reaches DynamoDB Local.
- **Kind:** Constraint
- **Source:** INTENT.md, Constraints

### No Terraform change

- **Item:** Don't change the Terraform configurations in `infra/`.
- **Kind:** Constraint
- **Source:** INTENT.md, Constraints

### The progress record stays current

- **Item:** Keep `docs/architecture-review/progress.md` current: when this feature changes what a candidate of the review needs, or ships, record it there, in the same commit (the developer's decision, 2026-12-06).
- **Kind:** Constraint
- **Source:** INTENT.md, Constraints

## Invariants

Source: questions-round-01.md, Q4. The developer accepted all ten items.

1. The dev server stops at startup when `DATABASE` is missing or unknown, before it serves a request (`api/dev/dev-database.ts`, `devDatabase`).
2. DynamoDB Local is at `http://localhost:8000`, with the fake region `local` and the fake credentials `local`/`local`. So `DATABASE=local` never needs an AWS sign-in (`api/src/database/dynamodb-client-config.ts`).
3. `DATABASE=staging` and `DATABASE=prod` use the region `us-east-1` (`dynamodb-client-config.ts`).
4. The dev server prints its "Not logged in to AWS" message at startup and on a sign-in error during a request, only when the table is in AWS. The server keeps running (`api/dev/server.ts`).
5. Seed Staging keeps its order and its words: the `SEED_OWNER_ID` check, then the sign-in and table check, then the warning, then exactly `yes`. Its messages keep naming `tdl-staging-todos` (`api/dev/seed-staging.ts`).
6. Reset Local Database starts DynamoDB Local when nothing answers on port 8000, and stops it at the end, also after a failure (`api/dev/reset-local-db.ts`, `resetLocalDb`).
7. The e2e run uses its own table, `tdl-e2e-todos`, and never touches `tdl-dev-todos` or AWS (`e2e/playwright.config.ts`, ADR 0003).
8. `pnpm dev:offline` always uses DynamoDB Local, whatever `.env` says (`package.json`, script `dev:offline`).
9. The Repository's exported functions keep their names, parameters and results, so the Route Handlers and their tests don't change (`api/src/resources/todos/todos-repository.ts`).
10. CI's e2e job keeps working with `cp .env.example .env` and no other setup (`.github/workflows/pr-checks.yml`, job `e2e`).

## The module's design

### The e2e run chooses its table with DATABASE=e2e

- **Question:** Should a new `DATABASE` value, `e2e`, choose DynamoDB Local with the table `tdl-e2e-todos`?
- **Decision:** Yes. The module knows `local` (`tdl-dev-todos`), `e2e` (`tdl-e2e-todos`), `staging` and `prod`. `e2e/playwright.config.ts` sets `DATABASE: "e2e"` and no `TODOS_TABLE`. `pnpm invoke` still accepts only `local`.
- **Why:** One setting chooses the table everywhere, as ADR 0008 wants.
- **Rejected:** Keep `TODOS_TABLE` as a local-only override, because the Goal says that only the deployed Lambda reads `TODOS_TABLE`. A new variable such as `LOCAL_TABLE`, because two settings would again choose one table, which ADR 0008 rejected.
- **Source:** questions-round-02.md, Q1

### Two functions: one reads the environment, one gives the table, the client and the sign-in need

Superseded in part by "The table name checks the Resource's variable": the first function no longer checks `TODOS_TABLE`.


- **Question:** Should the module have two functions, one that reads the environment and one that turns a database into a table, a client and a sign-in need?
- **Decision:** Yes:
  1. The module names each database: `local`, `e2e`, `staging`, `prod`, and the deployed database. The deployed database is the Lambda's case: no `DATABASE`, and the table from `TODOS_TABLE`, which Terraform sets.
  2. The first function reads the environment and returns the database. A `DATABASE` value gives that database, and an unknown value is an error. No `DATABASE` gives the deployed database. (The todos table name, not this function, checks `TODOS_TABLE`: see "The table name checks the Resource's variable".)
  3. The second function takes a database and returns the table name, a DynamoDB client and whether an AWS sign-in is needed.
  4. The Repository calls both functions with `process.env`. The dev server calls the first function and refuses the deployed database. Seed Staging calls only the second function, with `staging`.
- **Why:** Reset Local Database and Seed Staging can ask for their own fixed place, and tests need no change to `process.env`.
- **Rejected:** The module reads `process.env` once at import and exports the answer, because Reset Local Database and Seed Staging can't then ask for their own place. Today's raw strings from each caller, because the `DATABASE` rule stays spread over the callers.
- **Source:** questions-round-02.md, Q2

### A database part with no Resource in it, and a table name for each Resource

- **Question:** Should the module have a database part with no Resource in it, and a table name for each Resource, so that the template's articles Repository reuses the database part?
- **Decision:** Yes. The database part answers "which database, which client, is a sign-in needed", and names no Resource. Each Resource's table name comes from the pattern `tdl-<name>-<resource>`, where the name is `dev` for `local`, and `e2e`, `staging` or `prod` for the others. For the deployed database, the name comes from the Resource's own variable (`TODOS_TABLE`, `ARTICLES_TABLE`). The template's articles Repository asks the database part for the client and builds its table name the same way.
- **Why:** The rule of ADR 0008 lives in one place for every Resource, and the template is correct at once. This doesn't conflict with the out-of-scope item "one module for every Resource's table": only the database part is shared.
- **Rejected:** One todos-only module that the template copies, because each Resource would get its own copy of the `DATABASE` rule. Deferring the template, because the first new Resource would copy a template that breaks ADR 0008.
- **Source:** questions-round-02.md, Q3

### Reset Local Database takes its table from DATABASE

- **Question:** Should Reset Local Database take its table from `DATABASE`, reset `tdl-dev-todos` for `staging` and `prod`, and stop for a missing or unknown `DATABASE`?
- **Decision:** Yes. Reset Local Database reads `DATABASE` through the module's first function. `local` resets `tdl-dev-todos`, and `e2e` resets `tdl-e2e-todos`. `staging` and `prod` reset `tdl-dev-todos`, as today. A missing or unknown `DATABASE` stops the reset with the dev server's message, before DynamoDB Local starts. The reset always uses DynamoDB Local.
- **Why:** A developer who works against Staging can still reset the local table, and the reset never reaches AWS.
- **Rejected:** Stop the reset for `staging` and `prod`, because the developer must then change `.env` to reset the local table. A command-line argument, because the table then has two ways to be chosen.
- **Source:** questions-round-03.md, Q1

### One message when DATABASE and TODOS_TABLE are both missing

- **Question:** Should the module's first function give the dev server's message, `DATABASE must be local, e2e, staging or prod (see .env.example)`, when both `DATABASE` and `TODOS_TABLE` are missing?
- **Decision:** Yes. The todos table name, not the first function, throws the message (see "The table name checks the Resource's variable"). The dev server imports the Repository before its own `DATABASE` check runs, so the Repository's call to the module fails first. With one message for both cases, the developer reads the message about `DATABASE`.
- **Why:** The `TODOS_TABLE` message would point the developer at a setting that `.env.example` no longer has. In the deployed Lambda, Terraform always sets `TODOS_TABLE`, so the Lambda never sees this message.
- **Rejected:** Build the Repository's table at the first request, because round 1 left the Repository's shape to candidate 4. Keep the `TODOS_TABLE` message, because it points at the wrong setting.
- **Source:** questions-round-03.md, Q2

### The glossary term "Database"

- **Question:** Should `GLOSSARY.md` get the term "Database", in the "Environments" section?
- **Decision:** Yes, as written in the question.
- **Why:** The design speaks of the database in many places, and "Environment" means only a copy of the app in AWS.
- **Rejected:** None.
- **Source:** questions-round-03.md, Q3

### The table name checks the Resource's variable

- **Question:** Should the todos table name, not the database part, check for a missing `TODOS_TABLE`, with the same message as before?
- **Decision:** Yes. The first function returns the deployed database when `DATABASE` is missing, and checks nothing else. The todos table name checks `TODOS_TABLE` for the deployed database, and throws `DATABASE must be local, e2e, staging or prod (see .env.example)` when it is missing. The template's articles table name does the same with `ARTICLES_TABLE`.
- **Why:** The database part names no Resource, so it can't know which variable a Resource uses. What the developer sees doesn't change.
- **Rejected:** None. The question settled a conflict between round 2, Q2 and round 2, Q3.
- **Source:** questions-round-04.md, Q1

## Rules and Scenarios

Source: questions-round-04.md, Q2. The developer accepted all fourteen rules. Round 5 gives the scenarios for each rule.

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

### Scenarios for rules 1 to 7: what the module gives for each environment

Why: the module answers one question for many inputs, and a wrong answer sends a write to the wrong table. "Not set" means absent from the environment. "Empty" means the line `DATABASE=` in `.env`. Source: questions-round-05.md, Q1.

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

### Scenarios for rules 8 to 10: the dev server and pnpm invoke

Why: the dev server and `pnpm invoke` are the places where a developer reaches a database by hand. Source: questions-round-05.md, Q2.

| Scenario | Given | Then |
| --- | --- | --- |
| Dev server, e2e | `pnpm dev` with `DATABASE=e2e` | the server starts, the todos routes use `tdl-e2e-todos` in DynamoDB Local, no sign-in check runs |
| Dev server, old `.env` with no DATABASE | `pnpm dev` with `DATABASE` not set, `TODOS_TABLE=tdl-dev-todos` | the server stops at startup with `DATABASE must be local, e2e, staging or prod (see .env.example)` |
| Dev server, prod | `pnpm dev` with `DATABASE=prod`, signed in to AWS | the server prints `DATABASE=prod: the todos routes read and change Production's real data.` and starts |
| Dev server, staging, not signed in | `pnpm dev` with `DATABASE=staging`, no AWS sign-in | the server prints the "Not logged in to AWS" message and keeps running |
| Dev server, local, not signed in | `pnpm dev` with `DATABASE=local`, no AWS sign-in | no sign-in message, and the server starts |
| Invoke, e2e | `pnpm invoke …` with `DATABASE=e2e` | stops with `pnpm invoke runs only with DATABASE=local (see .env.example)`, before it runs the function |
| Invoke, local | `pnpm invoke dev/sample-events/todos/list-todos.json` with `DATABASE=local` | runs the function against `tdl-dev-todos` in DynamoDB Local |

Also checked, nothing to decide: a sign-in that ends while the server runs (invariant 4 keeps today's message), the `DEV_AUTH` pairs (out of scope, candidate 3).

### Scenarios for rule 11: Reset Local Database

Why: the reset deletes a table, so it must always delete the right local one. Source: questions-round-05.md, Q3.

| Scenario | Given | Then |
| --- | --- | --- |
| Local | `pnpm db:reset` with `DATABASE=local` | prints `Reset tdl-dev-todos: 6 Todos written.` |
| E2e | `pnpm db:reset` with `DATABASE=e2e` | prints `Reset tdl-e2e-todos: 6 Todos written.` |
| Staging in `.env` | `pnpm db:reset` with `DATABASE=staging`, no AWS sign-in | prints `Reset tdl-dev-todos: 6 Todos written.`, and nothing reaches AWS |
| No DATABASE | `pnpm db:reset` with `DATABASE` not set, DynamoDB Local not running | stops with `DATABASE must be local, e2e, staging or prod (see .env.example)`, and DynamoDB Local doesn't start |
| Both missing | `pnpm db:reset` with `DATABASE` and `SEED_OWNER_ID` not set | stops with the `SEED_OWNER_ID` message first, as today, and DynamoDB Local doesn't start |

The `SEED_OWNER_ID` check stays first. The `DATABASE` check runs after it, and both run before DynamoDB Local starts.

Also checked, nothing to decide: DynamoDB Local already running or not (invariant 6 keeps today's behavior), the reset run twice (it deletes and creates the table each time, as today).

### Scenarios for rules 12 to 14: Seed Staging, the e2e run, pnpm dev:offline and the template

Why: each of these callers has one fixed place, whatever `.env` says. Source: questions-round-05.md, Q4.

| Scenario | Given | Then |
| --- | --- | --- |
| Seed Staging, local in `.env` | `pnpm seed:staging` with `DATABASE=local` | uses `tdl-staging-todos` in `us-east-1`. The warning still reads `… in the AWS table tdl-staging-todos, then writes the 6 Demo Todos under …` |
| E2e run | `pnpm test:e2e` | the reset and the dev server use `tdl-e2e-todos`. `tdl-dev-todos` doesn't change |
| Offline, staging in `.env` | `pnpm dev:offline` with `DATABASE=staging` in `.env` | the todos routes use `tdl-dev-todos` in DynamoDB Local |
| Template, local | an articles Resource built from the template, `DATABASE=local` | table `tdl-dev-articles` in DynamoDB Local |
| Template, deployed | the same Resource, `DATABASE` not set, `ARTICLES_TABLE=tdl-prod-articles` | table `tdl-prod-articles`, the SDK's defaults |

## Verified Another Way

- **Template, local** and **Template, deployed**: the template's code lives in a Markdown file, so no automated test runs it. Verified by the code review, which checks the template against `api/src/resources/todos/todos-table.ts`.
- **E2e run**: verified by `pnpm test:e2e` itself, which runs with `DATABASE=e2e`.
- **Dev server, e2e**, **Dev server, prod**, **Dev server, staging, not signed in**, **Dev server, local, not signed in**, **Invoke, local** and **Offline, staging in `.env`**, and rule 9's use of the module's client in the dev server's sign-in check: this behavior is in the scripts' top-level code, which no unit test reaches. Verified by the code review and by a manual check at the end of the feature, with a numbered checklist. The code review sees rule 9's client. The manual check sees the printed messages and the tables. Source: spec-review round-01, Q2.

## Guarantees

- **The deployed Lambda always has `TODOS_TABLE` and never `DATABASE`.** Ensured by: `infra/modules/app/main.tf`, line 88, sets `TODOS_TABLE` and no `DATABASE`, and this feature changes no Terraform. If broken: trusted, no handling. The Lambda stops at its first request with the rule 6 message, and the log shows it. Source: questions-round-05.md, Q5.

## Builder's Discretion

Source: questions-round-04.md, Q3. The developer kept all eight values.

- **Files:** the database part in `api/src/database/database.ts`. The todos table name in `api/src/resources/todos/todos-table.ts`, next to the Repository, so that the template's `articles-table.ts` sits next to its own Repository. The three old files go, with their tests.
- **Names:** `readDatabase(env)` reads the environment. `databaseClient(database)` gives the client and whether an AWS sign-in is needed. `todosTable(database)` gives the table name, the client and the sign-in need together.
- **The database's type:** the string union `"local" | "e2e" | "staging" | "prod" | "deployed"`.
- **The client:** a `DynamoDBClient`, new at each call. A caller that needs a document client wraps it with `DynamoDBDocumentClient.from`, as the callers do today.
- **The table names:** built from the pattern `tdl-<name>-<resource>`, not listed one by one.
- **`.env.example`:** the `DATABASE` comment gets one line for `e2e`, which says that `pnpm test:e2e` sets it.
- **A leftover `TODOS_TABLE` in an old `.env`:** no warning in code. `docs/local-development.md` says that the setting is no longer used and can be deleted.
- **Tests:** unit tests for the new files in `api/tests/`, with the same folders as `api/src/`, one test for each rule that the files decide.

Everything else, the builder decides alone.

## The final round

### ADR for the local table names

- **Question:** Which of these decisions should get an ADR?
- **Decision:** An ADR for "The local table names are constants, and `DATABASE=e2e` chooses the e2e table": `docs/adr/0018-local-table-names-are-constants.md`. ADR 0008 and ADR 0003 get update notes that point to it, as part of the docs item of the smallest useful version.
- **Why:** The decision changes ADR 0008 and ADR 0003, and undoing it brings `TODOS_TABLE` back into `.env` and the e2e config.
- **Rejected:** An ADR for the shared database part and the table name for each Resource, because the Resource template already shows the pattern.
- **Source:** questions-round-06.md, Q1

### The spec's reading

- **Question:** Does reviewer A's reading of the spec match the developer's intent?
- **Decision:** Yes.
- **Why:** Both reviewers' readings say the same things.
- **Rejected:** None.
- **Source:** spec-review round-01, Q1

### The shared understanding

- **Question:** Is this the shared understanding?
- **Decision:** Yes, the summary in questions-round-06.md.
- **Why:** The developer confirmed it.
- **Rejected:** None.
- **Source:** questions-round-06.md, Q2
