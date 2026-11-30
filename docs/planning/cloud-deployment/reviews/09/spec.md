# Spec review: ticket 09, Staging at todos-staging.msemko.com

Diff: c2de9ca against 8260c72. Judged against ticket 09, SPEC Rule 21 and rulings 05 and 09. The last ruling (the console tag `Name = "ToDoList Staging"`) is new and is excluded, as the caller asked.

## Findings

None.

## What I checked

- **Import.** `infra/envs/staging/main.tf:98-112` has three `import` blocks: the certificate, the validation CNAME and the A alias record. The CNAME ID's double underscore is correct, because the record name starts with `_`. The zone is not imported.
- **Zone.** `infra/modules/app/domain.tf:128` uses a `data` source only. A `terraform destroy` cannot delete the zone or its other records.
- **Rename and order.** The `domain_name` change forces a new certificate. `create_before_destroy` on the certificate, the validation record and the alias record makes Terraform create the new ones first. The distribution takes `aws_acm_certificate_validation.site[0].certificate_arn` (`site.tf:225`), so it moves only to an issued certificate. The old certificate goes after the distribution update. The old A record is deleted, so `staging.msemko.com` stops resolving. IPv6 is off, so the console made no AAAA record that could stay.
- **Distribution.** `aliases` and `viewer_certificate` change only. The CloudFront Function, `/api/*` and the bucket are unchanged. The CloudFront URL keeps working, because CloudFront serves the `*.cloudfront.net` name with any certificate.
- **Optional module input.** `variable "domain"` defaults to `null`. `count = 0` stops the evaluation of `var.domain.zone_name` in dev. For dev, `aliases = []` and `minimum_protocol_version = "TLSv1"` match the provider's defaults for the default certificate, so dev's plan doesn't change. `infra/envs/dev/` is untouched.
- **Output.** `site_url` (`outputs.tf:200`) gives `https://todos-staging.msemko.com`. `bin/upload-staging-site.sh:31` prints `Staging: $site_url`, which matches the expected line.
- **Docs.** `infra/CLAUDE.md`, `docs/local-development.md` and `docs/structure.md` (which now lists `domain.tf`) are updated.
- **Testing criteria.** All boxes are unticked. The seam is a manual check on real AWS (Seam 1), so there are no automated tests to audit, and there is no seam drift. The plan, the "No changes" re-plan, the cost estimate and the manual check are still open. These are run-time steps of `/forge:implement`, not diff defects.
