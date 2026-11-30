# 06 - The Seed's write loop becomes a shared function

**Status:** done
**Blocked by:** None
**Model:** sonnet
**Skills:** None
**Pattern:** `api/dev/reset-local-db.ts`: copy the `TODOS_SEED` loop with `PutCommand` and its count exactly as it is; don't copy anything else out of the script, such as starting DynamoDB Local or creating the table.

## What to build

A prefactoring. Reset Local Database writes the Seed through a new exported function. The function takes a document client and a table name, writes every Todo of `TODOS_SEED` with its fixed ID, and returns how many Todos it wrote. Reset Local Database then prints the same line as today, with the count that the function returns.

Seed Staging (ticket 07) then calls the same function, so a later change to the Seed reaches both commands. The builder picks where the function lives, and records any new file in `docs/structure.md`.

## Seam under test

None: a prefactoring ticket. `pnpm db:reset` gives the same result as before.

## Do not

- Don't change what Reset Local Database does or prints.
- Don't let Reset Local Database reach AWS: it keeps `dynamoDbClientConfig("local")` (invariant 2).
- Don't change the Seed's Todos or their IDs.

## Testing acceptance criteria

None: prefactoring ticket.

## Acceptance criteria

- [x] `pnpm db:reset` prints the same line as before, with 6 Todos written, and the local app shows the six Demo Todos.
- [x] The existing unit tests pass.
- [x] The commit checks of `docs/agents/verification.md` pass: lint and the type check on the committed files.

## Notes

Base: acf9bac7aa0d7e14ce7794aa9fc0f8931531deb3

Review (no fix round needed; reports in `reviews/06/`):
- Accepted, non-blocking: Standards S1 and Spec F1, the same finding. The function's comment says that Seed Staging calls it, and no caller exists yet. Ticket 07 adds the caller.
- Deferred: 0.
- Checks: the developer ran `pnpm db:reset` (6 Todos written, the same line as before) and saw the six Demo Todos. The API unit tests, lint and the type check passed.

Handoff for later tickets:
- `writeTodosSeed(documentClient, tableName): Promise<number>` is in `api/dev/seeds/write-todos-seed.ts`. From `api/dev/`, import it from `./seeds/write-todos-seed.ts`.
- The caller builds the `DynamoDBDocumentClient`. Seed Staging uses `dynamoDbClientConfig("staging")`.
- This commit also holds ruling 05 (the custom domain) in `rulings.md`, `decisions.md` and `SPEC.md`.
