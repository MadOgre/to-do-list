# 03 - Prefactoring: the module's password switch controls the store, and the table gets its protection variables

**Status:** done
**Blocked by:** 02
**Model:** opus
**Skills:** None
**Pattern:** the domain's `count` in `infra/modules/app/domain.tf`, and `variable "domain"` in `infra/modules/app/variables.tf`: copy `count` on a condition, and a variable with a default that keeps Staging's plan free of changes (invariant 1). Don't copy: nothing.

## What to build

The app's module gets ready for an Environment with no password, and for a protected table. Staging sees no change.

- The module creates the KeyValueStore only when `basic_auth_enabled` is true, with `count`. A `moved` block keeps Staging's store. When the module creates no store, the CloudFront Function has no store association. The function reads the store only inside the password check, so the function's code needs no change. The `password_store_arn` output stays in the module, with no value when there is no store. A comment in `infra/modules/app/site.tf` explains why the store exists only where the password check is on. Staging's configuration doesn't change.
- The module gets two table variables, `deletion_protection_enabled` and `point_in_time_recovery_enabled`. Both are `bool` with the default `false`, so Staging's plan shows no change for the table.

The docs follow the code: `infra/CLAUDE.md` and `docs/structure.md` say that the store exists only with the password check on, and name the two table variables.

## Seam under test

Seam 2: `terraform plan -lock=false` in `infra/envs/staging/`. No lower seam observes the result of the module's variables without AWS. Rules 14 and 15 become observable in ticket 04, which uses the new variables.

## Do not

- Don't let Staging's own configuration create the KeyValueStore. It splits the password parts over two places.
- Don't create an empty, unused KeyValueStore when the password check is off. The store has no purpose there.
- Invariant 1: Staging doesn't change. `terraform plan -lock=false` in `infra/envs/staging/` shows 0 to add, 0 to change and 0 to destroy after any change to `infra/modules/app/`. The KeyValueStore's move to `password[0]` is the only entry that the plan may list. The next `pnpm deploy:staging` writes the move to the state, and from then on the plan shows "No changes".
- Invariant 3: Staging still asks for the Staging Password on every path, the pages and `/api/*`.
- Invariant 5: throttling stays at rate 10 and burst 20, and log retention stays at 14 days, for both Environments.

## Testing acceptance criteria

None: prefactoring ticket.

## Acceptance criteria

- [x] Seam 2, step 6: `terraform plan -lock=false` in `infra/envs/staging/` shows 0 to add, 0 to change and 0 to destroy, with the KeyValueStore's move as its only entry. The plan is read-only and needs no yes. It needs `aws login`.
- [x] `infra/CLAUDE.md` and `docs/structure.md` match the module.
- [x] `node scripts/check-infra.js` passes: `terraform fmt -check`, and `terraform validate` in each folder with a changed `.tf` file.

## Notes

Base: a545b518e1e1ecda7933f47f33d25c0e6c570aeb

Review (reports in `docs/planning/prod-environment/reviews/03/`): Spec found nothing. No fix round ran. Deferred: 0.
- Accepted, S1 (`judgment`): `one(aws_cloudfront_key_value_store.password[*].arn)` in `outputs.tf` is a slightly clever idiom. The reviewer recommends leaving it.

Checks:
- The builder's run of `node scripts/check-infra.js` failed, because the AWS login session had expired. The `terraform init -backend=false` in `infra/envs/staging` asked for credentials. After the developer's `aws login`, the orchestrator ran the check again, and it passed.
- The orchestrator ran `terraform plan -lock=false` in `infra/envs/staging/`. The plan listed only the move of `module.app.aws_cloudfront_key_value_store.password` to `password[0]`, with 0 to add, 0 to change and 0 to destroy.

For the next builder:
- The `infra/envs/prod` module call sets `basic_auth_enabled = false`, `deletion_protection_enabled = true` and `point_in_time_recovery_enabled = true`. Production has no KeyValueStore, so `infra/envs/prod` declares no `password_store_arn` output.
- `check-infra.js` validates each folder with a changed `.tf` file. In `infra/envs/staging`, which holds S3 backend state, its init needs a working AWS login.
