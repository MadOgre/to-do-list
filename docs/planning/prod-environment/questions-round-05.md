# Round 5 questions (the final round)

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **The shared-understanding summary**: Is this summary correct?

**Outcome.** You run `pnpm deploy:prod`, and the app is live at `https://todos.msemko.com`, open to everyone with no password. Production is a separate Environment, with its own bucket, distribution, API, Lambda function, todos table and log groups. Your manual steps are `aws login` and the `yes` at the `terraform apply` prompt. Claude asks for each step when the step comes.

**Infrastructure.** `infra/envs/prod/` uses `infra/modules/app` with the short name `prod`, the password check off, the domain `todos.msemko.com` and its own state key. Terraform creates the certificate and the DNS records. The module creates the KeyValueStore only when the password check is on, and a `moved` block keeps Staging's store. The Production table gets deletion protection and point-in-time recovery. Staging keeps both off. Throttling and log retention stay the same for both Environments.

**Deploy.** `pnpm deploy:prod` builds, runs `terraform apply` in `infra/envs/prod/`, then runs `bin/upload-frontend.sh prod`. The same script replaces `bin/upload-staging-site.sh` for Staging. Each deploy writes `/version.json` with the `git describe --tags --always --dirty` value. The deploy has no guard and no extra question, so a later CI job can run it.

**Local development.** `DATABASE=prod` lets the dev server and `pnpm invoke` reach the Production table, for emergency debugging, with a warning at each startup. For AWS, the table comes from `DATABASE`: `staging` uses `tdl-staging-todos`, and `prod` uses `tdl-prod-todos`. `TODOS_TABLE` applies only to `DATABASE=local`. Production has no seed script.

**Docs.** `docs/local-development.md` gets "Deploying Production", with the `terraform destroy` steps. `docs/structure.md`, `infra/CLAUDE.md` and `GLOSSARY.md` name Production. ADR 0007 replaces ADR 0006.

**Deferred.** CI deploys, a guard on `pnpm deploy:prod`, a way to go back to an earlier deploy, a way to copy data between Environments, and the hardening features: logins, other throttling values, AWS WAF, monitoring, separate AWS accounts and a block on the raw API Gateway URL.

**Invariants.** Staging's plan shows "No changes", and `pnpm deploy:staging` prints the same output. Staging still asks for the Staging Password everywhere. `pnpm seed:staging` writes only to `tdl-staging-todos`. Throttling stays at rate 10 and burst 20, and log retention at 14 days. The end-to-end tests use only DynamoDB Local. The monthly budget of 10 USD stays as it is.

**Cost.** Production adds almost nothing. CloudFront, Lambda, API Gateway and DynamoDB charge by use, ACM certificates are free, and the `msemko.com` zone already exists. Point-in-time recovery costs far below 0.01 USD a month.

➡️ Yes, the summary is correct.

**Answer:**
Yes

---

❓ **Q2** - **ADR candidates**: ADR 0007, which replaces ADR 0006, is already part of the scope. Which of these other decisions should get an ADR?

- **A. The AWS table comes from `DATABASE`, and the dev server can reach Production.** A reader expects `TODOS_TABLE` to choose the table everywhere, and expects no local path to Production. Undoing this would bring back the mismatch that changes Production's data with no warning, or would remove emergency debugging.
- **B. A public `/version.json` with the `git describe` value.** A reader may see the file as a leak of information. Undoing this would remove the only check of what the site really serves, which a later rollback feature needs.
- **C. The KeyValueStore only where the password check is on.** A reader may ask why the store lives in the shared module and not in Staging's folder. Undoing this would need a second move of Staging's store in the Terraform state, with the same risk to the Staging Password.

No other decision qualifies. The table protection and the deploy without a question are easy to reverse, or aren't surprising.

➡️ Write A and B. A comment in `infra/modules/app/site.tf` is enough for C.

**Answer:**
As recommended

---

❓ **Q3** - **The confirmation**: Is this the shared understanding?

➡️ Yes.

**Answer:**
Yes

---
