# Round 4 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Which function checks TODOS_TABLE**: Should the todos table name, not the database part, check for a missing `TODOS_TABLE`, with the same message as before?

Two earlier answers don't fit together:

- Round 2, Q2 says that the first function (which reads the environment) returns the deployed database, and that a missing `TODOS_TABLE` is then an error.
- Round 2, Q3 says that the database part names no Resource, and that the deployed database's table name comes from the Resource's own variable (`TODOS_TABLE`, `ARTICLES_TABLE`).

So the database part can't check `TODOS_TABLE`: an articles Resource would need `ARTICLES_TABLE`, not `TODOS_TABLE`. The fix:

- The first function returns the deployed database when `DATABASE` is missing, and checks nothing else.
- The todos table name checks `TODOS_TABLE` for the deployed database. When `TODOS_TABLE` is missing, it throws round 3, Q2's message: `DATABASE must be local, e2e, staging or prod (see .env.example)`.
- The template's articles table name does the same with `ARTICLES_TABLE`.

What the developer sees doesn't change: the dev server with no `DATABASE` stops with the `DATABASE` message.

➡️ Yes: the table name checks the Resource's variable, and the database part checks only `DATABASE`.

**Answer:**
As recommended

---

❓ **Q2** - **Rules**: These are the behaviors that the design makes true. Is each rule right, and is any rule missing?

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

➡️ Yes, these rules are right and complete.

**Answer:**
Yes

---

❓ **Q3** - **Builder's discretion**: The builder decides these alone, with the values below. Do you want to set any of them yourself?

- **Files:** the database part in `api/src/database/database.ts`. The todos table name in `api/src/resources/todos/todos-table.ts`, next to the Repository, so that the template's `articles-table.ts` sits next to its own Repository. The three old files go, with their tests.
- **Names:** `readDatabase(env)` reads the environment. `databaseClient(database)` gives the client and whether an AWS sign-in is needed. `todosTable(database)` gives the table name, the client and the sign-in need together.
- **The database's type:** the string union `"local" | "e2e" | "staging" | "prod" | "deployed"`.
- **The client:** a `DynamoDBClient`, new at each call. A caller that needs a document client wraps it with `DynamoDBDocumentClient.from`, as the callers do today.
- **The table names:** built from the pattern `tdl-<name>-<resource>`, not listed one by one.
- **`.env.example`:** the `DATABASE` comment gets one line for `e2e`, which says that `pnpm test:e2e` sets it.
- **A leftover `TODOS_TABLE` in an old `.env`:** no warning in code. `docs/local-development.md` says that the setting is no longer used and can be deleted.
- **Tests:** unit tests for the new files in `api/tests/`, with the same folders as `api/src/`, one test for each rule above that the files decide.

Everything else, the builder decides alone.

➡️ Yes, keep all eight values.

**Answer:**
Yes

---
