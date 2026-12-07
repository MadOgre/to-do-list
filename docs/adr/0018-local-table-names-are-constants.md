# The local table names are constants, and `DATABASE=e2e` chooses the e2e table

`DATABASE` alone chooses the todos table, also in DynamoDB Local. `DATABASE=local` uses `tdl-dev-todos`, and the new value `DATABASE=e2e` uses `tdl-e2e-todos`, the table of the end-to-end tests. Code names both tables as constants. The root `.env`, `.env.example` and `e2e/playwright.config.ts` have no `TODOS_TABLE`. Only the deployed Lambda reads `TODOS_TABLE`, which Terraform sets, and the Lambda gets no `DATABASE`. No developer has a reason to rename a local table, and one setting can't disagree with itself. This changes ADR 0008, where `TODOS_TABLE` chose among DynamoDB Local's tables, and ADR 0003, where the e2e run set `TODOS_TABLE=tdl-e2e-todos`.

## Considered Options

- **Keep `TODOS_TABLE` as a local-only setting, out of `.env.example` but set by the e2e run** (rejected). Two settings then still choose one local table.
- **A new variable for the local table, such as `LOCAL_TABLE=e2e`** (rejected). Two settings again choose one table, which ADR 0008 rejected for AWS.
- **A command-line argument for `pnpm db:reset`** (rejected). The reset and the dev server would choose the e2e table in two different ways.

## Consequences

- `pnpm dev` accepts `DATABASE=e2e`. `pnpm invoke` still accepts only `DATABASE=local`.
- `pnpm db:reset` follows `DATABASE`: `e2e` resets `tdl-e2e-todos`, and `local`, `staging` and `prod` reset `tdl-dev-todos`, always in DynamoDB Local.
- A `TODOS_TABLE` left in an old `.env` changes nothing while `DATABASE` is set.
- A missing `DATABASE` locally means the deployed database. With no `TODOS_TABLE` either, every caller stops with `DATABASE must be local, e2e, staging or prod (see .env.example)`.
