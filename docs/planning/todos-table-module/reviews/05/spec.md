# Spec review: ticket 05 (commit 8aa3d96)

I checked the diff against ticket 05 and SPEC.md. No rulings apply. All the "What to build" items are present: Seed Staging uses the module, the old client settings file and its test are gone, the `.env.example` lines changed, there is an ADR 0008 note and a progress record entry, and the local-development guide and the code maps are updated. The messages keep their words. A grep for `TODOS_TABLE` outside the planning folders, the ADRs and the audits finds only deployed-Lambda uses and tests for a leftover `TODOS_TABLE`. These mentions are allowed.

## F1: partial, new. The scenario test doesn't pass the Given through the code under test

Criterion: "**Seed Staging, local in `.env`**: given `pnpm seed:staging` with `DATABASE=local`; then uses `tdl-staging-todos` in `us-east-1`."

Spec rule 12: "Seed Staging always uses the `staging` database, whatever `.env` says".

Test: `api/tests/database/seed-staging.test.ts:114-131`.

- Seed Staging chooses `"staging"` only in its `import.meta.main` block (`api/dev/seed-staging.ts:108`, `todosTable("staging", process.env)`). No test reaches that block.
- The test makes the same choice itself. `fakeStagingTodosTable(env)` (line 91) calls `todosTable("staging", env)` and passes the result in as `table`.
- So the Given `{ DATABASE: "local" }` never reaches any Seed Staging code. The region check (line 127, `todosTable("staging", env).client.config.region()`) checks the module, not Seed Staging.
- If the script changed to `todosTable(readDatabase(process.env), process.env)`, every check in the test would still pass. The checks repeat the script's own choice, so they are tautological for rule 12.
- The literal checks of the warning and of `TableName` only show that `seedStaging` uses the table that it receives.
- Spec seam 2 says "Each `DATABASE` check of a script stays a small exported function that takes the environment". The reset follows this pattern. Seed Staging has no such exported function, so this is seam drift.
- Fix: export a function, for example `seedStagingTable(env)`, that the script calls. Then test that function with `DATABASE=local` and check the name `tdl-staging-todos` and the region `us-east-1` as literals.
- Severity: none applies yet, because the current code is correct. The rule is unprotected. A regression would send Seed Staging's deletes to a table that `.env` chooses.

## Other checks

- Invariant 5: the order and the words are unchanged. `noTableMessage(name)` gives the same text for `tdl-staging-todos`.
- "Don't" list: there is no warning code for a leftover `TODOS_TABLE`, no `LOCAL_TABLE`, and no change to Terraform or to the `.env` loading.
- There is no scope creep. The comment edits in `reset-local-db.ts` and `create-todo.test.ts` belong to the cleanup of `TODOS_TABLE` mentions.
- The ticket's own "Status: in-progress" line in the diff differs from the working tree ("in-review"). This is a planning-file change and has no effect on the code.
