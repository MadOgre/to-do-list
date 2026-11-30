# Spec review: ticket 03 (module password switch and table protection)

Diff: commit 0ff4546 against base 1a448d0. Rulings: none. Judged against the ticket.

## Result

No findings.

## Checked

- "The module creates the KeyValueStore only when `basic_auth_enabled` is true, with `count`": `infra/modules/app/site.tf:115` uses `count = var.basic_auth_enabled ? 1 : 0`.
- "A `moved` block keeps Staging's store": `infra/modules/app/site.tf:122-125` moves `password` to `password[0]`.
- "When the module creates no store, the CloudFront Function has no store association": `infra/modules/app/site.tf:137` uses the splat `password[*].arn`, an empty list with no store.
- "The function reads the store only inside the password check": `api/cloudfront-function/viewer-request.js:56` calls `cf.kvs()` only inside the password check. The function code does not change.
- "The `password_store_arn` output stays, with no value when there is no store": `infra/modules/app/outputs.tf` uses `one(...[*].arn)`, which gives null. `infra/envs/staging/main.tf:71-72` still passes the output through.
- "A comment in `site.tf` explains why the store exists only where the password check is on": present above the resource.
- "Staging's configuration doesn't change": the diff does not touch `infra/envs/staging/`.
- Two table variables, `bool`, default `false`: `infra/modules/app/variables.tf`. The variables are wired in `infra/modules/app/dynamodb.tf`. With `false`, the plan should show no table change, because `false` matches the table's current state.
- Docs: `infra/CLAUDE.md` and `docs/structure.md` say that the store exists only with the password check on, and name both variables. `docs/structure.md` now also lists `site_distribution_tags`, which already existed. This change corrects the docs to match the module, so it is not scope creep.

## Not verifiable here

- Acceptance criterion 1 (Seam 2, step 6, `terraform plan -lock=false` in `infra/envs/staging/`) needs `aws login`. This review did not run it. The caller must confirm that the plan shows 0/0/0, with the move as its only entry.
- Acceptance criterion 3 (`node scripts/check-infra.js`) was not run by this review.

The ticket's Testing acceptance criteria are "None: prefactoring ticket", so the ticket has no scenario tests to check.
