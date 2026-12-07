# Spec review: ticket 03 (commit eaa739b)

Judged against `tickets/03-e2e-run-repository-and-reset.md`. No rulings.

The Repository, the reset, the e2e config, the CI comment, the ADR 0003 note, the removed `todos-table-name.ts` and its test, and the three maps all match "After this ticket". Nothing in the "Do not" list is broken. No scope creep. The Local and E2e scenario tests check literal log lines. The test expectations are not tautological.

## F1 | partial | new | - | api/tests/database/reset-local-db.test.ts:265

Criterion: "**Staging in `.env`**: given `pnpm db:reset` with `DATABASE=staging`, no AWS sign-in; then prints `Reset tdl-dev-todos: 6 Todos written.`, and nothing reaches AWS."

Check: `expect(log).toHaveBeenCalledWith("Reset tdl-dev-todos: 6 Todos written.")`, through `resetWith`, which passes fake clients. The test checks only the table name. It does not check "nothing reaches AWS". The client choice is `databaseClient("local")` in `resetLocalTodosTable` (`api/dev/reset-local-db.ts:93`). That function is not exported, and no test runs it. If someone changes that line to `databaseClient(database)`, the staging reset reaches AWS and this test still passes. Fix: make the client choice testable at the reset's seam, for example as an exported function of the database. Then assert the endpoint `http://localhost:8000`, or assert that no sign-in is needed.

## F2 | partial | new | - | api/tests/database/reset-local-db.test.ts:273

Criteria: "**No DATABASE**: ... stops with `DATABASE must be ...`, and DynamoDB Local doesn't start." "**Both missing**: ... stops with the `SEED_OWNER_ID` message first ..., and DynamoDB Local doesn't start."

Checks: `expect(() => resetTableName({ SEED_OWNER_ID })).toThrow(...)` (line 274) and `expect(() => resetTableName({})).toThrow(MISSING_MESSAGE)` (line 278). The tests check the messages and their order. They do not check "DynamoDB Local doesn't start". That part depends only on the order of the top-level script code (`api/dev/reset-local-db.ts:129-130`), and no test covers that order. The code is correct today. The Then is only partly tested, and the cost is low.

## Notes, not findings

- "Dev server, e2e" is left unticked, as the ticket says it should be. The Repository's `todosTable("e2e")` gives the DynamoDB Local client, so the code supports the criterion.
- `.env.example` still has `TODOS_TABLE=tdl-dev-todos` and its outdated comment. Ticket 05 owns that change, so this is not a finding.
