# Spec review: ticket 03 (The Seed writes under `SEED_OWNER_ID`)

Base: 767f235. Commit: cbb25d0. No rulings.

The production code meets the ticket. `seedOwnerId` throws the exact message for a missing or empty value. `reset-local-db.ts:26` reads it at module load, before anything touches DynamoDB Local. `seed-staging.ts:83` reads it before the login check and the warning. The delete filters on the two owner IDs. The warning names both IDs. The e2e config sets `e2e-user`. Docs step 6, the glossary and `structure.md` are updated. The `todos.ts` comment no longer names `DEMO_OWNER_ID`. I found no scope creep: the `invoke-event.ts` change reuses the new helper and does not change behavior.

Note: none of the ticket's boxes are ticked, so I checked each scenario against its test.

All the gaps below are in the tests. The code behaves correctly, so no severity class applies. All the findings are `new`.

## F1 | partial | new | - | api/tests/database/seed-staging.test.ts:45
Criterion: "Seed Staging keeps other Users' Todos ... the 2 Demo Owner's Todos and the 4 old Todos ... are gone. The six Demo Todos are written under `7c1e9a52-…`. Bob's 3 Todos stay."
The test calls only `deleteSeedOwnersTodos`. It checks the deletes and Bob's 3 Todos, but not the six Demo Todos written under the owner. `write-todos-seed.test.ts` checks the write in isolation. No test covers the full Then.

## F2 | partial | new | - | api/tests/database/seed-owner.test.ts:12
Criterion: "Seed Staging without the setting ... the same message, before the warning and the yes. Staging's table doesn't change."
The test checks only that `seedOwnerId(undefined)` throws. No test shows that `seedStaging` stops before the warning, the yes or any AWS call. The order at `api/dev/seed-staging.ts:83` is untested. This is seam drift: the helper is tested, but the command's function is not.

## F3 | partial | new | - | api/tests/database/seed-owner.test.ts:12
Criteria: "Reset without the setting ... It stops before it deletes the table, so the table doesn't change", and "An empty value".
Only the helper is tested. Nothing checks that `reset-local-db.ts` throws before `DeleteTableCommand`. The order at `api/dev/reset-local-db.ts:26` is correct, but untested.

## F4 | partial | new | - | api/tests/database/write-todos-seed.test.ts:19
Criterion: "Reset with the setting: given `SEED_OWNER_ID=7c1e9a52-…` in the root `.env`; `pnpm db:reset`; then the local table holds the six Demo Todos, each with `owner_id` `7c1e9a52-…`."
The test passes the owner straight to `writeTodosSeed`. No test shows that the reset takes the owner from `SEED_OWNER_ID`. The checks themselves are literal values, so they are not tautological.
