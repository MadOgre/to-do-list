# Spec: Production Environment

## Scope

The developer runs `pnpm deploy:prod`, and the app is live at `https://todos.msemko.com`, open to everyone with no password, in its own Production Environment, separate from Staging.

The smallest useful version:

1. A new folder `infra/envs/prod/` uses `infra/modules/app` once, with the password check off and the domain `todos.msemko.com`. The folder has its own Terraform state key, `envs/prod/terraform.tfstate`, in the existing state bucket.
2. Production gets its own resources with their own names: the site bucket, the distribution, the API, the Lambda function, the todos table and the log groups.
3. `pnpm deploy:prod` does the same three steps as `pnpm deploy:staging`: build, `terraform apply` in `infra/envs/prod/`, and upload the frontend.
4. Production has no seed script.
5. The local dev server can use the Production table, for emergency debugging.
6. The docs (`docs/local-development.md`, `docs/structure.md`, `infra/CLAUDE.md`, `GLOSSARY.md`) name Production. ADR 0007 replaces ADR 0006.
7. The developer's manual steps are only `aws login` and the `yes` at the `terraform apply` prompt. Claude asks for each step when the step comes.

Out of scope:

- CI deploys. This feature adds no CI workflow and no non-interactive deploy mode. The design must not block CI later.
- Logins, other throttling values, AWS WAF, alarms, dashboards and other monitoring.
- Separate AWS accounts for Staging and Production.
- A block on the raw API Gateway URL.
- A way to copy data between Staging and Production.
- A guard on `pnpm deploy:prod`, and a way to go back to an earlier deploy.

## Behavior

The grill ran no scenarios round. Production copies the deploy behavior that Staging already settled. These are the rules, each with its reason.

