# 03 - The Seed writes under `SEED_OWNER_ID`

**Status:** todo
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

- [ ] **Reset with the setting**: given `SEED_OWNER_ID=7c1e9a52-…` in the root `.env`; `pnpm db:reset`; then the local table holds the six Demo Todos, each with `owner_id` `7c1e9a52-…`.
- [ ] **Reset without the setting**: given no `SEED_OWNER_ID`; `pnpm db:reset`; then the command stops with "SEED_OWNER_ID must be set in the root .env (see .env.example)". It stops before it deletes the table, so the table doesn't change.
- [ ] **An empty value**: given `SEED_OWNER_ID=`; then the same as without the setting.
- [ ] **Seed Staging without the setting**: given no `SEED_OWNER_ID`; `pnpm seed:staging`; then the same message, before the warning and the yes. Staging's table doesn't change.
- [ ] **Seed Staging keeps other Users' Todos**: given Staging holds 3 Todos of `sub-bob`, 2 of `"demo-owner"` and 4 of `SEED_OWNER_ID=7c1e9a52-…`; `pnpm seed:staging`, and the developer answers yes; then the 2 Demo Owner's Todos and the 4 old Todos of `7c1e9a52-…` are gone. The six Demo Todos are written under `7c1e9a52-…`. Bob's 3 Todos stay.

## Acceptance criteria

- [ ] The warning of `pnpm seed:staging` names the two owner IDs that it deletes.
- [ ] The e2e config sets `SEED_OWNER_ID: "e2e-user"`, and the e2e tests pass.
- [ ] First-time setup step 7: `docs/local-development.md` tells the developer to set `SEED_OWNER_ID` in the root `.env`, with the details of the step.
- [ ] The glossary's **Seed**, **Demo Todos** and **Seed Staging** entries still match what the commands do.
- [ ] `docs/structure.md` lists each new file.
- [ ] The commit checks in `docs/agents/verification.md` pass.

## Notes

From ticket 02's review (F2): a comment in `api/dev/seeds/todos.ts` still names the removed `DEMO_OWNER_ID` constant. Fix the comment when you change the Seed.
