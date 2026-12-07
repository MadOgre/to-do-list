# Round 3 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **How Reset Local Database chooses its table**: Should Reset Local Database take its table from `DATABASE`, reset `tdl-dev-todos` for `staging` and `prod`, and stop for a missing or unknown `DATABASE`?

Today `resetLocalDb` in `api/dev/reset-local-db.ts` ignores `DATABASE` and resets the table that `TODOS_TABLE` names, always in DynamoDB Local. The e2e run calls `pnpm db:reset` with its own environment, and the developer calls it with the root `.env`. Without `TODOS_TABLE`, the reset needs another way to know whether it resets `tdl-dev-todos` or `tdl-e2e-todos`. The options:

- **A. From `DATABASE`, through the module's first function.** `local` resets `tdl-dev-todos`, and `e2e` resets `tdl-e2e-todos`. `staging` and `prod` reset `tdl-dev-todos`, as today: a developer who works against Staging can still reset the local table, and the reset never reaches AWS. A missing or unknown `DATABASE` stops the reset with the dev server's message, before DynamoDB Local starts. The reset's message already names the table: `Reset tdl-dev-todos: 6 Todos written.`
- **B. Like A, but `staging` and `prod` stop the reset** with a message such as `pnpm db:reset runs only with DATABASE=local or e2e`. A developer who works against Staging must change `.env` to reset the local table.
- **C. A command-line argument,** such as `pnpm db:reset e2e`. The reset ignores `DATABASE`. The e2e run's command in `playwright.config.ts` changes, and the table has two ways to be chosen.

➡️ Yes, option A.

**Answer:**
As recommended

---

❓ **Q2** - **The message when DATABASE is missing in the dev server**: Should the module's first function give the dev server's message, `DATABASE must be local, e2e, staging or prod (see .env.example)`, when both `DATABASE` and `TODOS_TABLE` are missing?

The dev server imports the Repository before its own `DATABASE` check runs. `api/dev/server.ts`, line 9, imports `handler` from `src/index.ts`, and that import chain reaches `todos-repository.ts` through `src/router/handler-registry.ts`. JavaScript runs an imported module's top level before the importing file's own code. So the Repository's call to the module runs first.

Today a missing `DATABASE` still works in the Repository, because `.env` has `TODOS_TABLE`. Then `devDatabase` in `server.ts` stops the server with the clear message. After this feature, `.env` has no `TODOS_TABLE`. The Repository's call then fails first, with the deployed database's error about `TODOS_TABLE`. That error points the developer at the wrong setting. The options:

- **A. One message for both cases.** When `DATABASE` and `TODOS_TABLE` are both missing, the first function throws `DATABASE must be local, e2e, staging or prod (see .env.example)`. In the deployed Lambda, Terraform always sets `TODOS_TABLE` (`infra/modules/app/main.tf`, line 88), so the Lambda never sees this message.
- **B. The Repository builds its table at the first request, not at import.** The dev server's check then runs first. This changes the Repository's shape, which round 1, Q3 left to candidate 4.
- **C. Keep the `TODOS_TABLE` message.** The developer reads "TODOS_TABLE environment variable must be set", although `.env.example` no longer has `TODOS_TABLE`.

➡️ Yes, option A.

**Answer:**
As recommended

---

❓ **Q3** - **A glossary term for the database**: Should `GLOSSARY.md` get the term below, in the "Environments" section?

The design now speaks of "the database" in many places: `local`, `e2e`, `staging`, `prod` and the deployed database. `GLOSSARY.md` has no term for this, and "Environment" means only a copy of the app in AWS.

```markdown
**Database**:
The set of tables that the API reads and writes: the dev or the e2e tables in DynamoDB Local, or the tables of an Environment in AWS. Locally, `DATABASE` names it.
_Avoid_: backend, store, target
```

➡️ Yes, add the term as written.

**Answer:**
Yes

---
