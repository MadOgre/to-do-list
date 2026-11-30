# 09 - Staging answers at `todos-staging.msemko.com`

**Status:** done
**Blocked by:** None
**Model:** opus
**Skills:** `signing-in-to-aws` for an expired AWS session during `terraform plan -lock=false`
**Pattern:** `infra/modules/app/site.tf`: copy the `local.prefix` names and the one comment above each resource that isn't obvious. The certificate and the DNS records are first of their kind, confirmed by no ACM or Route 53 code in `infra/`.

## What to build

The developer created a custom domain for Staging in the AWS console, outside Terraform. This ticket pulls those console resources into the code, then renames the domain. After one `pnpm deploy:staging` and one `yes`, Staging answers at `https://todos-staging.msemko.com`.

- **Today, in the console:** the hosted zone `msemko.com`. In that zone, an alias record `staging.msemko.com` that points to the staging distribution. An ACM certificate in `us-east-1` for `staging.msemko.com`, and its DNS validation record in the zone. On the distribution, the alias `staging.msemko.com` with that certificate.
- **The import.** Terraform `import` blocks in the staging configuration take over the alias record, the certificate and the validation record. The import runs inside the deploy's `terraform apply`, so it needs no separate command.
- **The rename.** The same change sets the name to `todos-staging.msemko.com`. Terraform then replaces the alias record, the certificate and the validation record. The certificate changes before the old one goes, so the distribution never points to a deleted certificate.
- **The zone.** Terraform looks up the existing `msemko.com` zone, and never owns it. Terraform owns only its own records in the zone: the alias record and the validation record. A `terraform destroy` in staging must never delete the zone or its other records.
- **The distribution.** The distribution gets the alias `todos-staging.msemko.com` and the new certificate. The CloudFront URL keeps working.
- **The module.** The domain is optional in the app module. Dev sets no domain, so dev's plan and ticket 08's `terraform destroy` don't change.
- **The outputs.** `site_url` becomes `https://todos-staging.msemko.com`, so the deploy prints that URL.
- **The docs.** `infra/CLAUDE.md` (the new resources in the "where to find" table), `docs/local-development.md` (the staging URL) and `docs/structure.md` (any added file).

## Seam under test

Seam 1: a manual check on real AWS. Each step that changes AWS waits for the developer's yes. `terraform plan -lock=false` needs no yes.

## Do not

- Don't own or import the `msemko.com` zone. Add records to the zone, and own only those records.
- Don't keep `staging.msemko.com`: the deploy deletes it.
- Don't touch `infra/envs/dev/` or `deploy:dev`.
- Don't change the CloudFront Function, the `/api/*` behavior or the bucket.
- Keep invariants 4 to 7: the API Gateway routes, the Lambda function and the log groups, the state bucket `to-do-list-tfstate-d9a7bc3a`, and the budget of 10 USD.

## Testing acceptance criteria

### Rule 21: Staging answers at its own domain

- [x] **The custom domain**: given a fresh browser opens `https://todos-staging.msemko.com/`; then the browser shows no certificate warning, and shows the sign-in box, named "Staging".
- [x] **Plain HTTP on the domain**: given `http://todos-staging.msemko.com/`; then a 301 redirect to `https://todos-staging.msemko.com/`.
- [x] **The deploy's URL**: given `pnpm deploy:staging` ends; then the line `Staging: https://todos-staging.msemko.com`.
- [x] **The CloudFront URL**: given `https://d214kmg6sg3gm9.cloudfront.net/`; then the sign-in box, named "Staging", as before.
- [x] **The old name**: given `staging.msemko.com`, after the deploy; then the name doesn't resolve.

## Acceptance criteria

- [x] Before the apply, the builder estimates the monthly cost of the change, and tells the developer.
- [x] `terraform plan -lock=false` in the staging folder shows the three imports, the replaced record, certificate and validation record, and the change to the distribution. The plan destroys nothing else.
- [x] A second `terraform plan -lock=false` after the deploy shows "No changes".
- [x] The manual check passes, written out with the project's real values. The developer runs `pnpm deploy:staging` in their own terminal.
- [x] The full checks of `docs/agents/verification.md` pass, because this ticket changes `infra/`.

## Notes

Base: e01acac402f433f8c620df49cb3e1b42192d5eeb

Review (round one fixed everything that blocked; reports in `reviews/09/`):
- Fixed: the console tag `Name = "ToDoList Staging"`. The first plan removed the tag. Ruling 09 keeps the tag on staging only, through the module input `site_distribution_tags`.
- Fixed in the same round, non-blocking: Standards S1 (the import comment now stays true after the apply) and S2 (a local names the validation option once).
- Spec review: no findings.
- Deferred: 0.
- Checks: the developer's deploy showed `Plan: 3 to import, 4 to add, 2 to change, 3 to destroy.` The second change was the Lambda's new bundle from ticket 05. The developer passed the manual check. The plan after the deploy shows "No changes". `staging.msemko.com` has no record on the zone's name server. `pnpm verify` and `pnpm check:dev-start` passed.
- Spec fix: "Out of Scope" now excludes a domain only for an Environment other than Staging.

Handoff for later tickets:
- Staging answers at `https://todos-staging.msemko.com`. The CloudFront URL `https://d214kmg6sg3gm9.cloudfront.net` still works. `site_url` is the custom domain.
- The domain is optional in the module (`domain`, default null). Dev sets no domain, so ticket 08's destroy has no domain resources.
- The three `import` blocks in `infra/envs/staging/main.tf` now do nothing. A later ticket may remove them, and the plan stays the same.
- A plan that you compare with the deploy needs `pnpm build` first, because the deploy builds a new Lambda bundle.
- The editor's Terraform extension can miss files that WSL creates. "Terraform: Restart Language Server" fixes stale errors.
