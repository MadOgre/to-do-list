# 05 - `DATABASE=staging` replaces `DATABASE=dev`

**Status:** done
**Blocked by:** 03
**Model:** sonnet
**Skills:** `tdd` for the test-first loop at the `DATABASE` function and `dynamoDbClientConfig`
**Pattern:** `api/dev/server.ts` (`usesAws`, `NOT_LOGGED_IN_MESSAGE`) and `.env.example`: copy the check of the allowed values; the startup warning when the developer isn't logged in to AWS. Don't copy the value `dev`. The test: `api/tests/database/dynamodb-client-config.test.ts`: copy its style for the new function's test.

## What to build

With `DATABASE=staging`, the local dev server uses the real staging table in AWS. `DATABASE` takes `local` or `staging` only.

- A new exported function takes the `DATABASE` value and returns `local` or `staging`. For any other value, or no value, it throws "DATABASE must be local or staging (see .env.example)". The dev server calls this function in place of its own check.
- The dev server's AWS login warning applies to `staging`, as it applies to `dev` today: at startup, and when a request fails with a credentials error. The warning is the existing `NOT_LOGGED_IN_MESSAGE`. The server keeps running after the warning.
- `dynamoDbClientConfig` gets one new case: `staging` returns `{ region: "us-east-1" }`. `local` keeps its settings. Any other value, and no value, still returns no settings, because the deployed Lambda gets no `DATABASE`.
- `.env.example` describes `staging`, says that the server then changes Staging's real data, and names `tdl-staging-todos` as the table for `DATABASE=staging`. `TODOS_TABLE` stays a separate setting. The dev server doesn't check that `TODOS_TABLE` fits `DATABASE`.
- `api/CLAUDE.md` and `docs/local-development.md` describe the `DATABASE` values. `docs/structure.md` names any added file.

## Seam under test

Seam 4: the `DATABASE` check, as the new exported function. The test of `dynamoDbClientConfig` changes its `dev` case to `staging`, which now expects `{ region: "us-east-1" }`, and keeps its case for no value. Seam 1, a manual check, for the scenarios that need the staging table.

## Do not

- Don't keep `dev` as a value.
- Don't change `local`: `pnpm dev` and `pnpm db:reset` work as they do today, against DynamoDB Local (invariants 1 and 2).
- Don't change the end-to-end tests. They run with `DATABASE=local` against their own table, `tdl-e2e-todos` (invariant 9).
- Don't give the deployed Lambda a `DATABASE` value, and don't change its settings.
- Don't reach AWS from a test.

## Testing acceptance criteria

### Rule 18: `DATABASE=staging`

- [x] **Staging**: given `DATABASE=staging`, `TODOS_TABLE=tdl-staging-todos`, logged in; then `pnpm dev` starts, and the app on port 9000 shows staging's Todos.
- [x] **Staging, no login**: given `DATABASE=staging`, your AWS session has expired; then the server starts and prints the not-logged-in warning. The todos routes fail until you log in.
- [x] **The old value**: given `DATABASE=dev`; then the server stops with "DATABASE must be local or staging (see .env.example)".
- [x] **No value**: given `DATABASE` is missing; then the same message as for `dev`.

## Acceptance criteria

- [x] A test shows that `local` and `staging` pass, and that any other value throws the message.
- [x] The manual check passes, with step 16 of the spec's closing check, written out with the project's real values. The developer stops their `pnpm dev` first. The developer checks the Staging, no login scenario only if the session expires during the check.
- [x] `pnpm check:dev-start` passes with `DATABASE=local`.
- [x] The commit checks of `docs/agents/verification.md` pass: lint and the type check on the committed files.

## Notes

Base: 7c0ebd730568a3b154dc3c1f0aaad1d596d76afe

Review (round one fixed everything that blocked; reports in `reviews/05/`):
- Fixed: Spec S1. The `TODOS_TABLE` row in `docs/local-development.md` named `tdl-dev-todos` for AWS too. The row now names `tdl-dev-todos` for `local` and `tdl-staging-todos` for `staging`.
- Accepted, non-blocking: Standards S1. `api/tests/database/dev-database.test.ts` tests code in `api/dev/`. The ticket's seam puts the test next to the `dynamoDbClientConfig` test.
- Accepted, non-blocking: Standards S2. `"us-east-1"` repeats the region from `infra/`. The ticket asks for exactly `{ region: "us-east-1" }`.
- Deferred: 0.
- Checks: the developer passed the manual check. `pnpm check:dev-start` passed with `DATABASE=local`.

Handoff for later tickets:
- `devDatabase(value)` is in `api/dev/dev-database.ts`, because `server.ts` starts Express when a test imports it.
- The dev server reads `.env` with `node --env-file`, so a shell variable wins over `.env`.
- ADR-0002 keeps its old sentence about `DATABASE=dev`, and line 18 records the switch to `staging`.
