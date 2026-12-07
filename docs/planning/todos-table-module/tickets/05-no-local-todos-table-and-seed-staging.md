# 05 - Nobody sets TODOS_TABLE locally, and Seed Staging takes its table from the module

**Status:** todo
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

- [ ] **Seed Staging, local in `.env`**: given `pnpm seed:staging` with `DATABASE=local`; then uses `tdl-staging-todos` in `us-east-1`. The warning still reads `… in the AWS table tdl-staging-todos, then writes the 6 Demo Todos under …`.
- [ ] **Offline, staging in `.env`**: given `pnpm dev:offline` with `DATABASE=staging` in `.env`; then the todos routes use `tdl-dev-todos` in DynamoDB Local.

"Offline, staging in `.env`" is in "Verified another way": tick it when the code review and the manual check below check it.

## Acceptance criteria

- [ ] The commit checks in the project's verification doc pass: ESLint on the committed files, and the `api` package's type check.
- [ ] `pnpm test:e2e` passes with a root `.env` copied from the new `.env.example`, as CI's e2e job does. Ask the developer to stop their `pnpm dev` first, and run it as `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`.
- [ ] The end-of-feature manual check passes. `/forge:implement` gives the developer a numbered checklist in chat, with each step's setup and what to see. The checklist covers these scenarios from `SPEC.md`, `## Behavior`:
  - Dev server, e2e
  - Dev server, prod
  - Dev server, staging, not signed in
  - Dev server, local, not signed in
  - Invoke, local
  - Offline, staging in `.env`

  The steps name the messages that the server prints and the table that each run uses.
- [ ] No mention of a local `TODOS_TABLE` remains in the code, `.env.example` or the docs, outside the planning folders, the ADR history and the audit records.

## Notes

(Empty. `/forge:implement` adds notes here.)
