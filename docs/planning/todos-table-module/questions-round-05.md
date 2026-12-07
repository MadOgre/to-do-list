# Round 5 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

These questions give examples for the rules of round 4, Q2. Each example becomes a test later. "Not set" means that the variable is absent from the environment. "Empty" means the line `DATABASE=` in `.env`, which gives an empty string.

❓ **Q1** - **Rules 1 to 7: what the module gives for each environment**: Are these results right?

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

The "Empty DATABASE" row decides a case that today's code splits. `devDatabase("")` refuses it, but `todosTableName("", …)` uses `TODOS_TABLE`. The recommendation refuses it everywhere, so an empty line in an old `.env` can't point the Repository at the developer's `TODOS_TABLE` with the SDK's defaults.

Also checked, nothing to decide: duplicates and concurrency (the module stores nothing), time (the module reads no clock), sensitive data (the messages name only settings and table names).

➡️ Yes, all eleven results are right.

**Answer:**
Yes

---

❓ **Q2** - **Rules 8 to 10: the dev server and `pnpm invoke`**: Are these results right?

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

➡️ Yes, all seven results are right.

**Answer:**
Yes

---

❓ **Q3** - **Rule 11: Reset Local Database**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Local | `pnpm db:reset` with `DATABASE=local` | prints `Reset tdl-dev-todos: 6 Todos written.` |
| E2e | `pnpm db:reset` with `DATABASE=e2e` | prints `Reset tdl-e2e-todos: 6 Todos written.` |
| Staging in `.env` | `pnpm db:reset` with `DATABASE=staging`, no AWS sign-in | prints `Reset tdl-dev-todos: 6 Todos written.`, and nothing reaches AWS |
| No DATABASE | `pnpm db:reset` with `DATABASE` not set, DynamoDB Local not running | stops with `DATABASE must be local, e2e, staging or prod (see .env.example)`, and DynamoDB Local doesn't start |
| Both missing | `pnpm db:reset` with `DATABASE` and `SEED_OWNER_ID` not set | stops with the `SEED_OWNER_ID` message first, as today, and DynamoDB Local doesn't start |

The "Both missing" row decides the order of the two checks. Today `reset-local-db.ts` checks `SEED_OWNER_ID` first, at the bottom of the file. The recommendation keeps that check first and adds the `DATABASE` check after it, both before DynamoDB Local starts.

Also checked, nothing to decide: DynamoDB Local already running or not (invariant 6 keeps today's behavior), the reset run twice (it deletes and creates the table each time, as today).

➡️ Yes, all five results are right.

**Answer:**
Yes

---

❓ **Q4** - **Rules 12 to 14: Seed Staging, the e2e run, `pnpm dev:offline` and the template**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Seed Staging, local in `.env` | `pnpm seed:staging` with `DATABASE=local` | uses `tdl-staging-todos` in `us-east-1`. The warning still reads `… in the AWS table tdl-staging-todos, then writes the 6 Demo Todos under …` |
| E2e run | `pnpm test:e2e` | the reset and the dev server use `tdl-e2e-todos`. `tdl-dev-todos` doesn't change |
| Offline, staging in `.env` | `pnpm dev:offline` with `DATABASE=staging` in `.env` | the todos routes use `tdl-dev-todos` in DynamoDB Local |
| Template, local | an articles Resource built from the template, `DATABASE=local` | table `tdl-dev-articles` in DynamoDB Local |
| Template, deployed | the same Resource, `DATABASE` not set, `ARTICLES_TABLE=tdl-prod-articles` | table `tdl-prod-articles`, the SDK's defaults |

No automated test runs the template's code, because it lives in a Markdown file. The two template rows go under "Verified Another Way": the code review checks the template against `todos-table.ts`. The "E2e run" row is checked by `pnpm test:e2e` itself.

➡️ Yes, all five results are right, and the template rows are checked in the code review.

**Answer:**
Yes

---

❓ **Q5** - **Guarantee: the deployed Lambda always has TODOS_TABLE and never DATABASE**: Should the code trust this, with no handling of its own?

`infra/modules/app/main.tf`, line 88, sets `TODOS_TABLE = aws_dynamodb_table.todos.name` in the function's environment, and sets no `DATABASE`. If someone breaks this, the Lambda stops at its first request with the rule 6 message, and the log shows it. The feature changes no Terraform, so the guarantee holds as long as `main.tf` does.

➡️ Yes: trusted, no handling.

**Answer:**
Yes

---
