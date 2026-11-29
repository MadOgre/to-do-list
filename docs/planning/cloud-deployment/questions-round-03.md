# Round 3 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

I recorded your round 2 answers in `decisions.md`, and I added the term **Seed Staging** to `GLOSSARY.md`.

Facts that the questions use:

- `pnpm deploy:dev` (root `package.json`) runs `terraform apply` without `-auto-approve`. Terraform shows the plan and waits until you type `yes`.
- `pnpm build` already checks types: the API's `build` runs `tsc` (`api/package.json`), and the frontend's `build` runs `tsc -b` (`frontend/package.json`). Lint and unit tests don't run in `pnpm build`.
- The Demo Todos have fixed IDs (`TODOS_SEED` in `api/dev/seeds/todos.ts`). A write of the same ID replaces the Todo that has that ID, so a second run never makes duplicates.
- Every Todo today has the same Owner, the Demo Owner (`"demo-owner"` in `TODOS_SEED`).
- `bin/setup-local-db.sh` is the project's one shell script. Every other script is a Node file in `api/dev/`, run with `node --env-file=../.env`.

---

❓ **Q1** - **Prior art**: Should each new part copy from the existing code in the table, and leave out what the last column names?

| New part | Closest existing code | What to copy | What not to copy |
| --- | --- | --- | --- |
| `infra/envs/staging/main.tf` | `infra/envs/dev/main.tf` | the `backend "s3"` block with a new key, `envs/staging/terraform.tfstate`; the provider versions; `default_tags` with `environment = "staging"`; one `module "app"` call; the outputs | the name `dev` anywhere |
| The bucket, CloudFront, the function and the KeyValueStore in `modules/app` | `infra/modules/app/main.tf` (the first CloudFront code in the project) | the `local.prefix` names, such as `tdl-staging-site`; one comment above each resource that isn't obvious | nothing to leave out |
| `pnpm deploy:staging` | `deploy:dev` in the root `package.json`, and `bin/setup-local-db.sh` | the build first, then `terraform -chdir=… apply` with Terraform's own `yes` prompt. The steps after Terraform (the upload and the invalidation) go into a shell script, `bin/deploy-staging.sh`, in the style of `bin/setup-local-db.sh`: `set -euo pipefail`, a usage comment at the top | the API-only build of `deploy:dev` |
| `pnpm seed:staging` | `api/dev/reset-local-db.ts`, with `TODOS_SEED` from `api/dev/seeds/todos.ts` | the `TODOS_SEED` loop with `PutCommand`; the run with `node --env-file=../.env`; the usage comment at the top; the final count line, such as "6 Todos written" | starting and stopping DynamoDB Local; deleting and creating the table; `dynamoDbClientConfig("local")` |
| `DATABASE=staging` | `api/dev/server.ts` (`usesAws`, `NOT_LOGGED_IN_MESSAGE`) and `.env.example` | the check of the allowed values; the startup warning when you aren't logged in to AWS | the value `dev` |

➡️ Yes, copy and leave out as the table says.

**Answer:**
Yes

---

❓ **Q2** - **Seed Staging and Todos already in staging**: Should Seed Staging delete every Todo in the staging table first, and then write the six Demo Todos?

After some testing, staging holds test Todos. The question is what one run of `pnpm seed:staging` leaves behind.

- **A. Replace.** Seed Staging deletes every Todo in the staging table, then writes the six Demo Todos. Staging then always looks the same as the design. The warning says that Seed Staging deletes every Todo in staging.
- **B. Add.** Seed Staging writes the six Demo Todos and keeps every other Todo. The six Demo Todos go back to their first state, for example "Complete online JavaScript course" becomes Completed again. Your test Todos stay.
- **C. Only into an empty table.** Seed Staging stops with a message if staging has any Todo. You then clear staging some other way, for example in the app.

➡️ A.

**Answer:**
A

---

❓ **Q3** - **Checks before a deploy**: Should `pnpm deploy:staging` run only the build (which checks types), and leave lint and unit tests to you?

- **A. Only the build,** as `deploy:dev` does today. A deploy is fast. A type error still stops the deploy before anything changes in AWS.
- **B. Lint, unit tests, then the build.** A deploy takes longer, and any lint or test failure stops it before anything changes in AWS.

➡️ A.

**Answer:**
A

---

❓ **Q4** - **Terraform's prompt in a deploy**: Should `pnpm deploy:staging` keep Terraform's own prompt, so that you see the plan and type `yes` before AWS changes?

- **A. Keep the prompt,** as `deploy:dev` does today. You see every change to the infrastructure before it happens. If you type anything but `yes`, the deploy stops, and nothing is uploaded.
- **B. No prompt** (`-auto-approve`). One command does everything, but you don't see the plan first.

➡️ A.

**Answer:**
A

---

❓ **Q5** - **A note for the login feature**: Should `decisions.md` record, under Deferred, that the Staging Password on `/api` will clash with logins?

Basic auth and a JWT both use the same request header, `Authorization`. Basic auth sends `Basic …`, and a JWT sends `Bearer …`. So once logins exist, the `/api` paths can't carry both. The login feature then has to change how the Staging Password covers `/api` (decided in round 2, Q3, "The password on `/api`"). For example, `/api` could use the JWT only, and the pages keep the password. Nothing changes in this feature.

➡️ Yes, record the note.

**Answer:**
A

---
