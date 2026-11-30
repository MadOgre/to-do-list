# Spec review: ticket 06, the Seed's write loop becomes a shared function

Commit: 598bb23. Branch base: 8260c72. Rulings: none for ticket 06.

## Result

The diff meets the ticket. There are no behavior findings.

- "The function takes a document client and a table name, writes every Todo of `TODOS_SEED` with its fixed ID, and returns how many Todos it wrote." `api/dev/seeds/write-todos-seed.ts:7-15` has the loop from `reset-local-db.ts`, unchanged: the same `PutCommand`, the same `Item: { owner_id: ownerId, ...todo }`, and the same count.
- "Reset Local Database then prints the same line as today." `api/dev/reset-local-db.ts:115-117` prints the same line with the returned count.
- "it keeps `dynamoDbClientConfig("local")` (invariant 2)." `api/dev/reset-local-db.ts:87` is unchanged.
- "records any new file in `docs/structure.md`." `docs/structure.md:325-327` records the new file.
- The Pattern says "don't copy anything else out of the script". The diff obeys it: the new file has only the loop.
- Testing acceptance criteria: "None: prefactoring ticket." There are no scenario tests to check, and the diff adds no tests, so no test is tautological. The diff has no seam drift, because the ticket has no seam.
- There is no scope creep.

## Findings

### F1: The comment names a caller that doesn't exist yet

- Label: `wrong` (a comment only, not behavior). Provenance: `new`. Severity class: none.
- Location: `api/dev/seeds/write-todos-seed.ts:5`.
- The comment says "Reset Local Database and Seed Staging both call it". Seed Staging comes in ticket 07, so today only Reset Local Database calls the function. `docs/structure.md:327` is correct: "Reset Local Database calls it". Ticket 07 can make the comment true. Another fix is to change the comment now and update it in ticket 07.

## Not checked by reading

These acceptance criteria need a run: "`pnpm db:reset` prints the same line as before, with 6 Todos written", "The existing unit tests pass", and the commit checks. The code doesn't change the printed line or the Seed, so the 6 Todos stay the same.
