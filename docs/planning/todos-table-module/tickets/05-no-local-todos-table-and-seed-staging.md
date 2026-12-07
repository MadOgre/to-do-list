# 05 - Nobody sets TODOS_TABLE locally, and Seed Staging takes its table from the module

**Status:** done
**Blocked by:** 03, 04
**Model:** sonnet
**Skills:** `tdd` for the test-first loop at Seed Staging's exported functions
**Pattern:** `api/dev/seed-staging.ts` with `api/tests/database/seed-staging.test.ts`: copy `seedStaging` with its dependencies as parameters, and the tests that run it without AWS, a terminal or a console. Keep the order of the checks and every message word for word. Don't copy the `STAGING_TABLE` constant or the table name written into the messages: the module gives the table name.

## What to build

A developer's `.env` no longer names a table, and Seed Staging takes its place from the module:

- Seed Staging asks the module for the `staging` database's table and client, whatever `.env` says. Its messages name the table that the module gives, so the table name lives in one place. The messages read the same as today.
- The old client settings file goes, with its test. After tickets 01 to 03, Seed Staging is its last user.
- `.env.example` loses `TODOS_TABLE` and its comment. The `DATABASE` comment gets one line for `e2e`, which says that `pnpm test:e2e` sets it.
- `pnpm dev:offline` keeps `DATABASE=local`. Nothing in its script changes.
- ADR 0008 gets an update note that points to ADR 0018: `TODOS_TABLE` no longer chooses among DynamoDB Local's tables.
- The local development guide says the new truth. A leftover `TODOS_TABLE` in an old `.env` is no longer used and can be deleted. The settings table loses `TODOS_TABLE` for local work. The Seed Staging steps no longer name `TODOS_TABLE`.
- The architecture review's progress record says that the feature shipped, and what changed for candidate 1, in the same commit.
- Read the API's code map, the structure file and the e2e code map once more, and delete the last mentions of a local `TODOS_TABLE`.

## Seam under test

Seam 2 of the spec's Testing Decisions: Seed Staging's exported functions, with the dependencies that they take as parameters. "Offline, staging in `.env`" is in "Verified another way".

## Do not

- Don't add a warning in code for a leftover `TODOS_TABLE`. The local development guide says that the setting is no longer used.
- Don't keep `TODOS_TABLE` as a local-only override, and don't add a new variable such as `LOCAL_TABLE`.
- Don't change how the scripts load `.env`, and don't change Terraform or the Lambda's environment.
- Invariant 5: Seed Staging keeps its order and its words: the `SEED_OWNER_ID` check, then the sign-in and table check, then the warning, then exactly `yes`. Its messages keep naming `tdl-staging-todos`.
- Invariant 8: `pnpm dev:offline` always uses DynamoDB Local, whatever `.env` says.
- Invariant 10: CI's e2e job keeps working with `cp .env.example .env` and no other setup.
- Seed Staging never reaches DynamoDB Local.

## Testing acceptance criteria

### Rules 12 to 14: Seed Staging, the e2e run, pnpm dev:offline and the template each have one fixed place

- [x] **Seed Staging, local in `.env`**: given `pnpm seed:staging` with `DATABASE=local`; then uses `tdl-staging-todos` in `us-east-1`. The warning still reads `… in the AWS table tdl-staging-todos, then writes the 6 Demo Todos under …`.
  Test: `api/tests/database/seed-staging.test.ts::Seed Staging > uses tdl-staging-todos in us-east-1, whatever DATABASE and TODOS_TABLE say` and `...::Seed Staging > names tdl-staging-todos in the warning and writes to it`
- [x] **Offline, staging in `.env`**: given `pnpm dev:offline` with `DATABASE=staging` in `.env`; then the todos routes use `tdl-dev-todos` in DynamoDB Local.

"Offline, staging in `.env`" is in "Verified another way": tick it when the code review and the manual check below check it.

## Acceptance criteria

- [x] The commit checks in the project's verification doc pass: ESLint on the committed files, and the `api` package's type check.
- [x] `pnpm test:e2e` passes with a root `.env` copied from the new `.env.example`, as CI's e2e job does. Ask the developer to stop their `pnpm dev` first, and run it as `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`.
- [x] The end-of-feature manual check passes. `/forge:implement` gives the developer a numbered checklist in chat, with each step's setup and what to see. The checklist covers these scenarios from `SPEC.md`, `## Behavior`:
  - Dev server, e2e
  - Dev server, prod
  - Dev server, staging, not signed in
  - Dev server, local, not signed in
  - Invoke, local
  - Offline, staging in `.env`

  The steps name the messages that the server prints and the table that each run uses.
- [x] No mention of a local `TODOS_TABLE` remains in the code, `.env.example` or the docs, outside the planning folders, the ADR history and the audit records.

## Notes

Base: c48ce59c94eea3a04f23396bdccff044702513fc

The developer confirmed on 2026-12-06 that their `pnpm dev` stays stopped until this ticket closes. For the e2e run, the developer chose: back up the root `.env` to the scratchpad, copy `.env.example` to `.env`, run `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`, then restore the root `.env` and check that it matches the backup.

Review (reviews/05/): 2 blocking findings fixed in round one, 1 non-blocking finding recorded, 0 deferred.
- Fixed: F1 (spec). The "Seed Staging, local in `.env`" test made the staging choice itself, so `DATABASE=local` never reached Seed Staging's code. `api/dev/seed-staging.ts` now exports `seedStagingTable(env)`, and the test passes `DATABASE=local` and a leftover `TODOS_TABLE` into it. The old test is now two tests, and the `Test:` line names both.
- Fixed: S1 (standards). A comment in `api/dev/seed-staging.ts` still named `TODOS_TABLE` in the root `.env`. The ticket's criterion forbids that mention.
- Non-blocking: S2 (standards, judgment). `deleteSeedOwnersTodos` takes two adjacent string parameters, `tableName` and `ownerId`.
- `pnpm test:e2e` passed (76 tests) with a root `.env` from the new `.env.example`. The fix round changed no code that the e2e run uses, so the suite didn't run again.

End-of-feature manual check: the developer reported on 2026-12-06 that all steps pass (Dev server e2e, prod, staging not signed in, local not signed in, Invoke local, Offline staging in `.env`).
- The orchestrator's first checklist had two wrong steps. Step D left out the console snippet that `pnpm dev:offline` needs for its sign-in. Step F stopped `pnpm dev` before `pnpm invoke`, which needs DynamoDB Local. The developer ran corrected steps.
- During the check, the developer's root `.env` held the `.env.example` placeholders, though the restore after the e2e run had matched the backup. The cause is unknown. The developer fixed the `.env`.
- Two findings outside this branch went to `docs/planning/observations.md`: any Google account can sign in to Staging (against ADR 0013), and `pnpm dev:offline` should go. See `rulings.md`.
