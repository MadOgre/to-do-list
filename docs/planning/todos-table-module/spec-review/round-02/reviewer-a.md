# Spec review: reviewer A

## Paraphrase

I would build a database module (`database.ts`) with `readDatabase(env)` and `databaseClient(database)`. The union is `local | e2e | staging | prod | deployed`. I would add `todosTable(database)` next to the Repository. It returns the table name, the client and the sign-in need. The pattern is `tdl-<dev|e2e|staging|prod>-todos`. For `deployed` it uses `TODOS_TABLE` and the default client.

A missing `TODOS_TABLE` with no `DATABASE` throws the rule 6 message. An unknown or empty `DATABASE` also throws it.

The dev server refuses `deployed`. It checks the AWS sign-in only for `staging` and `prod`, with the module's client. `pnpm invoke` accepts only `local`. Reset Local Database picks `tdl-dev-todos`, or `tdl-e2e-todos` for `e2e`, always in DynamoDB Local. Seed Staging uses `staging`. The e2e config sets `DATABASE=e2e`. `TODOS_TABLE` leaves `.env.example`. I would also update the template, the ADRs and the docs.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-7 | Local | DynamoDB Local at `http://localhost:8000`, region `local`, credentials `local`/`local`, table `tdl-dev-todos`, no sign-in |
| 1-7 | E2e | Same client as Local, table `tdl-e2e-todos`, no sign-in |
| 1-7 | Staging | Real DynamoDB in `us-east-1`, table `tdl-staging-todos`, sign-in needed |
| 1-7 | Prod | Real DynamoDB in `us-east-1`, table `tdl-prod-todos`, sign-in needed |
| 1-7 | Deployed | Table `tdl-staging-todos`, SDK default client. The spec doesn't say whether a sign-in is needed (see F1). |
| 1-7 | Nothing set | The error `DATABASE must be local, e2e, staging or prod (see .env.example)`. The spec doesn't say clearly which function throws (see F2). |
| 1-7 | Old name | Same error (unknown value) |
| 1-7 | Wrong case | Same error |
| 1-7 | Empty DATABASE | Same error. An empty value is unknown, so `TODOS_TABLE` is not used. |
| 1-7 | Leftover TODOS_TABLE, AWS | `tdl-staging-todos`, because `TODOS_TABLE` is ignored |
| 1-7 | Leftover TODOS_TABLE, local | `tdl-dev-todos` |
| 8-10 | Dev server, e2e | Starts on DynamoDB Local with `tdl-e2e-todos`, and does no sign-in check |
| 8-10 | Dev server, old `.env` with no DATABASE | Stops at startup with the rule 6 message |
| 8-10 | Dev server, prod | Prints today's prod warning and checks the sign-in. It starts on `tdl-prod-todos`. |
| 8-10 | Dev server, staging, not signed in | Prints "Not logged in to AWS" and keeps running |
| 8-10 | Dev server, local, not signed in | Starts with no sign-in check and no message |
| 8-10 | Invoke, e2e | Prints `pnpm invoke runs only with DATABASE=local (see .env.example)` and exits before it loads the function |
| 8-10 | Invoke, local | Runs the list handler against `tdl-dev-todos` in DynamoDB Local and prints the result |
| 11 | Local | Resets `tdl-dev-todos` in DynamoDB Local |
| 11 | E2e | Resets `tdl-e2e-todos` in DynamoDB Local |
| 11 | Staging in `.env` | Resets `tdl-dev-todos` in DynamoDB Local, with no AWS contact |
| 11 | No DATABASE | Stops with the rule 6 message, and DynamoDB Local never starts |
| 11 | Both missing | Stops with `SEED_OWNER_ID must be set in the root .env (see .env.example)` |
| 12-14 | Seed Staging, local in `.env` | Uses the staging database and `tdl-staging-todos`, and the usual flow runs |
| 12-14 | E2e run | The app runs with `DATABASE=e2e` and no `TODOS_TABLE`, on `tdl-e2e-todos` |
| 12-14 | Offline, staging in `.env` | Uses DynamoDB Local and `tdl-dev-todos` |
| 12-14 | Template, local | `tdl-dev-articles` |
| 12-14 | Template, deployed | `tdl-prod-articles` |

## Findings

### F1 - Major - Sign-in need for the deployed database is not given

- **Where:** Behavior rule 5, and Implementation Decisions, "Two steps".
- **Problem:** Rules 1 to 4 state the sign-in need. Rule 5 gives only the table and the "SDK's default client settings". The second step returns "whether an AWS sign-in is needed" for the `deployed` database, and no value is given. The Lambda has its own role. Does `deployed` return true or false? The only caller that reads the value for `deployed` is the dev server, and it refuses `deployed`. A test of the "Deployed" scenario still has to assert something.
- **Why it matters:** Two builders return different values for `deployed`. The module tests then differ.

### F2 - Major - Where the missing-`TODOS_TABLE` error is thrown, and how tests reach it

- **Where:** Implementation Decisions ("Two steps", "The table name checks the Resource's variable"), and Testing Decisions seam 1.
- **Problem:** `readDatabase` returns `deployed` for an absent `DATABASE` and "checks nothing else". The error for "Nothing set" comes from `todosTable('deployed')`. That function takes only a database, so it must read `process.env.TODOS_TABLE` itself. But the spec says the two steps exist so "tests need no change to `process.env`". The "Deployed" and "Nothing set" scenarios cannot be tested that way.
- **Why it matters:** Builders will choose different signatures. One adds an `env` parameter to `todosTable`. Another reads `process.env` inside it. The test seam then differs. The "Nothing set" Then also depends on which function the tests call.

### F3 - Major - Empty or whitespace `TODOS_TABLE` for the deployed database

- **Where:** Rule 5, rule 6, and "The table name checks the Resource's variable".
- **Problem:** The spec defines "empty" for `DATABASE` only. It says `TODOS_TABLE` "is missing", and does not say whether `TODOS_TABLE=` (empty) counts as missing. This case can happen, because developers have old `.env` files with `TODOS_TABLE` lines.
- **Why it matters:** One builder throws the rule 6 message. Another returns an empty table name, and DynamoDB fails later with an obscure error.

### F4 - Major - How the e2e run's `DATABASE=e2e` overrides the developer's `.env`

- **Where:** Rule 13, invariant 7, and Implementation Decisions "The e2e config".
- **Problem:** Rule 13 says the e2e run "sets" `DATABASE=e2e`. Invariant 7 says the run never touches `tdl-dev-todos` or AWS. The spec does not say what happens when the developer's root `.env` has `DATABASE=staging` or a leftover `TODOS_TABLE`. A dotenv loader usually does not override existing variables. It also does not say whether the dev server's `.env` loading is stronger than the e2e config's env.
- **Why it matters:** If the `.env` value wins, the e2e run hits the wrong database. No scenario or seam covers it, because "E2e run" is checked only by the run itself.
