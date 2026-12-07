# Round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Outcome**: Which sentence says what is true when this feature ships?

The "user" here is a developer who works on the API. `INTENT.md`'s Goal gives the outcome below.

➡️ A developer finds the answer to "which todos table does this code use, and is the table in DynamoDB Local or in AWS?" in one module. The Repository, the dev server, Reset Local Database and Seed Staging all take the table name, the DynamoDB client and the AWS sign-in need from that module. Nobody sets the local table's name in `.env`.

**Answer:**
Yes

---

❓ **Q2** - **Smallest useful version**: Is the list below the least that delivers the outcome?

1. One new module in `api/src/database/` replaces `todos-table-name.ts`, `dynamodb-client-config.ts` and the `DATABASE` checks in `api/dev/dev-database.ts`. The module gives the table name, a DynamoDB client, and whether an AWS sign-in is needed.
2. The four callers use the module:
   - The Repository (`todos-repository.ts`, lines 20 to 29) stops combining two modules itself.
   - The dev server (`server.ts`, line 36) checks the sign-in with the module's client, not with `new DynamoDBClient()`.
   - Reset Local Database (`reset-local-db.ts`, lines 127 to 130) stops reading `TODOS_TABLE`.
   - Seed Staging (`seed-staging.ts`, lines 15, 21, 24 and 111) stops naming `tdl-staging-todos` itself, in its code and in its messages.
3. `TODOS_TABLE` leaves `.env.example`. The local table `tdl-dev-todos` becomes a constant in code. The e2e run gets another way to choose `tdl-e2e-todos` (round 2 asks how).
4. The template for a new Resource in `docs/adding-and-removing-resources.md`, sections 2 and 7, uses the module's pattern, so a new Resource follows ADR 0008.
5. The docs follow: ADR 0008 gets an update note, and `api/CLAUDE.md`, `docs/structure.md`, `docs/local-development.md`, `e2e/CLAUDE.md` and `docs/architecture-review/progress.md` say the new truth.

➡️ Yes, these five items.

**Answer:**
Yes

---

❓ **Q3** - **Out of scope**: Should this feature leave out each item below, even though someone could expect it?

- **The Repository receives its table as a parameter** (candidate 4's need). Today the Repository builds its table when it is imported, from `process.env`. This feature keeps that shape: the Repository asks the module at import time. Candidate 4 changes the Repository so that a test can give it a table, and adds the tests against DynamoDB Local.
- **New Repository tests against DynamoDB Local** (candidate 4). The Route Handler tests keep `vi.mock` of the whole Repository.
- **The local auth adapter** (candidate 3). `DEV_AUTH` stays a separate check in `api/dev/dev-auth.ts`.
- **One module for every Resource's table.** The module answers only for the todos table. The Resource template shows how a second Resource copies the pattern, but no shared code serves two Resources yet.
- **A change to Terraform, to the Lambda's environment, or to the table names.** `INTENT.md`'s Constraints already rule these out.

➡️ Yes, all five stay out of scope.

**Answer:**
Yes

---

❓ **Q4** - **Invariants**: Which existing behavior must this feature not change? `INTENT.md`'s Constraints already hold the table names, the `DATABASE=prod` warning, `pnpm invoke`'s refusal, the deployed Lambda, and the rule that Reset Local Database and Seed Staging each reach only one place. The list below adds the rest. Add or remove items in your answer.

1. The dev server stops at startup when `DATABASE` is missing or unknown, before it serves a request (`api/dev/dev-database.ts`, `devDatabase`).
2. DynamoDB Local is at `http://localhost:8000`, with the fake region `local` and the fake credentials `local`/`local`. So `DATABASE=local` never needs an AWS sign-in (`api/src/database/dynamodb-client-config.ts`).
3. `DATABASE=staging` and `DATABASE=prod` use the region `us-east-1` (`dynamodb-client-config.ts`).
4. The dev server prints its "Not logged in to AWS" message at startup and on a sign-in error during a request, only when the table is in AWS. The server keeps running (`api/dev/server.ts`, lines 29 to 40 and 182 to 189).
5. Seed Staging keeps its order and its words: the `SEED_OWNER_ID` check, then the sign-in and table check, then the warning, then exactly `yes`. Its messages keep naming `tdl-staging-todos` (`api/dev/seed-staging.ts`).
6. Reset Local Database starts DynamoDB Local when nothing answers on port 8000, and stops it at the end, also after a failure (`api/dev/reset-local-db.ts`, `resetLocalDb`).
7. The e2e run uses its own table, `tdl-e2e-todos`, and never touches `tdl-dev-todos` or AWS (`e2e/playwright.config.ts`, ADR 0003).
8. `pnpm dev:offline` always uses DynamoDB Local, whatever `.env` says (`package.json`, script `dev:offline`).
9. The Repository's exported functions keep their names, parameters and results, so the Route Handlers and their tests don't change (`api/src/resources/todos/todos-repository.ts`).
10. CI's e2e job keeps working with `cp .env.example .env` and no other setup (`.github/workflows/pr-checks.yml`, job `e2e`).

➡️ Yes, keep all ten items.

**Answer:**
Yes

---

❓ **Q5** - **Extra rounds**: Should the session run the extra rounds as recommended below?

- **Scenarios round: run it.** The module answers one question for many inputs: each `DATABASE` value (`local`, `staging`, `prod`, none, unknown, and the new e2e choice) for each caller. A wrong answer sends a write to the wrong table, maybe to Production. A short table of examples for each input pins the results, so the builder doesn't decide them alone.
- **Prior art question: skip it.** The closest existing code is the three small modules that this feature replaces. No other module in the project chooses a database. The Resource template follows this module, not the other way round.

➡️ Yes: run the scenarios round, and skip the prior art question.

**Answer:**
Yes

---
