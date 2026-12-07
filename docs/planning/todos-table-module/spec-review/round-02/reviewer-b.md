# Spec review: reviewer b

## Paraphrase

I would build `api/src/database/database.ts` with `readDatabase(env)` and `databaseClient(database)`. `readDatabase(env)` maps `DATABASE` to local, e2e, staging or prod, maps an absent `DATABASE` to "deployed", and throws on any other value, including an empty one. `databaseClient(database)` gives the client and whether a sign-in is needed.

I would add `todosTable(database)` in `api/src/resources/todos/todos-table.ts`. It returns the table name, the client and the sign-in need. For "deployed" it reads `TODOS_TABLE` and throws the rule 6 message when `TODOS_TABLE` is missing.

The Repository calls both steps with `process.env`. The dev server calls `readDatabase` and refuses "deployed". Reset Local Database reads `DATABASE` to pick `tdl-dev-todos` or `tdl-e2e-todos`, and always uses DynamoDB Local. Seed Staging calls `todosTable("staging")`. The e2e config sets `DATABASE=e2e` and drops `TODOS_TABLE`. `.env.example` drops `TODOS_TABLE`. The template, ADRs and docs change as listed.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-7 | Local | DynamoDB Local at localhost:8000 with fake credentials, table `tdl-dev-todos`, no sign-in |
| 1-7 | E2e | DynamoDB Local, `tdl-e2e-todos`, no sign-in |
| 1-7 | Staging | Real DynamoDB in us-east-1, `tdl-staging-todos`, sign-in needed |
| 1-7 | Prod | Real DynamoDB in us-east-1, `tdl-prod-todos`, sign-in needed |
| 1-7 | Deployed | SDK default client, table `tdl-staging-todos` (from `TODOS_TABLE`), sign-in need: the spec doesn't say (see F1) |
| 1-7 | Nothing set | Throws `DATABASE must be local, e2e, staging or prod (see .env.example)` |
| 1-7 | Old name | Same throw |
| 1-7 | Wrong case | Same throw |
| 1-7 | Empty DATABASE | Same throw, because an empty value is unknown |
| 1-7 | Leftover TODOS_TABLE, AWS | `tdl-staging-todos` is not it: the result is `tdl-staging-todos`? No. The result is staging, `tdl-staging-todos`, and `TODOS_TABLE` is ignored |
| 1-7 | Leftover TODOS_TABLE, local | Local, `tdl-dev-todos`, `TODOS_TABLE` ignored |
| 8-10 | Dev server, e2e | Starts on DynamoDB Local with `tdl-e2e-todos`, no sign-in check |
| 8-10 | Dev server, old `.env` with no DATABASE | Stops at startup with the rule 6 message |
| 8-10 | Dev server, prod, signed in | Starts, prints the prod warning, checks sign-in with the module's client |
| 8-10 | Dev server, staging, not signed in | Prints "Not logged in to AWS" and keeps running |
| 8-10 | Dev server, local, not signed in | Starts with no sign-in check |
| 8-10 | Invoke, e2e | Throws `pnpm invoke runs only with DATABASE=local (see .env.example)` before loading the function |
| 8-10 | Invoke, local | Runs the function against `tdl-dev-todos` in DynamoDB Local |
| 11 | Local | Resets `tdl-dev-todos` in DynamoDB Local |
| 11 | E2e | Resets `tdl-e2e-todos` in DynamoDB Local |
| 11 | Staging in `.env` | Resets `tdl-dev-todos` in DynamoDB Local, no AWS access |
| 11 | No DATABASE | Stops with the rule 6 message before DynamoDB Local starts |
| 11 | Both missing | Stops with the `SEED_OWNER_ID` message |
| 12-14 | Seed Staging, local in `.env` | Uses the staging database and `tdl-staging-todos`, with sign-in check |
| 12-14 | E2e run | `DATABASE=e2e`, table `tdl-e2e-todos`, no `TODOS_TABLE` |
| 12-14 | Offline, staging in `.env` | DynamoDB Local with `tdl-dev-todos` (the spec doesn't say how `dev:offline` overrides `.env`, but invariant 8 and rule 13 imply `DATABASE=local`) |
| 12-14 | Template, local | `tdl-dev-articles` on DynamoDB Local |
| 12-14 | Template, deployed | `tdl-prod-articles` from `ARTICLES_TABLE`, SDK default client |

## Findings

### F1 - Major - Sign-in need for the deployed database

- **Where:** Rule 5, Implementation Decisions (the two steps), Testing seam 1.
- **Problem:** Rules 1 to 4 say whether a sign-in is needed. Rule 5 doesn't. `databaseClient("deployed")` must return a value. The current `usesAws` is `database !== "local"`, which would give true. The Lambda has an IAM role and no developer sign-in.
- **Why it matters:** Two builders ship true and false, and the seam 1 test for the Deployed scenario has no literal value to check. The dev server refuses "deployed", so only the module's test sees the value.

### F2 - Major - Empty or whitespace `TODOS_TABLE` for the deployed database

- **Where:** Rule 6 and "The table name checks the Resource's variable".
- **Problem:** The spec defines "not set" and "empty" only for `DATABASE`. It doesn't say whether `TODOS_TABLE=` (empty) in the Lambda environment counts as missing. The old code used `!TODOS_TABLE`.
- **Why it matters:** One builder checks `=== undefined` and another checks falsiness. Then an empty table name reaches the SDK in one build and the rule 6 message appears in the other.

### F3 - Major - How Reset Local Database refuses the deployed database

- **Where:** Rule 11, Implementation Decisions ("Reset Local Database takes its table from `DATABASE`"), Testing seam 2.
- **Problem:** `readDatabase` returns "deployed" for an absent `DATABASE` and doesn't throw. The spec says a missing `DATABASE` stops the reset with the rule 6 message, but it doesn't say which function refuses "deployed". The dev server has a "refusal" function, and the spec doesn't say whether the reset shares it or has its own. It also doesn't say whether the reset's table function takes a `Database`, a string or the environment.
- **Why it matters:** The refusal and the table choice are the seam 2 units. Two builders create different exported functions, and the test of "No DATABASE" has no fixed entry point. A builder may also let "deployed" fall through to `tdl-dev-todos`.

### F4 - Major - `dev:offline` with `DATABASE=staging` in `.env`

- **Where:** Rule 13, Invariant 8, scenario "Offline, staging in `.env`".
- **Problem:** The scenario has no stated Then. The spec lists `package.json` `dev:offline` as the place but doesn't say whether the script sets `DATABASE=local` in the process environment over the root `.env`. It doesn't say whether the dev server's dotenv loading overrides the process variable. Rule 13 says "keeps `DATABASE=local`" with no mechanism, and it isn't observable at a seam.
- **Why it matters:** A builder who sees the script already works changes nothing. Another builder rewrites the script. Whether a `.env` `DATABASE=staging` beats the script's `DATABASE=local` depends on the env loader's precedence, and the spec doesn't check it.

### F5 - Major - Old `.env` with `DATABASE=local` and a leftover or custom `TODOS_TABLE`

- **Where:** Rule 7 and the Leftover scenarios.
- **Problem:** Rule 7 ignores `TODOS_TABLE` silently. A developer with `TODOS_TABLE=my-table` and `DATABASE=local` now writes to `tdl-dev-todos` with no warning, and "Builder's Discretion" bans any warning in code. The data the developer expects is then missing.
- **Why it matters:** This is a deliberate decision, but the spec doesn't say what the developer sees for a non-default value. A builder could log a warning and the spec says not to.

### F6 - Major - Dev server startup order when the Repository import throws

- **Where:** "One message when `DATABASE` and `TODOS_TABLE` are both missing", Invariant 1, Rule 8.
- **Problem:** The dev server imports the Repository first, and the Repository calls `todosTable(readDatabase(process.env))` at import. For an unknown `DATABASE` such as `dev`, `readDatabase` throws inside the import with a raw module-load error, not at the dev server's own check. The spec says the message is the same, but not whether the dev server catches the error or lets it print as an uncaught import error.
- **Why it matters:** The output form (clean message and exit code, or a stack trace) differs between builds. The manual check can't tell which one is correct.