1. **`pnpm deploy:prod` builds every package, runs `terraform -chdir=infra/envs/prod apply`, and then runs `bin/upload-frontend.sh prod`.** Each step runs only when the step before it succeeds, as in `pnpm deploy:staging`. Its last line is `Production: https://todos.msemko.com`. Reason: the developer deploys to Production the same way as to Staging.
2. **`pnpm deploy:prod` asks no extra question and has no guard.** When the Terraform plan has no changes, Terraform doesn't ask for `yes`, and the deploy puts the new frontend live with no question. Reason: a CI job later needs a deploy with no prompt, and the CI feature adds one guard that fits both CI and the developer.
3. **Production asks for no password, on the pages and on `/api/*`.** Reason: Production is the Environment that people use for real, and anyone can open it.
4. **Production has its own resources, with names that start with `tdl-prod-`, and its own Terraform state.** Reason: Production is a completely new Environment, separate from Staging.
5. **Nothing writes the Demo Todos, or any other prepared data, to the Production table.** Production has no seed script. Reason: the developer wants no prescribed way to fill Production with data.
6. **One upload script, `bin/upload-frontend.sh`, serves both Environments.** The script takes `staging` or `prod` as its only argument. `pnpm deploy:staging` calls the script with `staging`, and still prints `Staging: <url>` as its last line. `bin/upload-staging-site.sh` goes away. Reason: every later fix goes into one file, and a CI job can call the same script.
7. **The upload script accepts exactly one argument, `staging` or `prod`.** With any other argument, with no argument or with more than one, the script prints `Usage: bin/upload-frontend.sh staging|prod`, uploads nothing and exits with code 1.
8. **Each deploy, to Staging and to Production, writes `{ "version": "<git describe --tags --always --dirty>" }` to `/version.json`.** A tagged release shows its tag, such as `v1.4.0`. A commit after a tag shows the tag, the distance and a short SHA, such as `v1.4.0-3-g1a448d0`. A commit before any tag shows a short SHA. Uncommitted changes add `-dirty` at the end. When `git describe` fails, the script stops with an error before it uploads anything. The file gets `Cache-Control: no-cache`, as `index.html` does. Reason: the file shows which code the site really serves, and a later rollback feature needs that check.
9. **`DATABASE=prod` in the root `.env` sends the local tools to the real Production table in `us-east-1`.** The dev server warns at startup when the developer isn't signed in to AWS, as it does for `staging`. Reason: the developer wants to debug Production from the local dev server in an emergency.
10. **With `DATABASE=prod`, the dev server prints one warning line at each startup:** "DATABASE=prod: the todos routes read and change Production's real data." The dev server keeps running after the warning. Reason: without the warning, the developer can easily forget the setting. A typed `yes` would block `pnpm dev`.
11. **The dev server refuses any `DATABASE` value other than `local`, `staging` or `prod`.** The error is `DATABASE must be local, staging or prod (see .env.example)`.
12. **For AWS, `DATABASE` chooses the table.** `DATABASE=staging` always uses `tdl-staging-todos`, and `DATABASE=prod` always uses `tdl-prod-todos`. `TODOS_TABLE` applies only to `DATABASE=local`, as today. With `DATABASE=staging` or `DATABASE=prod`, `pnpm dev` ignores `TODOS_TABLE`. A missing `TODOS_TABLE` then causes no error. Reason: before, `DATABASE=staging` with `TODOS_TABLE=tdl-prod-todos` changed Production's data with no Production warning. One setting for the Environment removes that mismatch.
13. **The deployed Lambda doesn't change.** The Lambda gets `TODOS_TABLE` from Terraform, and no `DATABASE`. With no `DATABASE`, the table is `TODOS_TABLE`, as today. With no `DATABASE`, or with `DATABASE=local`, a missing `TODOS_TABLE` still stops the API with the error `TODOS_TABLE environment variable must be set`, as `api/src/resources/todos/todos-repository.ts` does today.
14. **The Production table has deletion protection and point-in-time recovery. The Staging table has neither.** Reason: Production holds real Todos that no seed can bring back. Deletion protection costs nothing. Point-in-time recovery costs far below 0.01 USD a month for a table of a few KB.
15. **The module creates the KeyValueStore only when the password check is on.** Staging keeps its store, with its Staging Password. Production has no store. Reason: one switch controls the check and the store together, and all of the password parts stay in one place.
16. **"Deploying Production" in `docs/local-development.md` says that `terraform destroy` in `infra/envs/prod/` fails at the table, because of deletion protection.** Terraform deletes resources in parallel, so other resources can already be gone. The site bucket has no `force_destroy`, so `terraform destroy` also fails at the bucket while the bucket holds the built frontend. The section gives the steps to delete Production on purpose: set `deletion_protection_enabled = false`, and run `terraform apply`. Then empty the site bucket with `aws s3 rm s3://<bucket> --recursive`, with the bucket name from `terraform output -raw site_bucket_name`. Then run `terraform destroy`. The module doesn't change. Reason: without these docs, the failure leaves Production half deleted, with no guide.
17. **`pnpm invoke` accepts only `DATABASE=local`.** With any other value, or with no value, `pnpm invoke` stops with an error before it runs the function. Reason: the purpose of `pnpm invoke` is to run the built bundle before a deploy, and DynamoDB Local is enough for that. Debugging with real data is the dev server's job, with its Production warning.

## Invariants

1. Staging doesn't change. `terraform plan -lock=false` in `infra/envs/staging/` shows 0 to add, 0 to change and 0 to destroy after any change to `infra/modules/app/`. The KeyValueStore's move to `password[0]` is the only entry that the plan may list. The next `pnpm deploy:staging` writes the move to the state, and from then on the plan shows "No changes".
2. `pnpm deploy:staging` (root `package.json`) keeps its three steps, the upload order, the cache headers and its last line, `Staging: <url>`. The new `/version.json` upload is the only new output.
3. Staging still asks for the Staging Password on every path, the pages and `/api/*` (`api/cloudfront-function/viewer-request.js`).
4. `pnpm seed:staging` writes only to `tdl-staging-todos` (`api/dev/seed-staging.ts`). `pnpm db:reset` always uses DynamoDB Local and `TODOS_TABLE`, whatever `DATABASE` says (`api/dev/reset-local-db.ts`).
5. Throttling stays at rate 10 and burst 20, and log retention stays at 14 days, for both Environments (`infra/modules/app/main.tf`).
6. The end-to-end tests run only against DynamoDB Local (`e2e/playwright.config.ts`, `DATABASE=local`).
7. The monthly cost budget of 10 USD and its alerts stay as they are (`infra/account/`).

Constraints that the code doesn't show:

