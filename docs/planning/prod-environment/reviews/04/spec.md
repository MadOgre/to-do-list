# Spec review: ticket 04, `pnpm deploy:prod` puts Production live

Diff: commit 17023f9 against base 1a448d0. Rulings: none.

## Findings

No findings.

## What was checked

- `infra/envs/prod/main.tf`: the state key `envs/prod/terraform.tfstate` is in the existing bucket. The tags are `environment = "prod"`. The file sets `basic_auth_enabled = false` and the domain `todos.msemko.com` in the zone `msemko.com`. It sets `deletion_protection_enabled` and `point_in_time_recovery_enabled` to `true`, and the tag `Name = "ToDoList Production"`. It has the four outputs and no `password_store_arn`. The module declares every variable that the file uses (`infra/modules/app/variables.tf`).
- `package.json:22`: `deploy:prod` chains the same three steps with `&&`. `deploy:staging` doesn't change (Invariant 2). There is no prompt and no guard (Rule 2).
- `bin/upload-frontend.sh:19,60`: for `prod`, the script prints `Production: <site_url>`. The `site_url` output gives `https://todos.msemko.com` (Rule 1).
- Rule 16: `docs/local-development.md` gives each item of the criterion. These are the table failure, the parallel deletes, the bucket with no `force_destroy`, and the four steps. The steps use `terraform output -raw site_bucket_name`. The module has no bucket versioning, so `aws s3 rm --recursive` empties the bucket.
- Rule 5: the diff adds no seed script for Production, and the docs say that there is none.
- The docs name Production: `CLAUDE.md`, `README.md`, `infra/CLAUDE.md` and `docs/structure.md`. Prose says "Production" and code says `prod`. The diff doesn't use `production` in code.
- ADR 0006 says "Superseded by ADR 0007." ADR 0007 matches the code: the folders, `tdl-prod-*`, deletion protection, and no guard.
- `scripts/check-infra.js` validates each folder that has a changed `.tf` file, so `infra/envs/prod/` gets validated.
- The diff changes no file under `infra/modules/` or `infra/account/` (Invariants 5 and 7, and "Don't change the module").

## Notes (not findings)

- The criteria are manual checks at Seam 2: the live URL, `/version.json` and Staging's plan. This review can't confirm them from the diff. They stay with the developer's manual check.
- `docs/structure.md:114-117` also adds entries for ADRs 0008 and 0009. Earlier tickets of this branch added those two ADRs. The entries are a doc catch-up that the project's `CLAUDE.md` asks for. They aren't scope creep in behavior.
