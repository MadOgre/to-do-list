# 01 - Local tools accept `DATABASE=prod`

**Status:** todo
**Blocked by:** None
**Model:** opus
**Skills:** `tdd` for the unit tests at seam 1, written first. `domain-modeling` for the change to ADR 0008.
**Pattern:** `api/dev/dev-database.ts`, `api/src/database/dynamodb-client-config.ts` and `api/dev/server.ts` (`usesAws`), with their tests in `api/tests/database/`: copy the `staging` branches, with the region `us-east-1` and the AWS login warning. Don't copy: nothing. The startup warning is new. For the fixed AWS table names: `api/dev/seed-staging.ts`: copy a table name that the code names, not one from `TODOS_TABLE`. Don't copy the typed `yes` prompt. For the refusal in `pnpm invoke`: `devDatabase` in `api/dev/dev-database.ts`: copy a check that throws before anything reaches a database. Don't copy its accepted values.

## What to build

The developer sets `DATABASE=prod` in the root `.env` and runs `pnpm dev`. The dev server prints one warning line at each startup, keeps running, and the todos routes read and change the real Production table in `us-east-1`. For AWS, `DATABASE` alone chooses the table: `staging` always uses `tdl-staging-todos`, and `prod` always uses `tdl-prod-todos`. With `staging` or `prod`, `pnpm dev` ignores `TODOS_TABLE`, and a missing `TODOS_TABLE` causes no error. The dev server refuses any other `DATABASE` value. The AWS login warning and the login error apply to `prod` as they do to `staging`.

`pnpm invoke` accepts only `DATABASE=local`, and stops with an error before it runs the function for any other value or no value.

The deployed Lambda, which gets no `DATABASE`, keeps `TODOS_TABLE` and its error for a missing value.

The docs follow the code:

- `.env.example`: the `DATABASE` comment lists `prod`, and says that `prod` changes Production's real data. The `TODOS_TABLE` comment says "TODOS_TABLE is ignored for anything that isn't local".
- ADR 0008 must match rule 17.
- `docs/adding-and-removing-resources.md`: its "`pnpm invoke` uses the real table" must match rule 17.
- `api/CLAUDE.md`, and the `DATABASE`, `TODOS_TABLE` and `pnpm invoke` parts of `docs/local-development.md` and `docs/structure.md`.

## Seam under test

Seam 1: the dev tools' database choice. A test gives a `DATABASE` value, and a `TODOS_TABLE` value where one matters, to exported functions in `api/dev/` and `api/src/database/` that the builder names. The test checks the literal region, table name or error message. A case with no `DATABASE` covers rule 13. Rule 10 has no unit test: seam 2, step 7 checks it by hand.

## Do not

- Don't add a check that refuses `TODOS_TABLE=tdl-prod-todos` without `DATABASE=prod`, or every pair that doesn't fit. It keeps two settings for one choice.
- Don't ask for a typed `yes` at the dev server's startup for `DATABASE=prod`. It blocks `pnpm dev`, which runs the dev server in parallel with Vite and DynamoDB Local.
- Don't use `production` in code. Production uses `prod` wherever Staging uses `staging`.
- Invariant 4: `pnpm seed:staging` writes only to `tdl-staging-todos`. `pnpm db:reset` always uses DynamoDB Local and `TODOS_TABLE`, whatever `DATABASE` says.
- Invariant 6: the end-to-end tests run only against DynamoDB Local (`DATABASE=local`).

## Testing acceptance criteria

### Behavior

- [ ] **Rule 9**: `DATABASE=prod` in the root `.env` sends the local tools to the real Production table in `us-east-1`. The dev server warns at startup when the developer isn't signed in to AWS, as it does for `staging`.
- [ ] **Rule 11**: The dev server refuses any `DATABASE` value other than `local`, `staging` or `prod`. The error is `DATABASE must be local, staging or prod (see .env.example)`.
- [ ] **Rule 12**: For AWS, `DATABASE` chooses the table. `DATABASE=staging` always uses `tdl-staging-todos`, and `DATABASE=prod` always uses `tdl-prod-todos`. `TODOS_TABLE` applies only to `DATABASE=local`, as today. With `DATABASE=staging` or `DATABASE=prod`, `pnpm dev` ignores `TODOS_TABLE`. A missing `TODOS_TABLE` then causes no error.
- [ ] **Rule 13**: The deployed Lambda doesn't change. The Lambda gets `TODOS_TABLE` from Terraform, and no `DATABASE`. With no `DATABASE`, the table is `TODOS_TABLE`, as today. With no `DATABASE`, or with `DATABASE=local`, a missing `TODOS_TABLE` still stops the API with the error `TODOS_TABLE environment variable must be set`, as `api/src/resources/todos/todos-repository.ts` does today.
- [ ] **Rule 17**: `pnpm invoke` accepts only `DATABASE=local`. With any other value, or with no value, `pnpm invoke` stops with an error before it runs the function.

## Acceptance criteria

- [ ] **Rule 10** (seam 2, step 7, checked by hand): With `DATABASE=prod`, the dev server prints one warning line at each startup: "DATABASE=prod: the todos routes read and change Production's real data." The dev server keeps running after the warning. The Production table doesn't have to exist for this check.
- [ ] `.env.example`, ADR 0008, `docs/adding-and-removing-resources.md`, `api/CLAUDE.md`, `docs/local-development.md` and `docs/structure.md` match the new behavior.
- [ ] The commit checks in `docs/agents/verification.md` pass: lint on the committed files, and the type check of each package with a committed `.ts` file.

## Notes

(Empty. `/forge:implement` adds notes here.)
