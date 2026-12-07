# Spec review round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Does reviewer A's reading match your intent?**: Reviewer A read only the spec, with the Then cells hidden. Reviewer A would build this:

> I would build one database module with two steps. `readDatabase(env)` maps `DATABASE` to `local`, `e2e`, `staging`, `prod` or `deployed`. It throws on an unknown value. `databaseClient(database)` gives a DynamoDBClient and a sign-in-needed flag. `todosTable(database)` gives the table name, the client and the flag, with the name built as `tdl-<dev|e2e|staging|prod>-todos`. For `deployed`, the name comes from `TODOS_TABLE`, and a missing `TODOS_TABLE` throws the rule 6 message.
>
> The Repository calls both steps with `process.env`. The dev server refuses `deployed`, and checks the AWS sign-in only for staging and prod. `pnpm invoke` accepts only `local`. Reset Local Database reads `DATABASE`, resets `tdl-dev-todos` or `tdl-e2e-todos` in DynamoDB Local, and stops on a missing or unknown value before DynamoDB Local starts. Seed Staging uses `todosTable("staging")`. The e2e config sets `DATABASE=e2e` and no `TODOS_TABLE`. `TODOS_TABLE` leaves `.env.example`. The template and the docs change, and ADR 0008 and ADR 0003 get update notes.

"Rule 6" is rule 6 in `SPEC.md`, `## Behavior`: the stop with `DATABASE must be local, e2e, staging or prod (see .env.example)`.

- A. Yes, the reading matches my intent.
- B. No. Tell Claude what differs.

➡️ A. Reviewer B's reading says the same things. Every prediction of both reviewers matched the spec, except the empty `DATABASE` case. The spec now says that case outright.

**Answer:**
Yes

---

❓ **Q2** - **How should the builder check the seven items that no test seam reaches?**: Seven items live in the scripts' top-level code. No unit test can reach that code without a start of the server, Java or AWS. `decisions.md`, `## Verified Another Way`, doesn't list them. Six items are scenarios in `SPEC.md`, `## Behavior`:

- "Dev server, e2e", "Dev server, prod", "Dev server, staging, not signed in" and "Dev server, local, not signed in" (rules 8 to 10 table).
- "Invoke, local" (rules 8 to 10 table).
- "Offline, staging in `.env`" (rules 12 to 14 table).

The seventh item is rule 9: the dev server's sign-in check uses the module's client. Today `api/dev/server.ts` checks with `new DynamoDBClient()`, not with the client settings for `DATABASE`.

Both reviewers raised this gap. It is Open Question 1 in `SPEC.md`.

- A. The code review checks them, as it checks the template.
- B. A manual check at the end of the feature, with a numbered checklist.
- C. Both A and B.

➡️ C. The code review sees rule 9's client, which no run shows. The manual check sees the printed messages and the tables, which the review can't run.

**Answer:**
as recommended

---

❓ **Q3** - **Should the builder fix the stale comment in the CI workflow?**: The e2e job in `.github/workflows/pr-checks.yml` has this comment: "pnpm db:reset and pnpm dev read the root .env. The e2e run sets its own table and DATABASE=local over it." After this feature, the e2e run sets `DATABASE=e2e` and no table. So the comment is wrong. The docs list in `decisions.md`, "Smallest useful version", item 5, doesn't name the workflow. The comment change doesn't change the job's steps, so invariant 10 in `SPEC.md` (CI's e2e job keeps working with `cp .env.example .env`) still holds.

It is Open Question 2 in `SPEC.md`.

- A. Yes, fix the comment as part of the docs item.
- B. No, leave the workflow unchanged.

➡️ A. The docs item's goal is that every doc says the new truth, and a wrong comment misleads the next reader.

**Answer:**
as recommended

---
