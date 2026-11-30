# Round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

Facts that I checked before I wrote these questions:

- `todos.msemko.com` has no DNS record today. The `msemko.com` zone is in Route 53 (its name servers are `awsdns`), and Terraform already looks the zone up in `infra/modules/app/domain.tf` (`data.aws_route53_zone.site`).
- `infra/modules/app/domain.tf` creates the certificate, its DNS validation record and the alias record. So the certificate needs no manual step from you.
- The module always creates the CloudFront Function and the KeyValueStore. With `basic_auth_enabled = false`, the function only rewrites page paths to `index.html` (`api/cloudfront-function/viewer-request.js`, `handler`).
- The throttling (rate 10, burst 20) and the log retention (14 days) are fixed values in `infra/modules/app/main.tf` (`aws_apigatewayv2_stage.default`, the two `aws_cloudwatch_log_group` resources). So a second environment gets the same values with no change.
- The project has no `.github/` folder, so no CI exists yet.

---

❓ **Q1** - **Outcome**: Is this the outcome? "The developer runs `pnpm deploy:prod`, and the app is live at `https://todos.msemko.com`, open to everyone with no password, in its own Production Environment, separate from Staging."

➡️ Yes, that outcome.

**Answer:**
Yes

---

❓ **Q2** - **Smallest useful version**: Is this the smallest useful version?

1. A new folder `infra/envs/prod/` uses `infra/modules/app` once, with the password check off and the domain `todos.msemko.com`. It has its own Terraform state key, `envs/prod/terraform.tfstate`, in the existing state bucket.
2. The new Environment gets its own resources with their own names: the site bucket, the distribution, the API, the Lambda function, the todos table and the log groups.
3. A new root script, `pnpm deploy:prod`, does the same three steps as `pnpm deploy:staging`: build, `terraform apply` in `infra/envs/prod/`, and upload the frontend.
4. No seed script for Production, and no way to point the local dev server at the Production table.
5. The docs (`docs/local-development.md`, `docs/structure.md`, `infra/CLAUDE.md`, `GLOSSARY.md`) name Production. A new ADR replaces ADR 0006 ("Staging is the only cloud environment").
6. Your manual steps are only `aws login` and the `yes` at the `terraform apply` prompt. I ask you for each step when the step comes.

➡️ Yes, that smallest useful version.

**Answer:**
Yes. However, one correction: I do want to be able to point the local dev server at the production table for emergency debugging purposes

---

❓ **Q3** - **Out of scope**: Should this feature leave out the items below?

- Deploys from CI. The design must not block CI later, but this feature adds no CI workflow and no non-interactive deploy mode.
- Logins for Users, and other throttling values.
- AWS WAF, alarms, dashboards and other monitoring.
- Separate AWS accounts for Staging and Production.
- A block on the raw API Gateway URL, which stays reachable without CloudFront (ADR 0005).
- A way to copy data between Staging and Production.

Round 2 asks separately about cheap protections for Production, such as a deploy only from `master` and protection for the Production table. Those questions aren't part of this list.

➡️ Yes, leave all six out.

**Answer:**
Yes, leave all six out. However, have an understanding that eventually we will have all those hardening features, as well as possibly an ability to revert to a previous deploy. While you don't need to worry about it now, if there's any way that you could facilitate this feature later without writing the feature, I would accept that as future-proofing

---

❓ **Q4** - **Invariants**: Should this feature keep the behavior below exactly as it is today? Add or remove items in your answer.

1. Staging doesn't change. `terraform plan -lock=false` in `infra/envs/staging/` shows "No changes" after any change to `infra/modules/app/`.
2. `pnpm deploy:staging` (root `package.json`) and `bin/upload-staging-site.sh` work as today, with the same output.
3. Staging still asks for the Staging Password on every path, the pages and `/api/*` (`api/cloudfront-function/viewer-request.js`).
4. `pnpm seed:staging` writes only to `tdl-staging-todos` (`api/dev/seed-staging.ts`).
5. The dev server accepts only `DATABASE=local` or `DATABASE=staging` (`api/dev/dev-database.ts`, `devDatabase`).
6. Throttling stays at rate 10 and burst 20, and log retention stays at 14 days, for both Environments (`infra/modules/app/main.tf`).
7. The end-to-end tests run only against DynamoDB Local (`e2e/playwright.config.ts`, `DATABASE=local`).
8. The monthly cost budget of 10 USD and its alerts stay as they are (`infra/account/`).

➡️ Yes, keep all eight.

**Answer:**
Keep all except number 5, since I would like database = prod to also be available. 

---

❓ **Q5** - **Extra rounds**: Which extra rounds should run?

- **Scenarios round: skip.** Production copies Staging's behavior. The deploy's prompts, failures and retries are already settled for Staging in `docs/local-development.md` ("Deploying Staging"). A builder has little behavior left to decide alone.
- **Prior art question: run.** Staging is the closest existing code for every new part. A table of what to copy and what not to copy keeps Production from copying the Staging Password, Seed Staging and `DATABASE=staging`.

➡️ Yes: skip the scenarios round, and run the prior art question.

**Answer:**
as recommended

---
