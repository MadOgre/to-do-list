# infra/: Terraform

A routing map for the Terraform code. Each folder below is a separate configuration with its own state, planned and applied on its own. For a one-line note on each file, read the `infra/` part of `docs/structure.md`.

`infra/` is also the workspace package `@to-do-list/infra`, which runs the two CloudFront Functions' tests, the email forwarder's test and the Staging Allowlist function's test (`pnpm --filter @to-do-list/infra test`). The package also holds the deploy decision module in `deploy-decision/`: what a deploy run deploys, decided before AWS. The Staging deploy workflow runs `deploy-decision/decide-staging-deploy.ts` with Node, and the Promote workflow runs `deploy-decision/decide-promote.ts`.

| Folder | Holds | State |
| --- | --- | --- |
| `bootstrap/` | The S3 bucket for the other configurations' state | Local file, gitignored |
| `account/` | The monthly cost budget and its email alerts, and the AWS login of the deploy workflows: the OIDC identity provider for GitHub, and the deploy roles `github-deploy-staging` and `github-deploy-production`, which share one policy; and the email forwarder for `admin@todos.msemko.com`. Applied from the laptop only (ADR 0011) | S3, `account/terraform.tfstate` |
| `modules/app/` | Every AWS resource of the app, for one environment | (a module, no state) |
| `envs/staging/` | The staging environment: uses `modules/app` once, with the `noindex` header on, the sign-in from `localhost:9000` allowed and the Staging Allowlist on, and sets the tags | S3, `envs/staging/terraform.tfstate` |
| `envs/prod/` | Production: uses `modules/app` once, with no `noindex` header, the table's deletion protection and point-in-time recovery on, and the user pool's deletion protection on, and sets the tags | S3, `envs/prod/terraform.tfstate` |

## Where to find, in `account/`: the email forwarder

SES receives the mail for `todos.msemko.com`. The one receipt rule stores each message for `admin@todos.msemko.com` in the bucket and starts the function, which sends the message on to `forward_to_email`. SES refuses mail to any other address. Every resource is in `mail.tf`, and each name starts with `tdl-mail`.

| Task | Resource |
| --- | --- |
| The forwarding address (gitignored `terraform.tfvars`; its SES email identity stays outside Terraform, ruling 12) | `variable "forward_to_email"` in `main.tf` |
| The domain's SES identity, its DKIM records and the MX record to SES | `aws_sesv2_email_identity.mail_domain`, `aws_route53_record.mail_dkim`, `aws_route53_record.mail_mx` |
| Which address SES accepts, the spam and virus scan, and the order of the actions | `aws_ses_receipt_rule.admin`; the active rule set in `aws_ses_active_receipt_rule_set.mail` |
| The stored messages, their 30-day lifecycle rule, and who can write them (only the receipt rule) | `aws_s3_bucket.mail`, `aws_s3_bucket_lifecycle_configuration.mail`, `aws_s3_bucket_policy.mail` |
| The function's runtime, memory, timeout and env vars | `aws_lambda_function.mail_forwarder`; the zip of `mail-forwarder/` in `data.archive_file.mail_forwarder` |
| The function's permissions (read the bucket, send only to `forward_to_email`) and SES's permission to start it | `aws_iam_role_policy.mail_forwarder`, `aws_lambda_permission.mail_forwarder_ses` |
| The function's log retention | `aws_cloudwatch_log_group.mail_forwarder` |
| The forwarder's code: the verdicts and the rewrite of From and Reply-To | `mail-forwarder/forwarder.mjs`; its test is `tests/mail-forwarder.test.ts` |
| The Lambda entry point, which connects the code to S3 and SES | `mail-forwarder/index.mjs` |

## Where to find, in `modules/app/`

