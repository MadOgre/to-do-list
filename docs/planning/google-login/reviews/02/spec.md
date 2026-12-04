# Spec review: ticket 02, The Route Handlers use the token's Owner

Diff: commit 5a51a1c against base 767f235. Judged against ticket 02. No rulings file.

## Summary

The diff meets the ticket's build scope. `readOwnerId` (`api/src/route-handler-tools/owner.ts`) reads `sub` from the JWT authorizer claims. All five Route Handlers pass it to the Repository. `DEMO_OWNER_ID` is removed. The diff adds no token check and no handling for a missing `sub`. `pnpm invoke` puts `SEED_OWNER_ID` into the claims through `withOwner`, and stops with the exact message when the value is missing or empty. `.env.example`, `docs/local-development.md`, `api/CLAUDE.md` and `docs/structure.md` are updated. `docs/logging.md` doesn't name the Demo Owner. The e2e tests create their own Todos, so `e2e-user` doesn't need the Seed. I didn't run them. I found no scope creep.

## Findings

**F1 | partial | new | - | api/tests/resources/todos/route-handlers/list-todos.test.ts:13-24 (also delete-todo.test.ts:396-403, set-todo-completed.test.ts:466-474, clear-completed-todos.test.ts, create-todo.test.ts)**

Criteria:
- "the response holds only Ana's Todos, not `todo-b1`"
- "`todo-b1` doesn't change"
- "`todo-b1` still exists in Bob's list"
- "only Ana's completed Todo is gone"
- "Bob's list doesn't show it"

Each test checks only `toHaveBeenCalledWith("sub-ana", ...)` on a mocked Repository. The ticket's seam says, "The tests check the owner ID that the Repository gets," so the main check is at the agreed seam. The second half of each Then is still unchecked:
- In the list test, the mocked list never holds `todo-b1`, so "not `todo-b1`" can't fail.
- Only the Repository's `owner_id` partition key makes another User's Todo invisible or unchanged. `api/tests/resources/todos/` has no Repository test.

The caller decides whether the seam's wording accepts this gap. The isolation itself is unverified.

**F2 | wrong | new | - | api/dev/seeds/todos.ts:4**

Criterion: "No code reads the Demo Owner's ID any more. The Seed's data may still name `"demo-owner"`."

The comment still says "The Demo Owner's ID is DEMO_OWNER_ID in src/resources/todos/todos-repository.ts". The diff deletes that constant, so the comment points to code that no longer exists.

## Notes (not findings)

- The new delete test (delete-todo.test.ts:396) repeats the existing "deletes the Todo" test with only another ID. It adds little, but it matches the criterion as written.
- ADR 0003 still names `DEMO_OWNER_ID`. That text is a historical record, so I don't report it.
