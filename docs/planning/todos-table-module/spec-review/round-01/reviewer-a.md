# Spec review: reviewer A

## Paraphrase

I would build one database module with two steps. `readDatabase(env)` maps `DATABASE` to `local`, `e2e`, `staging`, `prod` or `deployed`. It throws on an unknown value. `databaseClient(database)` gives a DynamoDBClient and a sign-in-needed flag. `todosTable(database)` gives the table name, the client and the flag, with the name built as `tdl-<dev|e2e|staging|prod>-todos`. For `deployed`, the name comes from `TODOS_TABLE`, and a missing `TODOS_TABLE` throws the rule 6 message.

The Repository calls both steps with `process.env`. The dev server refuses `deployed`, and checks the AWS sign-in only for staging and prod. `pnpm invoke` accepts only `local`. Reset Local Database reads `DATABASE`, resets `tdl-dev-todos` or `tdl-e2e-todos` in DynamoDB Local, and stops on a missing or unknown value before DynamoDB Local starts. Seed Staging uses `todosTable("staging")`. The e2e config sets `DATABASE=e2e` and no `TODOS_TABLE`. `TODOS_TABLE` leaves `.env.example`. The template and the docs change, and ADR 0008 and ADR 0003 get update notes.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-7 | Local | database `local`, DynamoDB Local at `http://localhost:8000`, fake credentials, table `tdl-dev-todos`, no sign-in |
| 1-7 | E2e | DynamoDB Local, table `tdl-e2e-todos`, no sign-in |
| 1-7 | Staging | AWS `us-east-1`, `tdl-staging-todos`, sign-in needed |
| 1-7 | Prod | AWS `us-east-1`, `tdl-prod-todos`, sign-in needed |
| 1-7 | Deployed | `deployed`, table `tdl-staging-todos` from `TODOS_TABLE`, SDK default client |
| 1-7 | Nothing set | throws `DATABASE must be local, e2e, staging or prod (see .env.example)` |
| 1-7 | Old name | throws the same message |
| 1-7 | Wrong case | throws the same message |
| 1-7 | Empty DATABASE | the spec doesn't say: whether empty counts as "not set" (deployed, table `tdl-dev-todos`) or as unknown (throws). I guess it throws. |
| 1-7 | Leftover TODOS_TABLE, AWS | `tdl-staging-todos`; the leftover is ignored |
| 1-7 | Leftover TODOS_TABLE, local | `tdl-dev-todos`; the leftover is ignored |
| 8-10 | Dev server, e2e | starts, with DynamoDB Local and `tdl-e2e-todos`, no sign-in check |
| 8-10 | Dev server, old `.env` with no DATABASE | stops at startup with the rule 6 message |
| 8-10 | Dev server, prod | starts, runs the sign-in check with the module's client, prints the existing prod warning |
| 8-10 | Dev server, staging, not signed in | prints "Not logged in to AWS" and keeps running |
| 8-10 | Dev server, local, not signed in | starts, no sign-in check, no message |
| 8-10 | Invoke, e2e | refuses with `pnpm invoke runs only with DATABASE=local (see .env.example)` |
| 8-10 | Invoke, local | runs the event against `tdl-dev-todos` in DynamoDB Local |
| 11 | Local | resets `tdl-dev-todos` in DynamoDB Local |
| 11 | E2e | resets `tdl-e2e-todos` in DynamoDB Local |
| 11 | Staging in `.env` | resets `tdl-dev-todos` in DynamoDB Local, no AWS contact |
| 11 | No DATABASE | stops with the rule 6 message before DynamoDB Local starts |
| 11 | Both missing | stops with the `SEED_OWNER_ID` message first (the spec doesn't give its text) |
| 12-14 | Seed Staging, local in `.env` | still seeds `tdl-staging-todos` in AWS, after the usual checks |
| 12-14 | E2e run | server and tests use `tdl-e2e-todos` in DynamoDB Local with `DATABASE=e2e` |
| 12-14 | Offline, staging in `.env` | uses `DATABASE=local`, `tdl-dev-todos` in DynamoDB Local |
| 12-14 | Template, local | `tdl-dev-articles` |
| 12-14 | Template, deployed | `tdl-prod-articles` from `ARTICLES_TABLE` |

## Findings

### F1 - Major - Empty DATABASE is not defined by any rule

- **Where:** Behavior rules 5 and 6, scenario "Empty DATABASE".
- **Problem:** The spec defines "Empty" as the line `DATABASE=` in `.env`. Rule 5 says "No `DATABASE`" gives the deployed database. Rule 6 says "unknown" is an error. No rule says which one an empty string is. In this scenario `TODOS_TABLE=tdl-dev-todos` is set, so the two readings give different results (deployed with `tdl-dev-todos`, or an error).
- **Why it matters:** One builder tests `=== undefined` and ships deployed mode against a local table name. Another treats empty as unknown and throws. The two builders ship opposite behavior in a case that really occurs (the `.env.example` line may be blank).

### F2 - Major - Open Questions are still open

- **Where:** Open Questions 1 and 2.
- **Problem:** Question 2 asks whether to fix the stale comment in `pr-checks.yml`, and the spec gives no answer. Question 1 leaves the verification of seven scenarios undecided. The "Verified another way" section lists only the template and e2e scenarios, so the seven scenarios have no stated check and no seam.
- **Why it matters:** One builder edits the workflow and one doesn't. The seven scenarios (dev server e2e, prod, staging not signed in, local not signed in, invoke local, offline, and the rule 9 client use) have no defined way to be checked.

### F3 - Major - Rule 9 and the dev server's sign-in check have no observable seam

- **Where:** Rule 9, Testing Decisions seam 1 ("the client half of rule 9") and seam 2.
- **Problem:** The sign-in check is top-level code in `server.ts`. Seam 1 can see only the sign-in-needed flag and the client. Nothing says how the server turns the module's result into a check, or which call it makes with the client. Nothing observes that it uses the module's client.
- **Why it matters:** A builder can ship a check with different settings, and no test can see it.

### F4 - Major - Deployed handling in Reset Local Database and `pnpm invoke` is implicit

- **Where:** Rules 10 and 11, Implementation Decisions ("Reset Local Database takes its table from `DATABASE`").
- **Problem:** `readDatabase` returns `deployed` when `DATABASE` is not set. The reset must treat `deployed` as "missing". Rule 11 says "missing or unknown", but not that `deployed` maps to it, even when `TODOS_TABLE` is set. For `pnpm invoke`, the spec doesn't say what happens with `DATABASE` not set or `staging`. It gives only today's message for `e2e`.
- **Why it matters:** One builder lets the reset or invoke proceed when `TODOS_TABLE` is set. Another stops them. The invoke message for values other than `e2e` is also unspecified.

### F5 - Major - Seed Staging and imports of the Repository

- **Where:** Rule 12, Implementation Decisions ("Two steps"), and the note that the dev server imports the Repository before its own check.
- **Problem:** The Repository calls the module at import time and throws when `DATABASE` and `TODOS_TABLE` are missing. The spec says Seed Staging "always uses staging, whatever `.env` says", but it doesn't say whether Seed Staging, the reset, or invoke import the Repository. If they do, they fail on a missing `DATABASE` before they reach their own fixed place. The spec doesn't say that they must not import the Repository.
- **Why it matters:** The "Seed Staging, local in `.env`" scenario holds, but a seed run with no `DATABASE` or `TODOS_TABLE` at all could throw the rule 6 message, or could work, depending on imports. The same applies to the reset's order of checks: `SEED_OWNER_ID` first, then `DATABASE`.

### F6 - Major - "Both missing" message for the reset is not given

- **Where:** Rule 11 scenario "Both missing".
- **Problem:** The `SEED_OWNER_ID` message text is "today's", but the spec doesn't give it or point to where it lives. The Then asks for a literal value.
- **Why it matters:** A test that checks literal values has no literal. A builder may reword it.
