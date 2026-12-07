# Round 2 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **How the e2e run chooses its table**: Should a new `DATABASE` value, `e2e`, choose DynamoDB Local with the table `tdl-e2e-todos`?

Today `e2e/playwright.config.ts` sets `TODOS_TABLE: "tdl-e2e-todos"` and `DATABASE: "local"` for its `pnpm db:reset && pnpm dev`. `TODOS_TABLE` leaves `.env`, so the e2e run needs another way to choose its table. The options:

- **A. `DATABASE=e2e`.** The module knows four local or AWS choices: `local` (`tdl-dev-todos`), `e2e` (`tdl-e2e-todos`), `staging` and `prod`. `playwright.config.ts` sets `DATABASE: "e2e"` and no `TODOS_TABLE`. One setting chooses the table everywhere, as ADR 0008 wants. `pnpm invoke` still accepts only `local`, as `INTENT.md` requires.
- **B. Keep `TODOS_TABLE` as a local-only override.** `.env.example` drops it, but `playwright.config.ts` still sets it. The Goal says that the module reads `TODOS_TABLE` only in the deployed Lambda, so option B conflicts with the Goal.
- **C. A new variable, such as `LOCAL_TABLE=e2e`.** Two settings again choose one table, which ADR 0008 rejected.

➡️ Yes, option A: `DATABASE=e2e`.

**Answer:**
A

---

❓ **Q2** - **Who reads the environment**: Should the module have two functions, one that reads the environment and one that turns a database into a table, a client and a sign-in need?

Today each caller reads `process.env` itself and passes raw strings to `todosTableName` and `dynamoDbClientConfig`. Reset Local Database and Seed Staging don't follow `DATABASE`: each always uses one place, whatever `.env` says.

The proposal:

1. The module names each database the API can use: `local`, `e2e` (if Q1 is A), `staging`, `prod`, and the **deployed** database. The deployed database is the Lambda's case: no `DATABASE`, and the table from `TODOS_TABLE`, which Terraform sets.
2. The first function reads the environment and returns the database. A `DATABASE` value gives that database, and an unknown value is an error. No `DATABASE` gives the deployed database, and a missing `TODOS_TABLE` is then an error.
3. The second function takes a database and returns the table name, a DynamoDB client and whether an AWS sign-in is needed.
4. The callers:
   - The Repository calls both functions with `process.env`.
   - The dev server calls the first function, and refuses the deployed database with today's message, `DATABASE must be local, staging or prod (see .env.example)` (with `e2e` added if Q1 is A).
   - Seed Staging calls only the second function, with `staging`.
   - Reset Local Database: round 3 asks how it chooses between `local` and `e2e`.

The other options:

- **B. The module reads `process.env` once, when it is imported, and exports the answer.** Reset Local Database and Seed Staging can't then ask for their own fixed place, and each test must change `process.env` before the import.
- **C. Keep today's shape: each caller reads `process.env` and passes raw strings.** The rule for `DATABASE` stays spread over the callers.

➡️ Yes, the two functions, as proposed.

**Answer:**
Yes

---

❓ **Q3** - **What the Resource template copies**: Should the module have a database part with no Resource in it, and a table name for each Resource, so that the template's articles Repository reuses the database part?

Today the template in `docs/adding-and-removing-resources.md`, section 2, reads `ARTICLES_TABLE` and calls `new DynamoDBClient()`. An articles Resource built from it ignores `DATABASE`. So with `DATABASE=staging`, the articles routes would use DynamoDB's default region and whatever `ARTICLES_TABLE` says.

The todos names follow one pattern: `tdl-<name>-todos`, where the name is `dev` for `local`, and `e2e`, `staging` or `prod` for the others. The options:

- **A. Two parts.** The database part answers "which database, which client, is a sign-in needed". It has no Resource in it. The table name for each Resource comes from the pattern, or from the Resource's own variable (`TODOS_TABLE`, `ARTICLES_TABLE`) for the deployed database. The template's articles Repository asks the database part for the client, and builds `tdl-<name>-articles` the same way. The rule of ADR 0008 then lives in one place for every Resource.
- **B. One todos-only module.** The template tells a new Resource to copy the module as an articles module. Each Resource then has its own copy of the `DATABASE` rule, which is the problem that this feature fixes.
- **C. Defer the template to a follow-up.** The template keeps `new DynamoDBClient()` until a second Resource exists. A Resource built from it before then ignores ADR 0008.

Option A doesn't conflict with round 1, Q3. That item ruled out one module that serves every Resource's table. Option A shares only the database part, and each Resource keeps its own table name.

📏 **Scope:** Option A splits the module into two parts, but adds no page, endpoint or table.
   **Now:** the template becomes correct at once. The database part costs one more small file.
   **Follow-up:** option C saves that file now. The first new Resource then copies a template that breaks ADR 0008, unless someone remembers this follow-up.

➡️ Yes, option A: a database part with no Resource in it, and a table name for each Resource.

**Answer:**
A

---
