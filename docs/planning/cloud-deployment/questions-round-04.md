# Round 4 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

I recorded your round 3 answers in `decisions.md`. Your Q5 answer was "A", and I read it as yes: the note on logins is under Deferred.

---

❓ **Q1** - **Rules**: These are the behaviors that the design makes true. Is each rule right, and is any rule missing? Round 5 gives each rule its examples.

**The Staging Password**

1. Every path on the staging CloudFront URL asks for the Staging Password, the pages and `/api/*` alike. Without the right password, the answer is 401, and the browser shows its sign-in box. Nothing from the bucket or the API comes back. Why: random people see nothing of staging.
2. While the KeyValueStore holds no password, every request gets 401. Why: a missing password is a safe failure, and nobody gets in by accident.
3. With the right password, the app works as it does locally. The browser sends the password with the app's own `/api` requests, so no second prompt appears. Why: the password must not get in the way of normal use.
4. A password change takes effect within seconds, with no deploy. A tab that is already open gets 401 on its next request, and the browser shows the sign-in box again. Why: the KeyValueStore holds the password, not the function code.

**Paths**

5. A page path without a file extension, such as `/` or `/anything`, loads `index.html`. The app's router then shows the Page, or the NotFound Page. Why: deep links and a reload must work.
6. A path under `/api/` goes to the API unchanged, with its query string. The API's answers, its errors among them, come back as they do from the API Gateway URL. Why: the invariant "The API's responses and outcome codes stay the same". Clear Completed Todos needs `?completed=true`.
7. A path with a file extension but no such file, such as `/assets/missing.js`, gets an error from the bucket, not `index.html`. Why: a missing script must fail visibly, not load a page in its place.
8. The bucket's own S3 URL answers "Access Denied". Why: only CloudFront can read the bucket.

**Deploy**

9. `pnpm deploy:staging` runs its steps in this order: build the API and the frontend, `terraform apply` with its prompt, `aws s3 sync --delete`, one invalidation of `/*`, then print the staging URL. A failed step stops every later step. Why: a broken build never reaches AWS.
10. If you type anything but `yes` at Terraform's prompt, the deploy stops, and nothing is uploaded. Why: you see every change to the infrastructure first.
11. If you aren't logged in to AWS, the deploy stops at Terraform's first step, and nothing changes in AWS. Why: Terraform needs AWS to make its plan.
12. A rerun after a failed upload or invalidation finishes the job: Terraform shows no changes, and the upload and the invalidation run again. Why: the deploy is safe to repeat.
13. Within a few minutes of a deploy, every visitor gets the new version. Why: the invalidation clears CloudFront's saved copies.

**Seed Staging**

14. `pnpm seed:staging` first shows a warning: it names the staging table, `tdl-staging-todos`, and says that it deletes every Todo in it. Then it waits for you to type `yes`. Anything else stops it, with nothing changed. Why: Seed Staging changes real data in AWS.
15. After `yes`, Seed Staging deletes every Todo in the staging table, writes the six Demo Todos and prints the count. Why: staging then looks the same as the design.
16. Two runs in a row leave the same six Demo Todos. Why: the Demo Todos have fixed IDs.
17. If you aren't logged in to AWS, or staging isn't deployed yet, Seed Staging stops with a message that says which one. It deletes nothing. Why: a half-run must not leave staging empty.

**Local development**

18. With `DATABASE=staging`, the local dev server uses the real staging table, and warns at startup if you aren't logged in to AWS. The dev server refuses `dev`, any other value and a missing value. Why: `DATABASE=staging` replaces `DATABASE=dev`.

**Environments**

19. An environment with the password check turned off serves the app without a password. Only staging exists today, and staging turns the check on. Why: production will need the check off.
20. After the last step of the feature, dev's resources are gone from AWS, and `pnpm deploy:dev` and `infra/envs/dev/` no longer exist. Why: staging replaces dev.

➡️ Yes, these rules are right and complete.

**Answer:**
Yes

---

❓ **Q2** - **Builder's discretion**: The builder decides these alone, with the values below. Do you want to set any of them yourself?

- **The user name:** the function checks only the password. Any user name works, so you can type anything, or nothing, in the user name box.
- **The KeyValueStore key:** `password`.
- **The 401 page:** the sign-in box says "Staging". If you press Cancel, the page shows the plain text "Staging needs a password."
- **Caching of the frontend:** `index.html` is uploaded with `Cache-Control: no-cache`, so browsers always ask for the newest one. The fingerprinted files in `/assets/` are cached for one year.
- **CloudFront's reach:** price class `PriceClass_100` (North America and Europe), the cheapest. Visitors elsewhere are still served, a little more slowly.
- **The bucket name:** AWS adds a random suffix after `tdl-staging-site-`, because bucket names are global across all AWS accounts. The state bucket uses a random suffix for the same reason.
- **The module setting for the password:** a `basic_auth_enabled` variable in `modules/app`, set to `true` in `infra/envs/staging/main.tf`.
- **The outputs:** `infra/envs/staging/` outputs `site_url` (the CloudFront URL) and keeps `api_url`. The deploy prints `site_url` at the end.
- **Seed Staging's table:** the script names `tdl-staging-todos` itself, and never reads `TODOS_TABLE` from the root `.env`. A local `.env` then can't send Seed Staging to another table.
- **The script's location:** `api/dev/seed-staging.ts`, next to `api/dev/reset-local-db.ts`.

Everything else, the builder decides alone.

➡️ Yes, keep all ten values.

**Answer:**
Yes

---

❓ **Q3** - **Dev's data**: Is it okay that the Todos in the dev table are deleted for good when dev is destroyed?

`terraform destroy` in `infra/envs/dev/` deletes the table `tdl-dev-todos` and every Todo in it. Nothing copies them to staging. Seed Staging gives staging the six Demo Todos instead.

- **A. Yes, delete them.** The dev Todos are test data.
- **B. Copy them to staging first**, with a one-time script. This adds a script that runs once.

➡️ A.

**Answer:**
A

---
