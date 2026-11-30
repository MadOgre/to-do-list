# Spec review round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Reviewer A's paraphrase**: Does this paraphrase match what you want? A fresh reviewer wrote it from the spec alone.

> - **PR checks.** `pr-checks.yml` runs six parallel jobs on each PR into `master`: `lint`, `typecheck`, `build`, `unit-tests` (`pnpm test`), `terraform` (`scripts/check-infra.js`) and `e2e`. A new push cancels the old runs. The `e2e` job has no AWS login, and it uploads `e2e-report` for 14 days only when it fails. Failing tests show as annotations.
> - **Merge block.** A ruleset file in the repo requires a PR and the six checks. It also requires an up-to-date branch, allows only merge commits, and has no bypass. A doc gives the `gh api` command that applies it.
> - **Staging deploy.** `deploy-staging.yml` runs on each push to `master`, in the `staging` environment. It runs `pnpm deploy:staging` with auto-approve, and it uses a concurrency group that doesn't cancel the running deploy. A job whose commit isn't the newest `origin/master` deploys nothing and passes.
> - **Promote and Rollback.** `promote.yml` is a manual workflow with the choices "Staging's commit", "One release back" and "The tag below", plus a text field. A decision module picks the commit and the tag, or refuses before AWS. The job checks out the commit, installs, builds and runs `pnpm deploy:prod`. A Promote of an untagged commit creates a local UTC-dated tag before the deploy and pushes it after the deploy passes. A Rollback creates no tag.
> - **Guard.** `pnpm deploy:prod` runs `git fetch origin master` first. It refuses on a dirty or untracked working folder, on a commit that isn't in `origin/master`, and on a failed fetch. Each refusal names its reason.
> - **AWS login.** OIDC provider and two IAM roles in `infra/account/`. The workflows read `vars.AWS_ROLE_ARN`.
> - **Docs.** `docs/ci-cd.md` and small updates to the other docs and to the project `CLAUDE.md`.

- A. Yes, the paraphrase matches.
- B. No. Say what is wrong.

➡️ A. Reviewer B's paraphrase says the same things.

**Answer:**
Yes

---

❓ **Q2** - **"Staging's commit" with an unreadable `/version.json`**: What should "Staging's commit" do when `https://todos.msemko.com/version.json` can't be read?

Rule 11 refuses when Production already runs Staging's commit. Promote learns what Production runs from `/version.json`. The scenario "`/version.json` can't be read" (rules 12 and 20) says that "Staging's commit" still works in that case.

- A. Skip the "Production already runs that commit" check, deploy, and say in the run's summary that the check was skipped.
- B. Refuse before AWS, with "Can't read https://todos.msemko.com/version.json."

➡️ A. The scenario table already says that "Staging's commit" still works without the file. Option B contradicts that scenario.

**Answer:**
As recommended

---

❓ **Q3** - **A cancelled Staging deploy**: Does a cancelled Staging deploy count when Promote checks "Staging's commit"?

Rule 9 cancels a waiting Staging deploy when a third merge arrives. Rule 11 refuses when "the newest finished Staging deploy failed". Rule 11 also says that a skipped Staging deploy (rule 21) doesn't count. Nothing says what a cancelled one is.

- A. Ignore a cancelled Staging deploy, the same as a skipped one. Promote looks at the deploys before the cancelled one.
- B. Treat a cancelled Staging deploy as a failed one, so Promote refuses.

➡️ A. A cancelled Staging deploy never ran. Its commit is part of the newer deploy that replaced it (rule 9, "Three merges close together").

**Answer:**
As recommended

---

❓ **Q4** - **The token permission `actions: read`**: Should the Promote job also get `actions: read`?

The Promote job reads the Staging deploy runs through the GitHub API. GitHub needs the permission `actions: read` for that read. The Builder's Discretion entry "Token permissions" gives the Promote job only `contents: read`, `contents: write` and `id-token: write`. When a workflow names any permission, GitHub sets every unnamed permission to none.

- A. Yes. Add `actions: read` to the Promote job only.
- B. No. The Promote job reads the runs another way.

➡️ A. Without `actions: read`, the API call that finds Staging's commit fails.

**Answer:**
As recommended

---

❓ **Q5** - **The order of the Production Tags**: In which order should "One release back" sort the Production Tags?

A Production Tag has the form `prod-<date>-<number>`. A day can have ten or more Promotes. A plain text sort puts `prod-2026-12-03-10` before `prod-2026-12-03-9`.

- A. By the date, then by the number as a number. `prod-2026-12-03-10` then comes after `prod-2026-12-03-9`.
- B. By the date and time that git records on each tag.

➡️ A. The order then comes from the tag's name alone, and a tag made by hand after a failed push (rule 15) still sorts in its right place.

**Answer:**
As recommended

---

❓ **Q6** - **Where the tests of the two seams run**: Should the tests of both seams run in the `unit-tests` check?

Rule 1 runs the unit tests of every package with a `test` script. The root `package.json` has `"test": "pnpm -r test"`. With pnpm's default settings, `pnpm -r` runs the script in each workspace package from `pnpm-workspace.yaml`, but not in the root. So a test file at the root runs in no check today.

- A. Yes. The code of both seams and their tests go in a workspace package that has a `test` script. The builder picks the package.
- B. Yes. The code stays at the root, and the root `test` script also runs the root's tests.
- C. No. The seam tests run only on the developer's laptop.

➡️ A. The `unit-tests` check then runs the seam tests with no change to the root scripts.

**Answer:**
as recommended

---

❓ **Q7** - **Two refusals of rule 11 at once**: When two of rule 11's refusals are true at the same time, which message should Promote show?

Example: Production runs `c3c3c3c`. The Staging deploy for `c3c3c3c` passed, then the one for `d4d4d4d` failed. "The newest Staging deploy failed" and "Production already runs c3c3c3c" are both true. Rule 11 lists its three refusals in this order: the newest finished Staging deploy failed, no Staging deploy ever passed, Production already runs that commit.

- A. Check in the order that rule 11 lists, and show only the first refusal that is true.
- B. Show every refusal that is true, one per line.

➡️ A. The first refusal tells the developer to fix Staging first, and that fix also changes the second refusal.

**Answer:**
As recommended

---
