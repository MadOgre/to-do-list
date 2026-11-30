# Round 4 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Builder's discretion**: The builder decides these alone, with the values below. Do you want to set any of them yourself?

- **The distribution's console name in Production:** the tag `Name = "ToDoList Production"`, so that the CloudFront console shows a name, as it does for Staging.
- **The last line of `pnpm deploy:prod`:** `Production: https://todos.msemko.com`, as Staging prints `Staging: <url>`.
- **The upload script with a wrong argument:** it prints `Usage: bin/upload-frontend.sh staging|prod`, uploads nothing and exits with code 1.
- **Where `/version.json` comes from:** the upload script writes `frontend/dist/version.json` before the sync, so the sync's `--delete` keeps the file. The file gets `Cache-Control: no-cache`, as `index.html` does.
- **The dev server's error for a wrong `DATABASE`:** `DATABASE must be local, staging or prod (see .env.example)`.
- **`.env.example`:** the `DATABASE` comment lists `prod`, and says that `prod` changes Production's real data. The `TODOS_TABLE` comment says "For DATABASE=prod, use tdl-prod-todos."
- **The module's new variables:** `deletion_protection_enabled` and `point_in_time_recovery_enabled`, both `bool` with the default `false`. Production sets both to `true`.
- **The new ADR:** `docs/adr/0007-staging-and-production-are-the-cloud-environments.md`. ADR 0006 gets a line at the top: "Superseded by ADR 0007."

Everything else, the builder decides alone.

➡️ Yes, keep all eight values.

**Answer:**
As recommended

---

❓ **Q2** - **A Staging table name with the Production database, and the reverse**: The dev server doesn't check that `TODOS_TABLE` fits `DATABASE` (`.env.example`, the `TODOS_TABLE` comment). So `DATABASE=staging` with `TODOS_TABLE=tdl-prod-todos` changes Production's real data, and the new Production warning (round 2, Q3) doesn't appear. The reverse, `DATABASE=prod` with `TODOS_TABLE=tdl-staging-todos`, shows the warning and changes only Staging.

Should the dev server refuse to start when `TODOS_TABLE` is `tdl-prod-todos` and `DATABASE` isn't `prod`?

- A. Refuse that one case, with the message `TODOS_TABLE=tdl-prod-todos needs DATABASE=prod (see .env.example)`. Every other pair works as today.
- B. Refuse every pair that doesn't fit: `staging` needs `tdl-staging-todos`, and `prod` needs `tdl-prod-todos`. A custom table name for Staging then stops working.
- C. No check, as today.

➡️ A. Refuse that one case.

**Answer:**
(Written by Claude, at the developer's request, from the chat after Q2.)
None of A, B or C. Choose the table from `DATABASE` for AWS, so that a mismatch can't happen:

- `DATABASE=staging` always uses `tdl-staging-todos`, and `DATABASE=prod` always uses `tdl-prod-todos`.
- `TODOS_TABLE` applies only to `DATABASE=local`, as today: `tdl-dev-todos` for `pnpm dev`, and `tdl-e2e-todos` for `pnpm test:e2e`.
- With `DATABASE=staging` or `DATABASE=prod`, the local tools that read the root `.env` (`pnpm dev` and `pnpm invoke`) ignore `TODOS_TABLE`.
- `.env.example` has the comment "TODOS_TABLE is ignored for anything that isn't local". This replaces the `TODOS_TABLE` comment in Q1, "For DATABASE=prod, use tdl-prod-todos."
- The deployed Lambda doesn't change: it gets `TODOS_TABLE` from Terraform, and no `DATABASE`.


---

❓ **Q3** - **A Production deploy with no infrastructure change**: When the Terraform plan has no changes, Terraform doesn't ask for `yes`, and the deploy goes on (`docs/local-development.md`, "Deploying Staging", step 2). So `pnpm deploy:prod` puts a new frontend live with no question at all.

Should `pnpm deploy:prod` work as `pnpm deploy:staging` does, with no extra question?

- A. Yes, no extra question. A CI job later needs a deploy with no prompt, and the guard on `pnpm deploy:prod` is already deferred (round 2, Q4).
- B. Ask "This deploys to Production. Type yes to continue:" before the build. The CI feature later needs a way to skip the question.

➡️ A. No extra question.

**Answer:**
A

---

❓ **Q4** - **`terraform destroy` in Production**: Deletion protection (round 2, Q5) makes DynamoDB refuse to delete the Production table. So `terraform destroy` in `infra/envs/prod/` fails at the table. Terraform deletes resources in parallel, so other resources can already be gone when the table fails.

Should the docs say this, and give the steps to delete Production on purpose?

- A. Yes. "Deploying Production" in `docs/local-development.md` says that `terraform destroy` fails at the table. It gives the steps: set `deletion_protection_enabled = false`, run `terraform apply`, then run `terraform destroy`.
- B. No docs. Deleting Production is rare, and the error message from AWS says what to do.

➡️ A. Say it in the docs, with the steps.

**Answer:**
A

---
