# Round 2 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **The short name in code**: The module puts the Environment's name into every resource name: `tdl-${var.environment}` (`infra/modules/app/main.tf`, `local.prefix`). Staging uses `staging` everywhere: the folder, the resource names, the script, `DATABASE` and the `environment` tag.

Should Production use the short name `prod` in every one of those places?

- A. `prod` everywhere: `infra/envs/prod/`, `tdl-prod-*`, `pnpm deploy:prod`, `DATABASE=prod`, the tag `environment = "prod"`.
- B. `production` everywhere: `infra/envs/production/`, `tdl-production-*`, `pnpm deploy:production`, `DATABASE=production`.
- C. `prod` in the code, and the tag `environment = "production"`.

The docs and the glossary say "Production" in prose in all three cases.

➡️ A. `prod` everywhere.

**Answer:**
A

---

❓ **Q2** - **The upload script**: `bin/upload-staging-site.sh` names `infra/envs/staging` in `terraform_output`, and prints `Staging: <url>` at the end. Production needs the same steps with `infra/envs/prod`.

Should one script, `bin/upload-site.sh <environment>`, serve both Environments?

- A. One script, `bin/upload-site.sh staging` or `bin/upload-site.sh prod`. It refuses any other name. `pnpm deploy:staging` calls it with `staging`, and still prints `Staging: <url>`. `bin/upload-staging-site.sh` goes away.
- B. A copy, `bin/upload-prod-site.sh`, next to the Staging script. Every later fix goes into two files.

Option A keeps invariant 2: `pnpm deploy:staging` works with the same output. A CI job later calls the same script with an argument.

➡️ A. One script with the Environment as its argument.

**Answer:**
A, But I don't like the file name. "Upload site" doesn't say much to me. Could you come up with a better name, like "upload static web files," maybe? Just a suggestion, Run it by me first, though

---

❓ **Q3** - **The dev server with `DATABASE=prod`**: Today `DATABASE=staging` gives the region `us-east-1` (`api/src/database/dynamodb-client-config.ts`, `dynamoDbClientConfig`). The dev server also warns at startup when you aren't signed in to AWS (`api/dev/server.ts`, `usesAws`). The server doesn't check that `TODOS_TABLE` fits `DATABASE`.

Should `DATABASE=prod` work as `DATABASE=staging` does, and also print a warning at each startup?

- A. Same as `staging`, plus one warning line at startup: "DATABASE=prod: the todos routes read and change Production's real data."
- B. Same as `staging`, with no extra warning.
- C. Same as A, and the server also waits for you to type `yes` before it starts.

Option C blocks the startup of `pnpm dev`, because the dev server runs in parallel with Vite and DynamoDB Local (root `package.json`, `dev`).

➡️ A. Same as `staging`, plus the startup warning.

**Answer:**
A

---

❓ **Q4** - **A guard on `pnpm deploy:prod`**: Today `pnpm deploy:staging` deploys whatever is in your working folder, from any branch, with uncommitted changes too. For Production, a deploy from a feature branch puts unreviewed code live.

Should `pnpm deploy:prod` refuse to start unless the working folder is clean and on `master`?

- A. Defer to a follow-up. `pnpm deploy:prod` works as `pnpm deploy:staging` does, with no guard.
- B. Refuse uncommitted changes only.
- C. Refuse uncommitted changes, and refuse any branch other than `master`.

📏 **Scope:** Options B and C add a new check script before the build.
   **Now:** A short script with git commands. It protects Production from your own mistakes from day one. The branch check needs a change later, because a CI job often checks out a commit with no branch name.
   **Follow-up:** No cost now. The CI feature can add the right guard for CI and for you together, at about the same cost as now.

➡️ A. Defer to a follow-up.

**Answer:**
A

---

❓ **Q5** - **Protection for the Production table**: Production holds real Todos that no seed can bring back. The todos table has no protection today (`infra/modules/app/dynamodb.tf`, `aws_dynamodb_table.todos`). DynamoDB offers two protections:

- **Deletion protection.** DynamoDB refuses to delete the table, also in a `terraform destroy`, until somebody turns the protection off. It costs nothing.
- **Point-in-time recovery.** DynamoDB can restore the table to any second of the last 35 days, as a new table. It costs about 0.20 USD for each GB each month. The table holds a few KB, so the cost is far below 0.01 USD a month.

Should the Production table get both protections, through module variables that stay off for Staging?

- A. Both protections, for Production only.
- B. Deletion protection only.
- C. Defer to a follow-up.

With the variables off by default, Staging's plan stays "No changes" (invariant 1).

📏 **Scope:** Options A and B add one or two module variables and their settings on the table.
   **Now:** A few lines. Data that a bug or a wrong command deletes in Production can come back. Point-in-time recovery is also a first step toward a way to go back to an earlier deploy.
   **Follow-up:** No cost now. Data lost before the follow-up can't come back.

➡️ A. Both protections, for Production only.

**Answer:**
A

---

❓ **Q6** - **Future-proofing for a way to go back to an earlier deploy**: Today the only way back is to check out an older commit and deploy again. Nothing says which commit is live.

Should each deploy write the commit it came from into the site, as `/version.json`?

- A. Each deploy writes `{ "commit": "<git SHA>" }` to `/version.json` in the site bucket, for Staging and Production. The SHA ends in `-dirty` when the working folder has uncommitted changes.
- B. Defer to a follow-up. The docs only say that going back means a deploy of an older commit.
- C. Also turn on versioning in the site bucket, so that S3 keeps every old file.

📏 **Scope:** Option A adds one file to the upload. Option C adds bucket versioning, and old files that cost storage.
   **Now:** Option A is a few lines in the upload script. You and a later CI job can see which commit is live. The rollback feature then knows what to go back from.
   **Follow-up:** No cost now. The rollback feature adds the same lines later.

➡️ A. Write `/version.json` with the commit, for both Environments.

**Answer:**
I'm thinking I'm going to use the deploy tags approach, so maybe this should say a tag instead of a commit SHA. Let me know what you think

---

❓ **Q7** - **The KeyValueStore in Production**: The module always creates the KeyValueStore for the Staging Password, with no condition (`infra/modules/app/site.tf`, `aws_cloudfront_key_value_store.password`). The switch `basic_auth_enabled` turns only the check on or off (`infra/modules/app/variables.tf`). So without a change, Production gets an empty store that nothing reads.

Should the module create the store only when the password check is on?

- A. Keep the module as it is. Production gets an empty, unused store.
- B. The module creates the store only when `basic_auth_enabled` is true, as `infra/modules/app/domain.tf` does for the domain (`count`). One switch controls the check and the store together. Staging's configuration doesn't change, and the `password_store_arn` output stays in the module, with no value for Production.
- C. Staging's own configuration (`infra/envs/staging/main.tf`) creates the store and gives the store to the module. The module turns the check on only when it gets a store, and has no `basic_auth_enabled` switch. The `password_store_arn` output moves to Staging's configuration.

Options B and C both give Staging's store a new address in the Terraform state. A `moved` block tells Terraform that the store is the same store. Without the `moved` block, Terraform deletes Staging's store and creates an empty one, and the Staging Password is lost. Invariant 1 catches this mistake: Staging's plan must show "No changes" before any apply.

➡️ B. The module creates the store only when the password check is on.

**Answer:**
B

---
