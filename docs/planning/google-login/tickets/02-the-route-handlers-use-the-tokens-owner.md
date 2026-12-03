# 02 - The Route Handlers use the token's Owner

**Status:** done
**Blocked by:** 01
**Model:** sonnet
**Skills:** `tdd` for the test-first loop at the Route Handlers' unit tests
**Pattern:** `api/src/route-handler-tools/json-body.ts`: copy a tool function like `readJsonBody`, which each Route Handler calls. `api/tests/resources/todos/route-handlers/` with `api/tests/fixtures/events.ts`: copy the `vi.mock` of the Repository and `makeEvent`. Don't copy: the body check.

## What to build

Each User sees and changes only their own Todos. Each Route Handler gets its Owner from the `sub` claim of the access token, which API Gateway's JWT authorizer puts into the event. A tool function gives each Route Handler that Owner. The Demo Owner's ID goes from the Repository and from every Route Handler.

Another User's Todo acts like a Todo that doesn't exist. `PATCH` answers `404` with the outcome `not_found`, and `DELETE` answers `204`, as today. The other User's Todo doesn't change.

`pnpm invoke` puts `SEED_OWNER_ID` from the root `.env` into the event's claims. The sample events carry no `sub`. If `SEED_OWNER_ID` is missing or empty, `pnpm invoke` stops with "SEED_OWNER_ID must be set in the root .env (see .env.example)". `.env.example` lists `SEED_OWNER_ID`.

## Seam under test

Seam 2: the Route Handlers, through their unit tests (`makeEvent` with `sub` in the claims). The browser seam can't show two Users, because e2e mode makes every request `e2e-user`. The tests check the owner ID that the Repository gets.

## Do not

- Don't check the token in Lambda, and add no token package (Rejected Alternatives: "Lambda checks the token with `aws-jwt-verify`").
- Don't add handling for an event with no `sub`. API Gateway and the dev server guarantee it. If broken: trusted, no handling (Guarantees).
- Keep each Route's method, path, request body and success response (Invariant 1).
- A change that names an older Version still fails with `version_conflict` (Invariant 2).
- Every request that reaches Lambda still logs one line with its Outcome (Invariant 8).

## Testing acceptance criteria

### Rule 11: A User sees and changes only their own Todos

- [x] **List**: given Ana sends `GET /api/todos`; then the response holds only Ana's Todos, not `todo-b1`.
  Test: `api/tests/resources/todos/route-handlers/list-todos.test.ts::answers 200 with the owner's Todos, in the repository's order`
- [x] **Create**: given Ana creates "Call mom"; then the new Todo has `owner_id` `sub-ana`. Bob's list doesn't show it.
  Test: `api/tests/resources/todos/route-handlers/create-todo.test.ts::creates the Todo and answers 201 with it`
- [x] **Complete another User's Todo**: given Ana sends `PATCH /api/todos/todo-b1`; then `404` with the outcome `not_found`, as for a Todo that doesn't exist. `todo-b1` doesn't change.
  Test: `api/tests/resources/todos/route-handlers/set-todo-completed.test.ts::answers 404 not_found for another User's Todo, which the repository doesn't find under the caller's Owner`
- [x] **Delete another User's Todo**: given Ana sends `DELETE /api/todos/todo-b1`; then `204`, as for a Todo that doesn't exist today (`api/src/resources/todos/route-handlers/delete-todo.ts`). `todo-b1` still exists in Bob's list.
  Test: `api/tests/resources/todos/route-handlers/delete-todo.test.ts::answers 204 for another User's Todo, and asks the repository to delete it only under the caller's Owner`
- [x] **Clear Completed**: given Ana and Bob each have one completed Todo; Ana clears the completed Todos; then only Ana's completed Todo is gone.
  Test: `api/tests/resources/todos/route-handlers/clear-completed-todos.test.ts::clears the Completed Todos and answers 204 for ?completed=true`

## Acceptance criteria

- [x] No code reads the Demo Owner's ID any more. The Seed's data may still name `"demo-owner"` until ticket 03.
- [x] `pnpm invoke` with `SEED_OWNER_ID` runs a sample event as that Owner. Without it, `pnpm invoke` stops with the message above.
- [x] The e2e tests pass.
- [x] `docs/local-development.md`, `docs/logging.md` (if it names the Demo Owner) and the API's routing map describe the Owner and `pnpm invoke`'s new setting.
- [x] `docs/structure.md` lists each new file.
- [x] The commit checks in `docs/agents/verification.md` pass.

## Notes

Base: 7aa8c1084df7b020099d2b2eaa3c2f153f5865ba

Review (reviews/02/): no blocking findings, so no fix round.
- Declined: F1 (partial): the scenario tests check only the Owner that the Repository gets. The ticket's seam says "The tests check the owner ID that the Repository gets."
- Non-blocking: F2 (wrong): a comment in `api/dev/seeds/todos.ts` still names the removed `DEMO_OWNER_ID`. Ticket 03 rewrites the Seed, and its Notes carry F2.
- Non-blocking: S1 (judgment): `api/tests/database/invoke-event.test.ts` doesn't mirror `api/dev/`. It copies the place of `dev-database.test.ts` and `dev-auth.test.ts`.
- Non-blocking: S2 (judgment): a vague comment on the generic in `api/dev/invoke-event.ts`.
- Deferred: 0 findings to `observations.md`.

Handoff for the next builder:
- `readOwnerId(event)` in `api/src/route-handler-tools/owner.ts` gives each Route Handler its Owner from the `sub` claim.
- `makeEvent` in `api/tests/fixtures/events.ts` takes an optional `sub`, with the default `"test-sub"`.
- `withOwner` in `api/dev/invoke-event.ts` puts `SEED_OWNER_ID` into the claims for `pnpm invoke`. `.env.example` lists `SEED_OWNER_ID`.
- The Seed's data still names `"demo-owner"`. Ticket 03 changes it.
