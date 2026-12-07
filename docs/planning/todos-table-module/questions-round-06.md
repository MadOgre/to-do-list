# Round 6 questions: the final round

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

## The shared-understanding summary

**Outcome.** A developer finds the answer to "which todos table does this code use, and is the table in DynamoDB Local or in AWS?" in one module. The Repository, the dev server, Reset Local Database and Seed Staging take the table name, the DynamoDB client and the AWS sign-in need from that module. Nobody sets the local table's name in `.env`.

**The module.** The module has two parts. The database part, `api/src/database/database.ts`, reads `DATABASE` and names no Resource. It knows five databases: `local`, `e2e`, `staging`, `prod`, and the deployed database (no `DATABASE`, as in the Lambda). For each database, it gives a DynamoDB client and whether an AWS sign-in is needed. The todos table name, `api/src/resources/todos/todos-table.ts`, builds `tdl-<name>-todos`, with `dev` as the name for `local`. For the deployed database, it takes `TODOS_TABLE`. A missing `DATABASE` and `TODOS_TABLE`, an unknown `DATABASE` or an empty `DATABASE` gives one message: `DATABASE must be local, e2e, staging or prod (see .env.example)`.

**The callers.** The Repository asks the module at import time, as today. The dev server accepts the four named databases and refuses the deployed one. It checks the sign-in with the module's client. `pnpm invoke` still accepts only `local`. Reset Local Database follows `DATABASE`: `e2e` resets `tdl-e2e-todos`, and every other accepted value resets `tdl-dev-todos`, always in DynamoDB Local. Seed Staging always uses the `staging` database. The e2e run sets `DATABASE=e2e`, and `TODOS_TABLE` leaves `.env.example` and `playwright.config.ts`. The Resource template's articles Repository uses the database part and its own table name, so a new Resource follows ADR 0008.

**Out of scope.** The Repository keeps building its table at import, and the Route Handler tests keep mocking it: candidate 4 changes both. The local auth adapter stays with candidate 3. Terraform, the Lambda's environment and the table names don't change.

**Invariants.** The ten items of round 1, Q4 stay true, with the Constraints of `INTENT.md`. Among them: the e2e run never touches `tdl-dev-todos` or AWS, the dev server's sign-in messages and the `prod` warning stay, Seed Staging keeps its order and its words, and CI's e2e job still works after `cp .env.example .env`.

---

❓ **Q1** - **ADR candidates**: Which of these decisions should get an ADR?

- **A. The local table names are constants, and `DATABASE=e2e` chooses the e2e table.** Only the deployed Lambda reads `TODOS_TABLE`. This changes a sentence of ADR 0008 ("`TODOS_TABLE` applies only to `DATABASE=local`") and of ADR 0003 (the e2e run's `TODOS_TABLE=tdl-e2e-todos`). Undoing this would bring `TODOS_TABLE` back into `.env` and the e2e config, with two settings to keep in step for local work. The ADR would be `docs/adr/0018-…`, and ADR 0008 and ADR 0003 would each get an update note that points to it.
- **B. The database part is shared, and each Resource builds its own table name from `tdl-<name>-<resource>`.** Undoing this would give each new Resource its own copy of the `DATABASE` rule. The Resource template already shows the pattern, so a future reader finds it there.

Not candidates: the empty `DATABASE` as an unknown value (small, and easy to change), and the Repository's table at import time (candidate 4 changes it soon).

➡️ Write an ADR for A only. B stays in `decisions.md` and in the template.

**Answer:**
as recommended

---

❓ **Q2** - **Confirmation**: Is this the shared understanding?

➡️ Yes.

**Answer:**
Yes

---
