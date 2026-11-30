# Round 3 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **The upload script's name**: In round 2, Q2, you chose one script for both Environments, and asked for a better name than `upload-site`. The script does three things: it uploads the built frontend in `frontend/dist/` to the site bucket, it clears CloudFront's saved copies, and it prints the site's URL (`bin/upload-staging-site.sh`).

Should the script be named `bin/upload-frontend.sh`?

- A. `bin/upload-frontend.sh`. "Frontend" is the folder that the script uploads, and the word that the docs already use.
- B. `bin/upload-static-web-files.sh`. Your suggestion. It says what kind of files, but it is long, and the project doesn't use "static web files" anywhere else.
- C. `bin/publish-frontend.sh`. "Publish" also covers the CloudFront step, but it is less exact about the upload.
- D. `bin/deploy-frontend.sh`. "Deploy" already names the whole `pnpm deploy:*` command, so the word would have two meanings.

A call looks like `bin/upload-frontend.sh prod`.

➡️ A. `bin/upload-frontend.sh`.

**Answer:**
A

---

❓ **Q2** - **What `/version.json` holds**: In round 2, Q6, you want a tag in place of a commit SHA, because you plan to release with tags. The repo has no tags yet (`git tag` prints nothing). This feature adds no tag workflow, and `pnpm deploy:prod` has no guard (round 2, Q4). So a deploy can run on a commit with no tag, and Staging normally runs untagged commits.

`git describe --tags --always --dirty` gives one value for every case:

| The deployed commit | The value |
| --- | --- |
| Has the tag `v1.4.0` | `v1.4.0` |
| Is 3 commits after `v1.4.0` | `v1.4.0-3-g1a448d0` (the tag, the distance, and a short SHA) |
| Comes before any tag, as today | `1a448d0` (a short SHA) |
| Has uncommitted changes | the value above, with `-dirty` at the end |

Should each deploy write `{ "version": "<git describe --tags --always --dirty>" }` to `/version.json`, for Staging and Production?

- A. Yes, the `git describe` value. A tagged release shows its tag, and every other deploy still shows exactly which code is live.
- B. The tag only. A deploy of a commit with no tag then has no value to write. It must write something like `untagged`, or refuse to deploy. Refusing is the guard that round 2, Q4 deferred.
- C. Defer `/version.json` to a follow-up.

About safety: your repo is public, and the hashed file names in `assets/` already let anyone find the live commit. So a tag or a SHA in the file reveals nothing new.

➡️ A. The `git describe` value, for both Environments.

**Answer:**
A

---

❓ **Q3** - **Prior art**: Each new part copies the closest existing code. Is this table what to copy and what not to copy?

| New part | Closest existing code | What to copy | What not to copy |
| --- | --- | --- | --- |
| `infra/envs/prod/main.tf` | `infra/envs/staging/main.tf` | the `terraform` block with the key `envs/prod/terraform.tfstate`, the provider and its `default_tags` with `environment = "prod"`, the `module "app"` call with the domain `todos.msemko.com` in the zone `msemko.com`, and the outputs `api_url`, `site_url`, `site_bucket_name`, `site_distribution_id` | `basic_auth_enabled = true`, the `password_store_arn` output, the Staging Password comments, and the console's tag `Name = "ToDoList Staging"` |
| `pnpm deploy:prod` in the root `package.json` | `deploy:staging` | build, then `terraform -chdir=infra/envs/prod apply`, then the upload script with `prod` | nothing else |
| The upload script (name in Q1) | `bin/upload-staging-site.sh` | the order of the steps: new assets, then `index.html`, then the invalidation, then the removal of old assets, and the cache headers | the fixed path `infra/envs/staging` and the fixed label `Staging:` |
| `DATABASE=prod` | the `staging` branches in `api/dev/dev-database.ts`, `api/src/database/dynamodb-client-config.ts` and `api/dev/server.ts` (`usesAws`), with their tests in `api/tests/database/` | the region `us-east-1` and the AWS login warning | nothing: the startup warning is new |
| The store's `count`, deletion protection and point-in-time recovery in `infra/modules/app/` | the domain's `count` in `infra/modules/app/domain.tf`, and `variable "domain"` in `variables.tf` | `count` on a condition, a variable with a default that keeps Staging's plan at "No changes" | nothing |
| "Deploying Production" in `docs/local-development.md` | "Deploying Staging" in the same file | the steps, the retry after a failed upload, and the `terraform output` command | "The Staging Password" section and "Seed Staging" |
| The new ADR that replaces ADR 0006 | `docs/adr/0006-staging-is-the-only-cloud-environment.md` | the format | nothing |

➡️ Yes, that table.

**Answer:**
Yes

---
