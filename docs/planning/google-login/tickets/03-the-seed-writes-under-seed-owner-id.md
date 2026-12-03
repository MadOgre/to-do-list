# 03 - The Seed writes under `SEED_OWNER_ID`

**Status:** done
**Blocked by:** 02
**Model:** sonnet
**Skills:** `tdd` for the test-first loop at the Seed commands' functions
**Pattern:** the root `.env`: copy how `SEED_OWNER_ID` comes from the root `.env`, as `DATABASE` does. `api/tests/database/seed-staging.test.ts`: copy how it tests the Seed commands' functions. Don't copy: the delete of every Todo in Staging.

## What to build

The developer sees the Demo Todos under their own User after a reset. `SEED_OWNER_ID` is required. Reset Local Database and Seed Staging write the six Demo Todos under `SEED_OWNER_ID`, and never under `"demo-owner"`.

If `SEED_OWNER_ID` is missing or empty, both commands stop with "SEED_OWNER_ID must be set in the root .env (see .env.example)". Each command stops before it changes a table. Seed Staging stops before its warning and its yes.

Seed Staging deletes only the Todos whose `owner_id` is `SEED_OWNER_ID` or `"demo-owner"`. Other Users' Todos stay. Its warning names the two owner IDs that it deletes.

The e2e config sets `SEED_OWNER_ID: "e2e-user"`, because CI has no root `.env`. `.env.example` explains how to find the Staging `sub` for a new clone.

## Seam under test

Seam 4: the Seed commands' functions, as `api/tests/database/seed-staging.test.ts` tests them today.

## Do not

- Don't fall back to `"demo-owner"` when `SEED_OWNER_ID` is missing (Rejected Alternatives: nothing reads `"demo-owner"` after this feature).
- Don't delete every Todo in Staging (Rejected Alternatives: Staging holds the Todos of every person on the test list).
- The e2e tests run only against DynamoDB Local (Invariant 10).

## Testing acceptance criteria

### Rule 18: The Seed's Owner

- [x] **Reset with the setting**: given `SEED_OWNER_ID=7c1e9a52-…` in the root `.env`; `pnpm db:reset`; then the local table holds the six Demo Todos, each with `owner_id` `7c1e9a52-…`.
- [x] **Reset without the setting**: given no `SEED_OWNER_ID`; `pnpm db:reset`; then the command stops with "SEED_OWNER_ID must be set in the root .env (see .env.example)". It stops before it deletes the table, so the table doesn't change.
- [x] **An empty value**: given `SEED_OWNER_ID=`; then the same as without the setting.
- [x] **Seed Staging without the setting**: given no `SEED_OWNER_ID`; `pnpm seed:staging`; then the same message, before the warning and the yes. Staging's table doesn't change.
- [x] **Seed Staging keeps other Users' Todos**: given Staging holds 3 Todos of `sub-bob`, 2 of `"demo-owner"` and 4 of `SEED_OWNER_ID=7c1e9a52-…`; `pnpm seed:staging`, and the developer answers yes; then the 2 Demo Owner's Todos and the 4 old Todos of `7c1e9a52-…` are gone. The six Demo Todos are written under `7c1e9a52-…`. Bob's 3 Todos stay.

## Acceptance criteria

- [x] The warning of `pnpm seed:staging` names the two owner IDs that it deletes.
- [x] The e2e config sets `SEED_OWNER_ID: "e2e-user"`, and the e2e tests pass.
- [x] First-time setup step 7: `docs/local-development.md` tells the developer to set `SEED_OWNER_ID` in the root `.env`, with the details of the step.
- [x] The glossary's **Seed**, **Demo Todos** and **Seed Staging** entries still match what the commands do.
- [x] `docs/structure.md` lists each new file.
- [x] The commit checks in `docs/agents/verification.md` pass.

## Notes

From ticket 02's review (F2): a comment in `api/dev/seeds/todos.ts` still names the removed `DEMO_OWNER_ID` constant. Fix the comment when you change the Seed.
Base: b9601dfae28462ac04f22bb273089917075b041c

Review (reviews/03/):
- Blocking: S1 (hard, new): the `SEED_OWNER_ID` comment in `.env.example` has 6 lines. The rule allows one short line for each setting. `docs/local-development.md` holds the steps, so a one-line pointer meets the ticket.
- Blocking: F1 (partial): the "keeps other Users' Todos" test doesn't check the six Demo Todos under the owner.
- Blocking: F2 (partial): no test shows that Seed Staging stops before the warning, the yes and any table change.
- Blocking: F3 (partial): no test shows that Reset stops before it deletes the table.
- Blocking: F4 (partial): no test shows that Reset reads the owner from `SEED_OWNER_ID`.
- Blocking: the acceptance criterion "the e2e tests pass" is unchecked. The builder didn't run e2e.
- Non-blocking: S2 (judgment): the import alias `requireSeedOwnerId` hides the real name.
- Non-blocking: S3 (judgment): the test fake dispatches on `constructor.name`, and `splice(-1)` removes the last item on a miss. A miss would remove another User's Todo, so the test would fail. The fake can't hide a bug.
- Fix round one: S1, F1 to F4 and the e2e run, at sonnet.
- Fix round one (48316fd): S1, F1 to F4 are fixed, and the e2e run passed 29 of 29. The builder also fixed S3. S2 stays open as non-blocking.
- Deferred: 0 findings to `observations.md`.

Handoff for the next builder:
- `seedOwnerId(value)` in `api/dev/seeds/seed-owner.ts` holds the one "SEED_OWNER_ID must be set" check. `withOwner` in `invoke-event.ts` uses it.
- `api/dev/seed-staging.ts` exports `seedStaging({ seedOwnerIdValue, client, documentClient, readLine, log })`. `api/dev/reset-local-db.ts` exports `resetTodosTable(client, documentClient, tableName, seedOwnerIdValue)`. Each script runs its command only under `import.meta.main`, which Node 26 defines.
- The e2e config sets `SEED_OWNER_ID: "e2e-user"`.
- The Seed's list is `DEMO_TODOS`. `"demo-owner"` is a private constant in `seed-staging.ts`, used only for the delete.
- Accepted: the ticket says "First-time setup step 7", but the `SEED_OWNER_ID` step is number 6. The step must come before step 7, the first `pnpm db:reset`, which stops without the setting.
