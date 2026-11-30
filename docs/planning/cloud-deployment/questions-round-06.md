# Round 6 questions: the final round

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

I recorded your round 5 answers in `decisions.md`: a scenario table under each rule, how each rule is checked, and two guarantees.

---

❓ **Q1** - **The shared understanding**: Is this summary right?

**Outcome.** You run `pnpm deploy:staging`, and the whole app (the frontend and the API) works at a CloudFront URL, behind a basic-auth password.

**Staging replaces dev.** A new `infra/envs/staging/` uses `modules/app` with `environment = "staging"`. Staging is built first. In the last step, `terraform destroy` removes dev and its Todos, after your yes, and `infra/envs/dev/` and `pnpm deploy:dev` go away. Locally, `DATABASE=staging` replaces `DATABASE=dev`.

**Hosting.** `modules/app` gets a private S3 bucket that only CloudFront can read, and one CloudFront distribution. CloudFront sends `/api/*` to the HTTP API, with query strings and no caching, and every other path to the bucket. The frontend keeps calling the relative path `/api`.

**The Staging Password.** One CloudFront Function runs on every path. The function reads the password from a CloudFront KeyValueStore, and answers 401 when the password is missing or wrong. Terraform creates the store empty, and you put the password in by hand with two CLI commands. The password never appears in git, in the function code or in the Terraform state. The same function sends page paths without a file extension to `index.html`. A `basic_auth_enabled` variable can turn off the password check, but not the path rewrite.

**The deploy.** `pnpm deploy:staging` builds both packages, runs `terraform apply` with its `yes` prompt, runs `aws s3 sync --delete`, makes one invalidation of `/*`, and prints the staging URL. A failed step stops every later step.

**Seed Staging.** `pnpm seed:staging` checks the AWS login and the table first. It then warns that it deletes every Todo in `tdl-staging-todos`, and waits for `yes`. After `yes`, it deletes every Todo and writes the six Demo Todos.

**Deferred.** Production, a domain and a certificate, deploys from CI, logins, real security for staging, a cloud dev environment, and separate AWS accounts are out of scope. The API Gateway URL stays open without a password. A note records that the Staging Password on `/api` will clash with the JWTs of the login feature.

**Invariants.** Local `pnpm dev` and `pnpm db:reset` stay the same and never need AWS. The API's routes, throttling, Lambda settings, logs, responses and outcome codes stay the same. The state bucket and the monthly budget of 10 USD stay the same.

➡️ Yes, this is the shared understanding.

**Answer:**
Yes

---

❓ **Q2** - **ADR candidates**: Which of these decisions should get an ADR in `docs/adr/`?

Each candidate is hard to reverse, surprising without context, and the result of a real trade-off.

- **A. The Staging Password lives in a CloudFront KeyValueStore, and a CloudFront Function checks it.** `INTENT.md` asks for Secrets Manager, so a reader would expect Secrets Manager. The ADR records why Secrets Manager, Parameter Store and Lambda@Edge lost. Undoing this would mean a new place for the password, new deploy steps, and a new way to change the password.
- **B. A private bucket behind CloudFront, with the site and the API on one CloudFront URL.** `INTENT.md` asks for a fully public bucket, so a reader would expect S3 website hosting. The ADR records that a public bucket's own URL gets around the password, and that one URL keeps the frontend's relative `/api`. Undoing this would mean a public bucket, a full API URL in the frontend build, and CORS on the API.
- **C. Staging is the only cloud environment, and replaces dev.** A reader who finds `tdl-dev-*` in old commits would ask where dev went. Undoing this would mean a second `infra/envs/` folder, a second deploy command, and a second `DATABASE` value.

Not a candidate: the upload with the AWS CLI instead of Terraform. The upload is easy to change, and it isn't surprising.

➡️ A, B and C.

**Answer:**
Yes

---

❓ **Q3** - **ADR-0002's stale line**: Should ADR-0002 get one added line that says `DATABASE=dev` became `DATABASE=staging`, and point to this feature?

`docs/adr/0002-dynamodb-local-for-local-work.md` says: "`DATABASE=dev` in `api/.env` still selects the real dev table." After this feature, both the value and the file are out of date: the `.env` now lives at the repo root. An ADR is a record of a past decision, so the line stays, and the added line says what changed since.

- **A. Add one line** at the end of ADR-0002, such as "Update: `DATABASE=staging` replaced `DATABASE=dev` (`docs/planning/cloud-deployment/`)."
- **B. Leave ADR-0002 as it is.** ADR C (if you choose it) records the change.

➡️ A.

**Answer:**
A

---

❓ **Q4** - **Confirmation**: Is this the shared understanding? After your yes, I write the ADRs that you chose and run the plain-English check on `decisions.md` and the new ADRs.

➡️ Yes.

**Answer:**
Yes

---
