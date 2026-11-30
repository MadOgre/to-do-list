# 04 - `pnpm deploy:prod` puts Production live

**Status:** done
**Blocked by:** 02, 03
**Model:** opus
**Skills:** `domain-modeling` for the check of ADRs 0006 and 0007.
**Pattern:**
- `infra/envs/staging/main.tf`: copy the `terraform` block with the key `envs/prod/terraform.tfstate`, the provider and its `default_tags` with `environment = "prod"`, the `module "app"` call with the domain `todos.msemko.com` in the zone `msemko.com`, and the outputs `api_url`, `site_url`, `site_bucket_name`, `site_distribution_id`. Don't copy: `basic_auth_enabled = true`, the `password_store_arn` output, the Staging Password comments, and the console's tag `Name = "ToDoList Staging"`.
- `deploy:staging` in the root `package.json`: copy build, then `terraform -chdir=infra/envs/prod apply`, then `bin/upload-frontend.sh prod`. Don't copy: nothing else.
- "Deploying Staging" in `docs/local-development.md`: copy the steps, the retry after a failed upload, and the `terraform output` command. Don't copy: "The Staging Password" section and "Seed Staging".
- `docs/adr/0006-staging-is-the-only-cloud-environment.md`: copy the format, for ADR 0007. Don't copy: nothing.

## What to build

The developer runs `pnpm deploy:prod`, and the app is live at `https://todos.msemko.com`, open to everyone with no password, in its own Production Environment, separate from Staging.

