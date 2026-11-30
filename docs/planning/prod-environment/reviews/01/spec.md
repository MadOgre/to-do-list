# Spec review: ticket 01 (local tools accept `DATABASE=prod`)

Diff: commit 526489e against base 1a448d0. Rulings: none.

## Summary

The diff builds rules 9, 11, 12, 13 and 17 at seam 1. The tests check literal values (`{ region: "us-east-1" }`, `"tdl-prod-todos"`, the exact error strings). None of them computes its expected value the way the code does. `todosTableName` returns a fixed table for `staging` and `prod` whatever `TODOS_TABLE` says, and throws the old error only for `local` and for no `DATABASE`. `pnpm invoke` calls `checkInvokeDatabase` before it imports the bundle, so the check stops it before the function runs. `pnpm invoke` reads `.env` through `--env-file=../.env`. `db:reset` and `seed:staging` are unchanged (invariant 4). The e2e config keeps `DATABASE=local` (invariant 6). The startup warning for rule 10 matches the spec text exactly, and the ticket leaves rule 10 to a manual check. I found no scope creep.

## Findings

### F1: partial, new, no severity class
`docs/adding-and-removing-resources.md:285`

Criterion: "`.env.example`, ADR 0008, `docs/adding-and-removing-resources.md`, ... match the new behavior."

The new sentence says "With `DATABASE=staging`, the dev server runs with your credentials, so a missing permission works locally and fails only in AWS." `DATABASE=prod` also runs with the developer's credentials. The sentence therefore leaves out `prod` and does not fully match rule 9.

### F2: partial, new, no severity class
`api/tests/database/dev-database.test.ts:251`

Criterion (rule 9): "The dev server warns at startup when the developer isn't signed in to AWS, as it does for `staging`."

The named test checks only `usesAws("prod") === true`. The startup warning and the request-time login error live in the top-level code of `api/dev/server.ts:28-35`. They are gated on `NEEDS_AWS_LOGIN`, and no test covers that code. The seam allows this, because the ticket accepts exported functions in `api/dev/`. But the test checks the predicate, not the warning that the Then names. The risk is low, because the gate is one line.
