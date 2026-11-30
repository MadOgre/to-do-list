# Decisions: prod-environment

## Scope

### Outcome

- **Question:** Is this the outcome? "The developer runs `pnpm deploy:prod`, and the app is live at `https://todos.msemko.com`, open to everyone with no password, in its own Production Environment, separate from Staging."
- **Decision:** Yes, that outcome.
- **Why:** The developer accepted the recommendation.
- **Rejected:** None offered.
- **Source:** questions-round-01.md, Q1

### Smallest useful version

- **Question:** Is this the smallest useful version? It has a new `infra/envs/prod/` with its own state and resources, `pnpm deploy:prod`, no seed script, the docs and a new ADR. The only manual steps are `aws login` and `yes`.
- **Decision:** Yes, with one correction. The local dev server can point at the Production table, for emergency debugging. The rest stays:
  1. A new folder `infra/envs/prod/` uses `infra/modules/app` once, with the password check off and the domain `todos.msemko.com`. It has its own Terraform state key, `envs/prod/terraform.tfstate`, in the existing state bucket.
  2. The Production Environment gets its own resources with their own names. These are the site bucket, the distribution, the API, the Lambda function, the todos table and the log groups.
  3. `pnpm deploy:prod` does the same three steps as `pnpm deploy:staging`: build, `terraform apply` in `infra/envs/prod/`, and upload the frontend.
  4. No seed script for Production.
  5. The docs (`docs/local-development.md`, `docs/structure.md`, `infra/CLAUDE.md`, `GLOSSARY.md`) name Production. A new ADR replaces ADR 0006.
  6. The developer's manual steps are only `aws login` and the `yes` at the `terraform apply` prompt. Claude asks for each step when the step comes.
- **Why:** The developer wants to debug Production from the local dev server in an emergency.
- **Rejected:** No way to point the dev server at the Production table (the recommendation): it blocks emergency debugging.
- **Source:** questions-round-01.md, Q2

### Out of scope

- **Question:** Should this feature leave out six items? The items are CI deploys, logins and other throttling values, AWS WAF and monitoring, and separate AWS accounts. They also include a block on the raw API Gateway URL, and a way to copy data between Staging and Production.
- **Decision:** Yes, leave all six out. The project will get these hardening features later, and possibly a way to go back to an earlier deploy. Where a small step now makes those features easier later, without building them, the developer accepts the step as future-proofing.
- **Why:** The developer accepted the recommendation, and added the future-proofing.
- **Rejected:** None offered.
- **Source:** questions-round-01.md, Q3

### Extra rounds

- **Question:** Which extra rounds should run?
- **Decision:** Skip the scenarios round. Run the prior art question.
- **Why:** The developer accepted the recommendation. Production copies the deploy behavior that Staging already settled. Staging is the closest code for every new part.
- **Rejected:** A scenarios round: the builder has little behavior left to decide alone.
- **Source:** questions-round-01.md, Q5

## Invariants

- **Source:** questions-round-01.md, Q4. The developer kept seven of the eight proposed items, and removed item 5 (the dev server accepts only `local` or `staging`), because `DATABASE=prod` must work too.

