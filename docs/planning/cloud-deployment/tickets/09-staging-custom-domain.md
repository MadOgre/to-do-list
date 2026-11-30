# 09 - Staging answers at `todos-staging.msemko.com`

**Status:** todo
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

- [ ] **The custom domain**: given a fresh browser opens `https://todos-staging.msemko.com/`; then the browser shows no certificate warning, and shows the sign-in box, named "Staging".
- [ ] **Plain HTTP on the domain**: given `http://todos-staging.msemko.com/`; then a 301 redirect to `https://todos-staging.msemko.com/`.
- [ ] **The deploy's URL**: given `pnpm deploy:staging` ends; then the line `Staging: https://todos-staging.msemko.com`.
- [ ] **The CloudFront URL**: given `https://d214kmg6sg3gm9.cloudfront.net/`; then the sign-in box, named "Staging", as before.
- [ ] **The old name**: given `staging.msemko.com`, after the deploy; then the name doesn't resolve.

## Acceptance criteria

- [ ] Before the apply, the builder estimates the monthly cost of the change, and tells the developer.
- [ ] `terraform plan -lock=false` in the staging folder shows the three imports, the replaced record, certificate and validation record, and the change to the distribution. The plan destroys nothing else.
- [ ] A second `terraform plan -lock=false` after the deploy shows "No changes".
- [ ] The manual check passes, written out with the project's real values. The developer runs `pnpm deploy:staging` in their own terminal.
- [ ] The full checks of `docs/agents/verification.md` pass, because this ticket changes `infra/`.

## Notes

(Empty. `/forge:implement` adds notes here.)