| Task | Resource |
| --- | --- |
| Lambda runtime, memory, timeout, env vars | `aws_lambda_function.api` in `main.tf` |
| The zip of `api/dist/` | `data.archive_file.api` in `main.tf` |
| Function permissions | `aws_iam_role.api` and its policy attachments in `main.tf` |
| The todos table's access | `aws_iam_role_policy.api_todos_table` in `main.tf` |
| The todos table: its name and keys | `aws_dynamodb_table.todos` in `dynamodb.tf` |
| The todos table's deletion protection and point-in-time recovery (both off by default) | `variable "deletion_protection_enabled"`, `variable "point_in_time_recovery_enabled"` in `variables.tf` |
| Routes (one per entry in `api/routes.json`) | `aws_apigatewayv2_route.api` in `main.tf` |
| The JWT authorizer on every route (the user pool's issuer, the app client's ID) | `aws_apigatewayv2_authorizer.cognito` in `main.tf` |
| Throttling and the access log format | `aws_apigatewayv2_stage.default` in `main.tf` |
| Log retention | `aws_cloudwatch_log_group.api`, `aws_cloudwatch_log_group.api_access` in `main.tf` |
| The site bucket, which holds the built frontend, and its public access block | `aws_s3_bucket.site`, `aws_s3_bucket_public_access_block.site` in `site.tf` |
| Who can read the site bucket (only the distribution, through Origin Access Control) | `aws_s3_bucket_policy.site`, `aws_cloudfront_origin_access_control.site` in `site.tf` |
| The distribution: its origin, cache policy, viewer protocol policy and price class | `aws_cloudfront_distribution.site` in `site.tf` |
| The `/api/*` behavior (the API as a second origin, no caching, the same functions as the default behavior) | `ordered_cache_behavior` in `aws_cloudfront_distribution.site` in `site.tf` |
| The viewer request function, on every request in every Environment: its runtime | `aws_cloudfront_function.viewer_request` in `site.tf` |
| The viewer request function's code (the path rewrites to `index.html`) | `cloudfront-site-gate.js` in `modules/app/`; its test is `tests/cloudfront-site-gate.test.ts` |
| The viewer response function, on every response with a status below 400 (CloudFront skips it on 400 or higher), only where `noindex_enabled` is on (Staging): its runtime | `aws_cloudfront_function.viewer_response` in `site.tf` |
| The viewer response function's code (adds `x-robots-tag: noindex`) | `cloudfront-noindex.js` in `modules/app/`; its test is `tests/cloudfront-noindex.test.ts` |
| The `noindex` header on or off | `variable "noindex_enabled"` in `variables.tf`, set in `envs/staging/main.tf` |
| The site's own domain and its Route 53 zone | `variable "domain"` in `variables.tf`, set in `envs/staging/main.tf` and `envs/prod/main.tf` |
| The domain's certificate in ACM, and the wait until ACM issues it | `aws_acm_certificate.site`, `aws_acm_certificate_validation.site` in `domain.tf` |
| The certificate's DNS validation record, and the domain's alias record to the distribution | `aws_route53_record.site_certificate_validation`, `aws_route53_record.site` in `domain.tf` |
| The existing `msemko.com` zone, which Terraform only looks up and never owns | `data.aws_route53_zone.site` in `domain.tf` |
| The distribution's domain and certificate | `aliases` and `viewer_certificate` in `aws_cloudfront_distribution.site` in `site.tf` |
| The user pool: no self sign-up, its deletion protection | `aws_cognito_user_pool.users` in `cognito.tf`; `variable "user_pool_deletion_protection_enabled"` in `variables.tf` |
| Google as the identity provider: its client ID, scopes and attribute mapping | `aws_cognito_identity_provider.google` in `cognito.tf`; `variable "google_client_id"`, set in `envs/staging/main.tf` and `envs/prod/main.tf` |
| The Google client secret, read from Parameter Store (`/tdl-<environment>/google-client-secret`) | `data.aws_ssm_parameter.google_client_secret` in `cognito.tf` |
| The app client: callback and sign-out URLs, token lifetimes, revocation | `aws_cognito_user_pool_client.web` in `cognito.tf`; the `localhost:9000` URLs from `variable "localhost_sign_in_enabled"` |
| Cognito's own domain `auth.<domain>`, its certificate and its records | `aws_cognito_user_pool_domain.auth`, `aws_acm_certificate.auth`, `aws_route53_record.auth_certificate_validation`, `aws_route53_record.auth` in `cognito.tf` |
| Managed login, which passes `prompt=select_account` on to Google, and its default branding | `managed_login_version` in `aws_cognito_user_pool_domain.auth`, `aws_cognito_managed_login_branding.web` in `cognito.tf` |
| The Staging Allowlist on or off (on in Staging only) | `variable "sign_in_allowlist_enabled"` in `variables.tf`, set in `envs/staging/main.tf`; the trigger in `lambda_config` of `aws_cognito_user_pool.users` in `cognito.tf` |
| The Staging Allowlist function, its role (reads only `/tdl-<environment>/sign-in-allowlist`), its log group and Cognito's permission to start it | `sign-in-allowlist.tf` |
| The Staging Allowlist function's code | `sign-in-allowlist/allowlist.mjs`, its entry point `sign-in-allowlist/index.mjs`; its test is `tests/sign-in-allowlist.test.ts` |
| Cognito's settings for the React front end | the outputs `cognito_domain` and `cognito_client_id` in `outputs.tf` |

- `pnpm deploy:staging` (repo root) builds every package, runs `terraform apply` in `envs/staging/`, then runs `bin/build-frontend.sh staging`, which builds the React front end again with Cognito's settings from the outputs, then `bin/upload-frontend.sh staging`, which writes `version.json` into `frontend/dist/`, uploads `frontend/dist/` to the site bucket and invalidates the distribution. `pnpm deploy:prod` runs the same steps in `envs/prod/`. See `docs/local-development.md`.
- The Google Cloud projects, the client IDs and the client secrets in Parameter Store are manual steps: see `docs/sign-in-setup.md`. A change that forces Terraform to replace a user pool needs a migration plan first (ADR 0015).
- A new kind of AWS resource in `modules/app/` needs its service in `local.deploy_policy` in `account/main.tf` first. Otherwise the deploys in CI fail with an access error.
- `modules/app/dynamodb.tf` holds one DynamoDB table per resource. A new resource adds its table there. See `docs/adding-and-removing-resources.md`.