1. Staging doesn't change. `terraform plan -lock=false` in `infra/envs/staging/` shows 0 to add, 0 to change and 0 to destroy after any change to `infra/modules/app/`. The KeyValueStore's move to `password[0]` is the only entry that the plan may list. The next `pnpm deploy:staging` writes the move to the state, and from then on the plan shows "No changes". (Source: spec-review round-02, Q1. The first wording asked for "No changes", which a plan with a `moved` block doesn't show until an apply.)
2. `pnpm deploy:staging` (root `package.json`) keeps its three steps, the upload order, the cache headers and its last line, `Staging: <url>`. The new `/version.json` upload is the only new output. (Source: spec-review round-01, Q2. The first wording named `bin/upload-staging-site.sh`, which the deploy decisions remove.)
3. Staging still asks for the Staging Password on every path, the pages and `/api/*` (`api/cloudfront-function/viewer-request.js`).
4. `pnpm seed:staging` writes only to `tdl-staging-todos` (`api/dev/seed-staging.ts`).
5. Throttling stays at rate 10 and burst 20, and log retention stays at 14 days, for both Environments (`infra/modules/app/main.tf`).
6. The end-to-end tests run only against DynamoDB Local (`e2e/playwright.config.ts`, `DATABASE=local`).
7. The monthly cost budget of 10 USD and its alerts stay as they are (`infra/account/`).

## Naming

### The short name `prod` in code

- **Question:** Should Production use the short name `prod` in every place where Staging uses `staging`?
- **Decision:** Yes. `prod` everywhere: `infra/envs/prod/`, `tdl-prod-*`, `pnpm deploy:prod`, `DATABASE=prod`, and the tag `environment = "prod"`. Prose in the docs and the glossary says "Production".
- **Why:** The developer accepted the recommendation.
- **Rejected:** `production` everywhere: longer, and the developer says "prod". `prod` in code with the tag `production`: two names for one thing.
- **Source:** questions-round-02.md, Q1

### The glossary's Version and `/version.json`

- **Question:** How should the glossary keep the Todo's Version apart from the version in `/version.json`?
- **Decision:** Add one line under **Version** in `GLOSSARY.md`: "The `version` in `/version.json` isn't a Todo's Version. It is the `git describe` value of the deployed code." Add no new term.
- **Why:** The developer accepted the recommendation. The line prevents the mix-up with the least new vocabulary. Only `/version.json` and its docs use the value.
- **Rejected:** A new term, such as **Deployed Version**: more vocabulary for one file. No change: a reader can mix up the two meanings.
- **Source:** spec-review round-01, Q4

## Deploy

### One upload script for both Environments

- **Question:** Should one script, with the Environment as its argument, serve both Environments?
- **Decision:** Yes. One script takes `staging` or `prod` as its argument, and refuses any other name. `pnpm deploy:staging` calls the script with `staging`, and still prints `Staging: <url>`. `bin/upload-staging-site.sh` goes away. The script is `bin/upload-frontend.sh` (see The upload script's name).
- **Why:** The developer accepted the recommendation. Every later fix goes into one file, and a CI job can call the same script.
- **Rejected:** A copy for Production: every fix goes into two files.
- **Source:** questions-round-02.md, Q2

### The upload script's name

- **Question:** Should the script be named `bin/upload-frontend.sh`?
- **Decision:** Yes. `bin/upload-frontend.sh`, called as `bin/upload-frontend.sh staging` or `bin/upload-frontend.sh prod`.
- **Why:** The developer accepted the recommendation. "Frontend" is the folder that the script uploads, and the word that the docs already use.
- **Rejected:** `bin/upload-site.sh`: the developer found it unclear. `bin/upload-static-web-files.sh`: long, and the project doesn't use the phrase elsewhere. `bin/publish-frontend.sh`: less exact about the upload. `bin/deploy-frontend.sh`: "deploy" already names the whole `pnpm deploy:*` command.
- **Source:** questions-round-02.md, Q2, and questions-round-03.md, Q1

### `/version.json` with the `git describe` value

- **Question:** Should each deploy write `{ "version": "<git describe --tags --always --dirty>" }` to `/version.json`, for Staging and Production?
- **Decision:** Yes, for both Environments. A tagged release shows its tag, such as `v1.4.0`. A commit after a tag shows the tag, the distance and a short SHA, such as `v1.4.0-3-g1a448d0`. A commit before any tag shows a short SHA. Uncommitted changes add `-dirty` at the end.
- **Why:** The developer plans to release with tags, and wanted the tag in the file (round 2). Most deploys, and Staging normally, run commits with no tag, so the `git describe` value still names the live code exactly. The file is future-proofing for a later way to go back to an earlier deploy. The repo is public, and the hashed file names already reveal the live commit, so the file reveals nothing new.
- **Rejected:** The commit SHA only (the round 2 recommendation): the developer prefers the tag. The tag only: an untagged deploy has no value to write, or must refuse, which is the deferred guard. A random deploy ID: no safety gain with a public repo. Defer: the developer wants the future-proofing now.
- **Source:** questions-round-02.md, Q6, and questions-round-03.md, Q2

### The upload script's arguments, and a failed `git describe`

- **Question:** What should `bin/upload-frontend.sh` do with no argument, with extra arguments, or when `git describe` fails?
- **Decision:** The script accepts exactly one argument, `staging` or `prod`. With no argument or more than one, the script prints the usage line, uploads nothing and exits with code 1. When `git describe` fails, the script stops with an error before it uploads anything.
- **Why:** The developer accepted the recommendation. A deploy with no known version defeats the purpose of `/version.json`. Strict arguments fit a script that a CI job calls later.
- **Rejected:** Write `{ "version": "unknown" }` and continue: the file then names no code. Ignore extra arguments: a typo goes unnoticed.
- **Source:** spec-review round-01, Q5

### No extra question in `pnpm deploy:prod`

- **Question:** Should `pnpm deploy:prod` work as `pnpm deploy:staging` does, with no extra question?
- **Decision:** Yes. When the Terraform plan has no changes, Terraform doesn't ask for `yes`, and `pnpm deploy:prod` puts the new frontend live with no question.
- **Why:** The developer accepted the recommendation. A CI job later needs a deploy with no prompt, and the guard on `pnpm deploy:prod` is deferred.
- **Rejected:** A question "This deploys to Production. Type yes to continue:" before the build: the CI feature then needs a way to skip the question.
- **Source:** questions-round-04.md, Q3

### No guard on `pnpm deploy:prod`

- **Question:** Should `pnpm deploy:prod` refuse to start unless the working folder is clean and on `master`?
- **Decision:** No. Defer the guard to a follow-up. `pnpm deploy:prod` works as `pnpm deploy:staging` does.
- **Why:** The developer accepted the recommendation. The CI feature can add one guard that fits both CI and the developer.
- **Rejected:** Refuse uncommitted changes only. Refuse uncommitted changes and any branch other than `master`: a CI job often checks out a commit with no branch name.
- **Source:** questions-round-02.md, Q4

## Local development

### `DATABASE=prod` in the dev server

- **Question:** Should `DATABASE=prod` work as `DATABASE=staging` does, and also print a warning at each startup?
- **Decision:** Yes. `DATABASE=prod` gives the region `us-east-1`, and the dev server warns at startup when the developer isn't signed in to AWS, as for `staging`. The dev server also prints one warning line at each startup: "DATABASE=prod: the todos routes read and change Production's real data."
- **Why:** The developer accepted the recommendation.
- **Rejected:** No extra warning: too easy to forget. A typed `yes` at startup: it blocks `pnpm dev`, which runs the dev server in parallel with Vite and DynamoDB Local.
- **Source:** questions-round-02.md, Q3

### The AWS table comes from `DATABASE`

- **Question:** Should the dev server refuse to start when `TODOS_TABLE` is `tdl-prod-todos` and `DATABASE` isn't `prod`?
- **Decision:** No. The AWS table comes from `DATABASE`, so a mismatch can't happen. `DATABASE=staging` always uses `tdl-staging-todos`, and `DATABASE=prod` always uses `tdl-prod-todos`. `TODOS_TABLE` applies only to `DATABASE=local`, as today: `tdl-dev-todos` for `pnpm dev`, and `tdl-e2e-todos` for `pnpm test:e2e`. With `DATABASE=staging` or `DATABASE=prod`, the local tools that read the root `.env` (`pnpm dev` and `pnpm invoke`) ignore `TODOS_TABLE`. `.env.example` has the comment "TODOS_TABLE is ignored for anything that isn't local". The deployed Lambda doesn't change: it gets `TODOS_TABLE` from Terraform, and no `DATABASE`.
- **Why:** For AWS, `DATABASE` set only the region, and the table name alone decided whose data changed. So `DATABASE=staging` with `TODOS_TABLE=tdl-prod-todos` changed Production's data with no Production warning. Naming the Environment once removes the mismatch. The developer chose this design after a discussion in chat. Claude wrote the answer at the developer's request.
- **Rejected:** Refuse only `tdl-prod-todos` without `DATABASE=prod`: it keeps two settings for one choice. Refuse every pair that doesn't fit: more to configure for the same result. No check: the mismatch stays.
- **Source:** questions-round-04.md, Q2

### `pnpm invoke` only with `DATABASE=local`

- **Question:** What should `pnpm invoke` do with `DATABASE=prod`, or with a wrong or missing `DATABASE`?
- **Decision:** `pnpm invoke` accepts only `DATABASE=local`. With any other value, or with no value, `pnpm invoke` stops with an error before it runs the function. This decision narrows "The AWS table comes from `DATABASE`": only `pnpm dev` reaches a table in AWS, and only `pnpm dev` ignores `TODOS_TABLE` for `staging` and `prod`.
- **Why:** The purpose of `pnpm invoke` is to run the built bundle, the file that Lambda gets, before a deploy. DynamoDB Local is enough for that. Debugging with real data is the dev server's job, with its Production warning. The restriction removes a path to Production with no warning. The developer chose this answer after a discussion in chat. Claude wrote the answer at the developer's request.
- **Rejected:** The dev server's check and the Production warning in `pnpm invoke` (the recommendation): more code for a path that nobody needs. The Production warning only: a wrong value still reaches AWS. No change: `pnpm invoke` reaches Production with no warning. Remove `pnpm invoke`: the first run of the bundle then happens in Staging.
- **Source:** spec-review round-01, Q3

## Infrastructure

### Protection for the Production table

- **Question:** Should the Production table get deletion protection and point-in-time recovery, through module variables that stay off for Staging?
- **Decision:** Yes, both, for Production only. The variables are off by default, so Staging's plan stays "No changes".
- **Why:** The developer accepted the recommendation. Production holds real Todos that no seed can bring back. Deletion protection costs nothing. Point-in-time recovery costs far below 0.01 USD a month for a table of a few KB.
- **Rejected:** Deletion protection only: lost or changed data can't come back. Defer: data lost before the follow-up can't come back.
- **Source:** questions-round-02.md, Q5

### The KeyValueStore only where the password check is on

- **Question:** Should the module create the store only when the password check is on?
- **Decision:** Yes. The module creates the KeyValueStore only when `basic_auth_enabled` is true, with `count`, as `infra/modules/app/domain.tf` does for the domain. One switch controls the check and the store together. Staging's configuration doesn't change. The `password_store_arn` output stays in the module, with no value for Production. A `moved` block keeps Staging's store, and Staging's plan must show "No changes" (invariant 1).
- **Why:** The developer chose the recommendation, after a discussion. All of the password parts stay in one place, and the module already uses the same pattern for the domain.
- **Rejected:** Keep an empty, unused store in Production: the store has no purpose there, and the move's risk is caught by Staging's plan. Staging's own configuration creates the store: a reasonable design, but it splits the password parts over two places.
- **Source:** questions-round-02.md, Q7

### `terraform destroy` in Production, in the docs

- **Question:** Should the docs say that `terraform destroy` fails at the Production table, and give the steps to delete Production on purpose?
- **Decision:** Yes. "Deploying Production" in `docs/local-development.md` says that `terraform destroy` fails at the table because of deletion protection. Terraform deletes resources in parallel, so other resources can already be gone. The steps: set `deletion_protection_enabled = false`, run `terraform apply`, then run `terraform destroy`.
- **Why:** The developer accepted the recommendation.
- **Rejected:** No docs: the failure leaves Production half deleted, with no guide.
- **Source:** questions-round-04.md, Q4
- **Update, spec-review round-02, Q2:** The site bucket has no `force_destroy` and no versioning, so `terraform destroy` also fails at the bucket while the bucket holds the built frontend. The docs add one step before `terraform destroy`: empty the site bucket with `aws s3 rm s3://<bucket> --recursive`, with the bucket name from `terraform output -raw site_bucket_name`. The module doesn't change. Why: the developer accepted the recommendation. The bucket holds only the built frontend, which any deploy can upload again. The module stays as it is, so Staging's plan stays clean. Rejected: `force_destroy = true` on the bucket, because a mistaken destroy then deletes the site with no stop, and Staging's plan shows a change. No extra step, because the steps then don't delete Production.

## ADRs

- **Question:** Which decisions, besides ADR 0007, should get an ADR?
- **Decision:** ADR 0008 (for AWS, `DATABASE` chooses the table, and the local tools can reach Production) and ADR 0009 (a public `/version.json` with the `git describe` value). A comment in `infra/modules/app/site.tf` explains why the KeyValueStore exists only where the password check is on. ADR 0007 replaces ADR 0006, and ADR 0006 says "Superseded by ADR 0007."
- **Why:** The developer accepted the recommendation, and confirmed the shared-understanding summary.
- **Rejected:** An ADR for the KeyValueStore: a code comment is enough.
- **Source:** questions-round-05.md, Q1 to Q3

## Deferred

- **A guard on `pnpm deploy:prod`,** such as a clean working folder and the `master` branch. The CI feature adds it, at about the same cost as now.
- **CI deploys.** The design must not block CI later. This feature adds no CI workflow and no non-interactive deploy mode.
- **Hardening:** logins, other throttling values, AWS WAF, alarms, dashboards, other monitoring, separate AWS accounts and a block on the raw API Gateway URL.
- **A way to go back to an earlier deploy.** Small steps that make it easier later are welcome (see Out of scope).
- **A way to copy data between Staging and Production.**

## Prior Art

- **Source:** questions-round-03.md, Q3. The developer accepted the table.

| New part | Closest existing code | What to copy | What not to copy |
| --- | --- | --- | --- |
| `infra/envs/prod/main.tf` | `infra/envs/staging/main.tf` | the `terraform` block with the key `envs/prod/terraform.tfstate`, the provider and its `default_tags` with `environment = "prod"`, the `module "app"` call with the domain `todos.msemko.com` in the zone `msemko.com`, and the outputs `api_url`, `site_url`, `site_bucket_name`, `site_distribution_id` | `basic_auth_enabled = true`, the `password_store_arn` output, the Staging Password comments, and the console's tag `Name = "ToDoList Staging"` |
| `pnpm deploy:prod` in the root `package.json` | `deploy:staging` | build, then `terraform -chdir=infra/envs/prod apply`, then `bin/upload-frontend.sh prod` | nothing else |
| `bin/upload-frontend.sh` | `bin/upload-staging-site.sh` | the order of the steps: new assets, then `index.html`, then the invalidation, then the removal of old assets, and the cache headers | the fixed path `infra/envs/staging` and the fixed label `Staging:` |
| `DATABASE=prod` | the `staging` branches in `api/dev/dev-database.ts`, `api/src/database/dynamodb-client-config.ts` and `api/dev/server.ts` (`usesAws`), with their tests in `api/tests/database/` | the region `us-east-1` and the AWS login warning | nothing: the startup warning is new |
| The store's `count`, deletion protection and point-in-time recovery in `infra/modules/app/` | the domain's `count` in `infra/modules/app/domain.tf`, and `variable "domain"` in `variables.tf` | `count` on a condition, a variable with a default that keeps Staging's plan at "No changes" | nothing |
| "Deploying Production" in `docs/local-development.md` | "Deploying Staging" in the same file | the steps, the retry after a failed upload, and the `terraform output` command | "The Staging Password" section and "Seed Staging" |
| The new ADR that replaces ADR 0006 | `docs/adr/0006-staging-is-the-only-cloud-environment.md` | the format | nothing |

## Builder's Discretion

- **Source:** questions-round-04.md, Q1. The developer kept all eight values. Q2 of the same round replaced the `TODOS_TABLE` comment in `.env.example`.

- **The distribution's console name in Production:** the tag `Name = "ToDoList Production"`.
- **The last line of `pnpm deploy:prod`:** `Production: https://todos.msemko.com`, as Staging prints `Staging: <url>`.
- **The upload script with a wrong argument:** it prints `Usage: bin/upload-frontend.sh staging|prod`, uploads nothing and exits with code 1.
- **Where `/version.json` comes from:** the upload script writes `frontend/dist/version.json` before the sync, so the sync's `--delete` keeps the file. The file gets `Cache-Control: no-cache`, as `index.html` does.
- **The dev server's error for a wrong `DATABASE`:** `DATABASE must be local, staging or prod (see .env.example)`.
- **`.env.example`:** the `DATABASE` comment has three lines, one for each value (`local`, `staging` and `prod`), with the AWS table names. The `TODOS_TABLE` comment says "TODOS_TABLE is ignored for anything that isn't local".
- **The module's new variables:** `deletion_protection_enabled` and `point_in_time_recovery_enabled`, both `bool` with the default `false`. Production sets both to `true`.
- **The new ADR:** `docs/adr/0007-staging-and-production-are-the-cloud-environments.md`. ADR 0006 gets a line at the top: "Superseded by ADR 0007."

Everything else, the builder decides alone.
