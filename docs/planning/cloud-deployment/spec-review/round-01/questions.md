# Spec review round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Reviewer A's paraphrase**: Does this paraphrase match what you want built?

Reviewer A read only the spec and the project, and wrote this summary of what it would build:

> Staging is the one cloud Environment. A Terraform configuration in `infra/envs/staging/` calls the app module with `environment = "staging"` and `basic_auth_enabled = true`. The module adds:
>
> - A private S3 bucket that only CloudFront can read, through Origin Access Control.
> - One CloudFront distribution. The default behavior reads the bucket. The `/api/*` behavior goes to the HTTP API with no caching. There is no custom error response.
> - One viewer-request CloudFront Function on both behaviors. It does three things in order:
>   1. If the password check is on, it reads `password` from a KeyValueStore. It compares the password in the Basic header and ignores the user name. On any failure it returns 401 with `WWW-Authenticate: Basic realm="Staging"` and the body "Staging needs a password.".
>   2. For paths that start with `/api/`, it passes the request on.
>   3. For a last path segment with no dot, it rewrites the URI to `/index.html`.
> - An empty KeyValueStore, which the developer fills by hand with two AWS CLI commands.
>
> `pnpm deploy:staging` runs `pnpm build`, then `terraform apply` with its own prompt, then a new `bin/` script. The script runs `aws s3 sync --delete` with cache headers, then one `/*` invalidation, then prints `Staging: <site_url>`.
>
> `pnpm seed:staging` is a new API script. It checks the AWS login, checks that `tdl-staging-todos` exists, prints a warning and reads a line. If the line is exactly `yes`, it deletes every Todo, writes the six Demo Todos and prints the counts. It exports a confirmation function and the warning text.
>
> Locally, `DATABASE` takes `local` or `staging`. An exported function checks the value, and the dev server uses it. The docs and `.env.example` change. At the end, dev is destroyed after the developer's yes, and `infra/envs/dev/` and `deploy:dev` are removed.

- A. Yes, the paraphrase matches.
- B. No. (Write what differs.)

➡️ A. The paraphrase agrees with `decisions.md` on every point.

**Answer:**
A

---

❓ **Q2** - **What counts as `yes` for Seed Staging**: Should Seed Staging continue only when the typed line is exactly `yes`, after Node removes the line ending?

Background: `decisions.md` (Rule 14) says that `y`, `YES` and an empty line stop Seed Staging. It doesn't say what happens with spaces around `yes`, or with no line at all. No line happens when the input closes, for example in a piped run. Node's `readline` already removes the line ending, `\n` or `\r\n`, so `yes` typed on WSL arrives as `yes`.

- A. Continue only on exactly `yes`. A line with spaces, such as `yes `, stops Seed Staging. Closed input with no line stops Seed Staging with "Stopped. Nothing changed.".
- B. Remove the spaces around the line first, so that ` yes ` continues. Closed input stops Seed Staging, as in A.

➡️ A. It matches "exactly `yes`" in Rule 14, and it is the safest choice for a command that deletes data in AWS.

**Answer:**
A

---

❓ **Q3** - **The default of `basic_auth_enabled`**: Should the module's new `basic_auth_enabled` variable default to `true`?

Background: dev's configuration (`infra/envs/dev/main.tf`) calls the same app module, with only `environment = "dev"`. Dev keeps running until the feature's last step, which runs `terraform destroy` in `infra/envs/dev/`. If the variable has no default, that destroy fails, because Terraform needs a value for every variable without a default. Nothing in `decisions.md` settles the default. If someone runs `pnpm deploy:dev` after the module changes, dev also gets its own bucket and CloudFront distribution, with the value of the default.

- A. Default to `true`. Any Environment that doesn't say otherwise asks for a password. Dev's configuration stays as it is, and the destroy works.
- B. No default. The last ticket adds `basic_auth_enabled = true` to dev's configuration before the destroy.
- C. Default to `false`. An Environment asks for a password only when it says so.

➡️ A. A forgotten setting then fails safe, as Rule 2 does for a missing password. Dev's configuration needs no edit before the destroy.

**Answer:**
A

---