- The repo is public. `/version.json` reveals nothing new, because the hashed file names in `assets/` already reveal the live commit. If the repo becomes private, ADR 0009 must be revisited.
- Every change to AWS waits for the developer's yes. The first `terraform apply` in `infra/envs/prod/` creates every Production resource.

## Implementation Decisions

- **The short name `prod` in code.** Production uses `prod` in every place where Staging uses `staging`: `infra/envs/prod/`, `tdl-prod-*`, `pnpm deploy:prod`, `DATABASE=prod`, and the tag `environment = "prod"`. Prose in the docs and the glossary says "Production", because the glossary names the Environment so.
- **`infra/envs/prod/main.tf`.** The file copies Staging's `terraform` block with the key `envs/prod/terraform.tfstate`. The file copies the provider and its `default_tags`, with `environment = "prod"`. The `module "app"` call sets the domain `todos.msemko.com` in the zone `msemko.com`, with the password check off. The file has the outputs `api_url`, `site_url`, `site_bucket_name` and `site_distribution_id`, because the upload script reads them. The file has no `password_store_arn` output, because Production has no store.
- **The module's new table variables.** `deletion_protection_enabled` and `point_in_time_recovery_enabled` are both `bool` with the default `false`, so Staging's plan shows no change for the table (invariant 1). Production sets both to `true`.
- **The KeyValueStore with `count`.** The module creates the store only when `basic_auth_enabled` is true, with `count`, as `infra/modules/app/domain.tf` does for the domain. A `moved` block keeps Staging's store, and Staging's plan must list the store's move as its only entry (invariant 1). The `password_store_arn` output stays in the module, with no value for Production. A comment in `infra/modules/app/site.tf` explains why the store exists only where the password check is on. Staging's configuration doesn't change. When the module creates no store, the CloudFront Function has no store association. The function reads the store only inside the password check (`api/cloudfront-function/viewer-request.js`), so the function's code needs no change.
- **The upload script.** `bin/upload-frontend.sh` keeps the order of the steps of `bin/upload-staging-site.sh`: new assets, then `index.html`, then the invalidation, then the removal of old assets. The script keeps the same cache headers. The argument chooses the folder in `infra/envs/` and the label of the last line. The script writes `frontend/dist/version.json` before the sync, so the sync's `--delete` keeps the file.
- **The AWS table from `DATABASE`.** `pnpm dev` takes the AWS table from `DATABASE`. `pnpm invoke` reaches only DynamoDB Local (rule 17). The deployed Lambda, with no `DATABASE`, keeps `TODOS_TABLE`. `DATABASE=prod` gives the region `us-east-1`, as `staging` does.
- **The dev server's AWS login check.** `DATABASE=prod` counts as AWS, as `staging` does. The startup login warning and the login error on a failed request both apply to `prod`.
- **The ADRs.** ADR 0007 (`docs/adr/0007-staging-and-production-are-the-cloud-environments.md`) replaces ADR 0006. ADR 0006 says "Superseded by ADR 0007." at the top. ADR 0008 records that, for AWS, `DATABASE` chooses the table, and the local tools can reach Production. ADR 0009 records the public `/version.json`. The grill already wrote these four files on the branch. The builder checks them against the code. ADR 0008 names `pnpm invoke` as a tool that reaches AWS, so the builder changes ADR 0008 to match rule 17.
- **The glossary.** `GLOSSARY.md` gets one line under **Version**: "The `version` in `/version.json` isn't a Todo's Version. It is the `git describe` value of the deployed code." The glossary gets no new term.
- **The docs on `pnpm invoke`.** `docs/adding-and-removing-resources.md` says "`pnpm invoke` uses the real table". The builder changes that text to match rule 17.
- **No ADR in conflict.** ADR 0007 replaces ADR 0006, which named Staging as the only cloud Environment.