- A new configuration, `infra/envs/prod/main.tf`, uses the app's module once, with the password check off and the domain `todos.msemko.com` in the zone `msemko.com`. It has its own state key, `envs/prod/terraform.tfstate`, in the existing state bucket. It sets `deletion_protection_enabled` and `point_in_time_recovery_enabled` to `true`. The distribution's console tag is `Name = "ToDoList Production"`. It has no `password_store_arn` output.
- The root `package.json` gets `pnpm deploy:prod`, with the same three steps as `pnpm deploy:staging`. Its last line is `Production: https://todos.msemko.com`.
- `docs/local-development.md` gets a "Deploying Production" section, with the steps to delete Production on purpose (rule 16).
- The docs name Production: `docs/structure.md`, `infra/CLAUDE.md`, `README.md` (its scripts table) and the root `CLAUDE.md` (the commands that wait for the developer's yes). Prose says "Production". Code says `prod`.
- ADR 0007 replaces ADR 0006. ADR 0006 says "Superseded by ADR 0007." at the top. The grill already wrote both changes on the branch. The builder checks them against the code.

The developer's manual steps are only `aws login` and the `yes` at the `terraform apply` prompt. The builder asks for each step when the step comes. The first `terraform apply` in `infra/envs/prod/` creates every Production resource, so it waits for the developer's yes.

## Seam under test

Seam 2: the deployed Environments, seen over HTTPS and through `terraform plan`. A manual check after `pnpm deploy:prod` covers this ticket. No lower seam observes the result of Terraform, the upload script and the module's variables without AWS.

## Do not

- Don't ask "This deploys to Production. Type yes to continue:" before the build. The CI feature then needs a way to skip the question.
- Don't refuse uncommitted changes, or any branch other than `master`, in `pnpm deploy:prod`. A CI job often checks out a commit with no branch name. The CI feature adds the guard later.
- Don't add deletion protection with no point-in-time recovery. Lost or changed data can't come back.
- Don't use `production` in code, or the tag `production` with `prod` elsewhere.
- Don't add a seed script for Production, or any other way to write prepared data to the Production table.
- Don't change the module. Ticket 03 already made the module's changes.
- Invariant 1: Staging's plan shows no change.
- Invariant 2: `pnpm deploy:staging` keeps its three steps, the upload order, the cache headers and its last line.
- Invariant 5: throttling stays at rate 10 and burst 20, and log retention stays at 14 days, for both Environments.
- Invariant 7: the monthly cost budget of 10 USD and its alerts stay as they are (`infra/account/`).

## Testing acceptance criteria

### Behavior

- [x] **Rule 1**: `pnpm deploy:prod` builds every package, runs `terraform -chdir=infra/envs/prod apply`, and then runs `bin/upload-frontend.sh prod`. Each step runs only when the step before it succeeds, as in `pnpm deploy:staging`. Its last line is `Production: https://todos.msemko.com`.
- [x] **Rule 2**: `pnpm deploy:prod` asks no extra question and has no guard. When the Terraform plan has no changes, Terraform doesn't ask for `yes`, and the deploy puts the new frontend live with no question.
- [x] **Rule 3**: Production asks for no password, on the pages and on `/api/*`.
- [x] **Rule 4**: Production has its own resources, with names that start with `tdl-prod-`, and its own Terraform state.
- [x] **Rule 5**: Nothing writes the Demo Todos, or any other prepared data, to the Production table. Production has no seed script.
- [x] **Rule 14**: The Production table has deletion protection and point-in-time recovery. The Staging table has neither.
- [x] **Rule 15**: The module creates the KeyValueStore only when the password check is on. Staging keeps its store, with its Staging Password. Production has no store.
- [x] **Rule 16**: "Deploying Production" in `docs/local-development.md` says that `terraform destroy` in `infra/envs/prod/` fails at the table, because of deletion protection. Terraform deletes resources in parallel, so other resources can already be gone. The site bucket has no `force_destroy`, so `terraform destroy` also fails at the bucket while the bucket holds the built frontend. The section gives the steps to delete Production on purpose: set `deletion_protection_enabled = false`, and run `terraform apply`. Then empty the site bucket with `aws s3 rm s3://<bucket> --recursive`, with the bucket name from `terraform output -raw site_bucket_name`. Then run `terraform destroy`. The module doesn't change.

## Acceptance criteria

- [x] Seam 2, step 1: `pnpm deploy:prod` ends with `Production: https://todos.msemko.com`.
- [x] Seam 2, step 2: `https://todos.msemko.com` shows the app with no password prompt, and the Todos routes work.
- [x] Seam 2, step 3, against Production: `https://todos.msemko.com/version.json` shows the `git describe` value of the deployed commit.
- [x] Seam 2, step 6, again: `terraform plan -lock=false` in `infra/envs/staging/` still shows no change other than the KeyValueStore's move.
- [x] ADRs 0006 and 0007 match the code. `docs/structure.md`, `infra/CLAUDE.md`, `README.md` and the root `CLAUDE.md` name Production and `pnpm deploy:prod`.
- [x] `node scripts/check-infra.js` passes, with `terraform validate` in `infra/envs/prod/`.

## Notes

Base: 5698c10e638c6196589ca7705a8744a8623e2d65

Review (reports in `docs/planning/prod-environment/reviews/04/`): Spec found nothing. No fix round ran. Deferred: 0.
- Accepted, S1 (`judgment`): the style of the `prod/` tree branch in `docs/structure.md` is cosmetic.
- Accepted, S2 (`judgment`): the `upload-frontend.sh` line in `docs/structure.md` wraps unevenly.
- Accepted, S3 (`judgment`): `infra/envs/prod/main.tf` repeats `infra/envs/staging/main.tf`. ADR 0007 chose one folder for each Environment, and the reviewer recommends leaving it.

Checks:
- The builder ran `node scripts/check-infra.js`, and it passed, with `terraform validate` in `infra/envs/prod/`.
- The builder ran `terraform plan -lock=false` in `infra/envs/staging/`. The plan showed only the KeyValueStore's move.
- The builder ran `terraform plan -lock=false` in `infra/envs/prod/`. The plan showed 26 to add, 0 to change and 0 to destroy. Every name starts with `tdl-prod-`. The table has deletion protection and point-in-time recovery. The plan has no KeyValueStore.
- Rules 4, 14 and 15 are ticked from the plans. The deploy shows them in AWS.
- Rules 1, 2 and 3, and seam 2, steps 1, 2 and 3: the developer ran `pnpm deploy:prod` twice on 2026-11-30, and every check passed. The second run asked nothing.
- `infra/modules/app/site.tf` line 4 still says "pnpm deploy:staging uploads the frontend". The ticket forbids changes to the module.
