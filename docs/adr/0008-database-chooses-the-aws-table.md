> Update (ADR 0018): `TODOS_TABLE` no longer chooses among DynamoDB Local's tables. `DATABASE` alone chooses the table, also locally: `local` uses `tdl-dev-todos`, and `e2e` uses `tdl-e2e-todos`.

# For AWS, `DATABASE` chooses the table, and the local tools can reach Production

The dev server (`pnpm dev`) takes the AWS table from `DATABASE`: `staging` uses `tdl-staging-todos`, and `prod` uses `tdl-prod-todos`. `TODOS_TABLE` applies only to `DATABASE=local`, where one DynamoDB Local holds more than one table (`tdl-dev-todos`, and `tdl-e2e-todos` for the end-to-end tests). Before, `DATABASE` set only the AWS region, and `TODOS_TABLE` alone decided whose data changed. So `DATABASE=staging` with `TODOS_TABLE=tdl-prod-todos` changed Production's real data with no Production warning. `DATABASE=prod` exists for emergency debugging, and the dev server prints a warning at each startup with it. `pnpm invoke` never reaches AWS: it accepts only `DATABASE=local`, because it runs the built bundle before a deploy, and DynamoDB Local is enough for that.

## Considered Options

- **No local path to Production** (rejected). It blocks emergency debugging.
- **Refuse only `TODOS_TABLE=tdl-prod-todos` without `DATABASE=prod`** (rejected). It keeps two settings for one choice.
- **Refuse every pair of `DATABASE` and `TODOS_TABLE` that doesn't fit** (rejected). It gives the same result as this decision, with more to configure.

## Consequences

- With `DATABASE=staging` or `DATABASE=prod`, the dev server ignores `TODOS_TABLE`, and `.env.example` says so.
- `pnpm invoke` stops with an error for any `DATABASE` other than `local`, and for no `DATABASE`.
- The deployed Lambda doesn't change: it gets `TODOS_TABLE` from Terraform, and no `DATABASE`.
- A developer with an AWS login can change Production's data from the local dev server. Only the startup warning stands in the way.