Starting points: verify before trusting.
- `package.json` (root): `deploy:staging`, and the new `deploy:prod`
- `bin/upload-staging-site.sh` (removed) and `bin/upload-frontend.sh` (new)
- `infra/envs/staging/main.tf` (only its comment that names the upload script) and `infra/envs/prod/main.tf` (new)
- `infra/modules/app/site.tf`, `infra/modules/app/dynamodb.tf`, `infra/modules/app/variables.tf`, `infra/modules/app/outputs.tf`
- `api/dev/dev-database.ts`, `api/dev/server.ts`, `api/dev/invoke.ts`
- `api/src/database/dynamodb-client-config.ts`, `api/src/resources/todos/todos-repository.ts`
- `api/tests/database/`
- `.env.example`
- `docs/local-development.md`, `docs/structure.md`, `docs/adding-and-removing-resources.md`, `infra/CLAUDE.md`, `api/CLAUDE.md`, `GLOSSARY.md`
- `docs/adr/0006-staging-is-the-only-cloud-environment.md`, `docs/adr/0007-staging-and-production-are-the-cloud-environments.md`, `docs/adr/0008-database-chooses-the-aws-table.md`, `docs/adr/0009-public-version-json.md`

## Prior Art

- **`infra/envs/prod/main.tf`**: `infra/envs/staging/main.tf`. Copy: the `terraform` block with the key `envs/prod/terraform.tfstate`, the provider and its `default_tags` with `environment = "prod"`, the `module "app"` call with the domain `todos.msemko.com` in the zone `msemko.com`, and the outputs `api_url`, `site_url`, `site_bucket_name`, `site_distribution_id`. Don't copy: `basic_auth_enabled = true`, the `password_store_arn` output, the Staging Password comments, and the console's tag `Name = "ToDoList Staging"`.
- **`pnpm deploy:prod` in the root `package.json`**: `deploy:staging`. Copy: build, then `terraform -chdir=infra/envs/prod apply`, then `bin/upload-frontend.sh prod`. Don't copy: nothing else.
- **`bin/upload-frontend.sh`**: `bin/upload-staging-site.sh`. Copy: the order of the steps (new assets, then `index.html`, then the invalidation, then the removal of old assets), and the cache headers. Don't copy: the fixed path `infra/envs/staging` and the fixed label `Staging:`.
- **`DATABASE=prod`**: the `staging` branches in `api/dev/dev-database.ts`, `api/src/database/dynamodb-client-config.ts` and `api/dev/server.ts` (`usesAws`), with their tests in `api/tests/database/`. Copy: the region `us-east-1` and the AWS login warning. Don't copy: nothing. The startup warning is new.
- **The store's `count`, deletion protection and point-in-time recovery in `infra/modules/app/`**: the domain's `count` in `infra/modules/app/domain.tf`, and `variable "domain"` in `variables.tf`. Copy: `count` on a condition, and a variable with a default that keeps Staging's plan free of changes (invariant 1). Don't copy: nothing.
- **"Deploying Production" in `docs/local-development.md`**: "Deploying Staging" in the same file. Copy: the steps, the retry after a failed upload, and the `terraform output` command. Don't copy: "The Staging Password" section and "Seed Staging".
- **The new ADR that replaces ADR 0006**: `docs/adr/0006-staging-is-the-only-cloud-environment.md`. Copy: the format. Don't copy: nothing.

## Testing Decisions

- **Seam 1: the dev tools' database choice.** The seam is the API package's exported functions in `api/dev/` and `api/src/database/`. A test gives a `DATABASE` value, and a `TODOS_TABLE` value where one matters, to exported functions that the builder names. The test checks the region, the table or the error. A case with no `DATABASE` covers rule 13. The unit tests at this seam cover rules 9, 11, 12, 13 and 17. The running dev server is a higher seam, but with `DATABASE=prod` it reaches Production's real table, so no test can drive it.
- **Seam 2: the deployed Environments, seen over HTTPS and through `terraform plan`.** A manual check after `pnpm deploy:prod` covers rules 1 to 8, 10 and 14 to 16, and invariants 1 to 3. No lower seam observes the result of Terraform, the upload script and the module's variables without AWS. The manual check covers these steps:
  1. `pnpm deploy:prod` ends with `Production: https://todos.msemko.com`.
  2. `https://todos.msemko.com` shows the app with no password prompt, and the Todos routes work.
  3. `https://todos.msemko.com/version.json` shows the `git describe` value of the deployed commit.
  4. `bin/upload-frontend.sh` with a wrong argument prints the usage line and exits with code 1.
  5. `pnpm deploy:staging` still ends with `Staging: <url>`, and Staging still asks for the Staging Password on the pages and on `/api/*`.
  6. `terraform plan -lock=false` in `infra/envs/staging/` shows 0 to add, 0 to change and 0 to destroy, with the KeyValueStore's move as its only entry.
  7. `pnpm dev` with `DATABASE=prod` prints the Production warning line at startup.
