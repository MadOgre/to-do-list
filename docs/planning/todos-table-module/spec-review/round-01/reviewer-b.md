# Spec review: reviewer b

## Paraphrase

I would build one database module (`database.ts`) with `readDatabase(env)` and `databaseClient(database)`. A todos-table file sits next to the Repository (`todosTable(database)`). The database values are local, e2e, staging, prod and deployed. Local and e2e use DynamoDB Local on port 8000 with fake credentials. Their tables are `tdl-dev-todos` and `tdl-e2e-todos`, and they need no sign-in. Staging and prod use real DynamoDB in `us-east-1`, need a sign-in, and use `tdl-<name>-todos`. With no `DATABASE`, the deployed database uses `TODOS_TABLE` and the SDK default client. Any other case throws `DATABASE must be local, e2e, staging or prod (see .env.example)`. A set `DATABASE` makes the module ignore `TODOS_TABLE`.

- The Repository calls both steps on `process.env`.
- The dev server refuses the deployed database and checks the AWS sign-in only for staging and prod. It uses the module's client for that check.
- `pnpm invoke` accepts only local.
- Reset Local Database reads `DATABASE` after the `SEED_OWNER_ID` check and before it starts DynamoDB Local. It resets `tdl-e2e-todos` for e2e and `tdl-dev-todos` for the other three. It always uses DynamoDB Local.
- Seed Staging always uses staging.
- The e2e config sets `DATABASE=e2e` and no `TODOS_TABLE`.
- `TODOS_TABLE` leaves `.env.example`.
- The template and the docs are updated, and ADR 0018 is written.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-7 | Local | DynamoDB Local at `http://localhost:8000`, table `tdl-dev-todos`, no sign-in |
| 1-7 | E2e | DynamoDB Local, `tdl-e2e-todos`, no sign-in |
| 1-7 | Staging | AWS `us-east-1`, `tdl-staging-todos`, sign-in needed |
| 1-7 | Prod | AWS `us-east-1`, `tdl-prod-todos`, sign-in needed |
| 1-7 | Deployed | Table `tdl-staging-todos`, SDK default client |
| 1-7 | Nothing set | Throws the rule 6 message |
| 1-7 | Old name | Throws the rule 6 message |
| 1-7 | Wrong case | Throws the rule 6 message |
| 1-7 | Empty DATABASE | The spec doesn't say: "empty" is defined, but not whether it counts as not set (deployed, so `tdl-dev-todos`) or as an unknown value (error). |
| 1-7 | Leftover TODOS_TABLE, AWS | `tdl-staging-todos`, AWS client, sign-in needed |
| 1-7 | Leftover TODOS_TABLE, local | `tdl-dev-todos`, DynamoDB Local |
| 8-10 | Dev server, e2e | Starts on `tdl-e2e-todos` in DynamoDB Local, no sign-in check |
| 8-10 | Dev server, old `.env` with no DATABASE | Stops with the rule 6 message |
| 8-10 | Dev server, prod | Prod warning, sign-in check with the module's client, table `tdl-prod-todos` |
| 8-10 | Dev server, staging, not signed in | Prints "Not logged in to AWS", keeps running |
| 8-10 | Dev server, local, not signed in | Starts normally, no check |
| 8-10 | Invoke, e2e | `pnpm invoke runs only with DATABASE=local (see .env.example)` |
| 8-10 | Invoke, local | Runs the event against `tdl-dev-todos` in DynamoDB Local |
| 11 | Local | Starts DynamoDB Local if needed, resets `tdl-dev-todos` |
| 11 | E2e | Resets `tdl-e2e-todos` in DynamoDB Local |
| 11 | Staging in `.env` | Resets `tdl-dev-todos` in DynamoDB Local, no AWS contact |
| 11 | No DATABASE | Stops with the rule 6 message before DynamoDB Local starts |
| 11 | Both missing | Stops with the `SEED_OWNER_ID` message first |
| 12-14 | Seed Staging, local in `.env` | Uses staging and `tdl-staging-todos` in AWS |
| 12-14 | E2e run | Uses `DATABASE=e2e` and `tdl-e2e-todos` |
| 12-14 | Offline, staging in `.env` | Uses local (the script's `DATABASE=local` wins) |
| 12-14 | Template, local | `tdl-dev-articles` |
| 12-14 | Template, deployed | `tdl-prod-articles` |

## Findings

### F1 - Major - Empty DATABASE is undefined

- **Where:** Rules 1 to 7, scenario "Empty DATABASE", and the definition of "Empty".
- **Problem:** The spec defines "empty" as the line `DATABASE=` in `.env`. It never says whether an empty value counts as not set or as an unknown value. Rule 5 says "No `DATABASE`" gives the deployed database. Rule 6 says "unknown" is an error.
- **Why it matters:** The scenario has `TODOS_TABLE=tdl-dev-todos`. One builder tests `=== undefined` and gets the deployed database. Another tests truthiness and gets the same result. A third treats "" as unknown and throws. A dev with `DATABASE=` could then reach different tables.

### F2 - Major - Open Questions are unresolved and change builder work

- **Where:** Open Questions 1 and 2.
- **Problem:** Question 2 asks whether the builder fixes the now-wrong comment in `pr-checks.yml`. The spec doesn't answer it, and Invariant 10 and the "no other setup" constraint touch that file. Question 1 leaves six scenarios and the rule 9 client check with no verification. The scenarios are dev server e2e, prod, staging not signed in, local not signed in, invoke local and offline staging.
- **Why it matters:** Builders would differ on the workflow edit, and on whether to add a manual check or a review item.

### F3 - Major - Rules 8 to 10 are not observable at the named seam

- **Where:** Testing Decisions seam 2, compared with Open Question 1 and with `api/dev/server.ts` and `api/dev/invoke.ts`.
- **Problem:** Seam 2 claims to test rules 8, 10 and 11. Open Question 1 admits that most Rule 8 to 10 scenarios sit in top-level script code that seam 2 can't reach. The current code runs `checkInvokeDatabase(process.env.DATABASE)` and `devDatabase` at top level.
- **Why it matters:** The spec doesn't say which exported function holds which check. `dev-database.ts` is deleted, and the spec doesn't say where `checkInvokeDatabase`, `usesAws` and the dev server's refusal move. The builder chooses the split, and so decides what the tests can see.

### F4 - Major - pnpm invoke with DATABASE unset or both settings missing

- **Where:** Rule 10, and "The table name checks the Resource's variable".
- **Problem:** `invoke.ts` imports the Repository, and the import runs the module at import time. With `DATABASE` unset and `TODOS_TABLE` unset, the import throws the rule 6 message before the invoke check runs. With `DATABASE` unset and `TODOS_TABLE` set, the import succeeds, and then invoke must refuse the deployed database. The spec only gives the message for e2e.
- **Why it matters:** Builders could print the rule 6 message or the invoke message for unset `DATABASE`. They could also leave the deployed case unchecked in invoke.

### F5 - Major - Rule 5's "SDK's default client settings" cannot be seen at seam 1

- **Where:** Rule 5, Testing Decisions seam 1, and "The client".
- **Problem:** Seam 1 says that tests check literal values for table, endpoint, region and sign-in need. For the deployed database the client has no explicit endpoint or region. The spec doesn't say what a test checks, for example no endpoint override, or whether a sign-in is needed for deployed.
- **Why it matters:** The Then for "Deployed" lacks a client value and a sign-in value. The dev server never sees deployed, but the Repository does. Builders could return different sign-in values.

### F6 - Major - Reset with a deployed database and the reset's message

- **Where:** Rule 11, and "Reset Local Database takes its table from `DATABASE`".
- **Problem:** `readDatabase` returns "deployed" for an unset `DATABASE`. The scenario "No DATABASE" has no `TODOS_TABLE` given, so it is unclear which case the scenario means. When `TODOS_TABLE` is set and `DATABASE` is not, the spec doesn't clearly say that the reset refuses with the rule 6 message.
- **Why it matters:** A builder could let the reset run against a table named by `TODOS_TABLE`, or treat deployed as local. The reset deletes a table.