- **How much testing.** Unit tests at seam 1, and one manual check at seam 2. No browser test and no end-to-end test: the end-to-end tests run only against DynamoDB Local (invariant 6). The CloudFront Function's existing test already covers `basic_auth_enabled = false`, so the test needs no change.
- **Good tests.** A test drives a `DATABASE` value through the exported function, and checks the literal region, table name or error message.
- **Similar existing tests:** `api/tests/database/dev-database.test.ts` and `api/tests/database/dynamodb-client-config.test.ts`, and `api/tests/cloudfront-function/viewer-request.test.ts` for the password switch.

## Builder's Discretion

- **The distribution's console name in Production:** the tag `Name = "ToDoList Production"`.
- **The last line of `pnpm deploy:prod`:** `Production: https://todos.msemko.com`, as Staging prints `Staging: <url>`.
- **The upload script with a wrong argument:** it prints `Usage: bin/upload-frontend.sh staging|prod`, uploads nothing and exits with code 1.
- **Where `/version.json` comes from:** the upload script writes `frontend/dist/version.json` before the sync, so the sync's `--delete` keeps the file. The file gets `Cache-Control: no-cache`, as `index.html` does.
- **The dev server's error for a wrong `DATABASE`:** `DATABASE must be local, staging or prod (see .env.example)`.
- **`.env.example`:** the `DATABASE` comment has three lines, one for each value (`local`, `staging` and `prod`), with the AWS table names. The `TODOS_TABLE` comment says "TODOS_TABLE is ignored for anything that isn't local".
- **The module's new variables:** `deletion_protection_enabled` and `point_in_time_recovery_enabled`, both `bool` with the default `false`. Production sets both to `true`.
- **The new ADR:** `docs/adr/0007-staging-and-production-are-the-cloud-environments.md`. ADR 0006 gets a line at the top: "Superseded by ADR 0007."

Everything else, the builder decides alone.

## Deferred

- **A guard on `pnpm deploy:prod`**, such as a clean working folder and the `master` branch: deferred to the CI feature. That feature can add one guard that fits both CI and the developer. Adding it later costs about the same as now.
- **CI deploys**: deferred to a later feature. The design must not block CI later.
- **Hardening**: deferred to later hardening features. Hardening means logins, other throttling values, AWS WAF, alarms, dashboards and other monitoring. It also means separate AWS accounts and a block on the raw API Gateway URL.
- **A way to go back to an earlier deploy**: deferred. `/version.json` is a small step that makes it easier later.
- **A way to copy data between Staging and Production**: deferred.

## Rejected Alternatives

- **A copy of the upload script for Production**: rejected because every fix then goes into two files.
- **A question "This deploys to Production. Type yes to continue:" before the build**: rejected because the CI feature then needs a way to skip the question.
- **A refusal of uncommitted changes, or of any branch other than `master`, in `pnpm deploy:prod`**: rejected for now. A CI job often checks out a commit with no branch name. The CI feature adds the guard later.
- **A typed `yes` at the dev server's startup for `DATABASE=prod`**: rejected because it blocks `pnpm dev`, which runs the dev server in parallel with Vite and DynamoDB Local.
- **A check that refuses `TODOS_TABLE=tdl-prod-todos` without `DATABASE=prod`, or every pair that doesn't fit**: rejected because it keeps two settings for one choice.
- **An empty, unused KeyValueStore in Production**: rejected because the store has no purpose there.
- **Staging's own configuration creates the KeyValueStore**: rejected because it splits the password parts over two places.
- **`production` in code, or the tag `production` with `prod` elsewhere**: rejected because the name is longer, or one thing gets two names.
- **Only the commit SHA, or only the tag, in `/version.json`**: rejected because the developer wants the tag, and most deploys run commits with no tag.
- **Deletion protection only, with no point-in-time recovery**: rejected because lost or changed data can't come back.

## Open Questions

None.
