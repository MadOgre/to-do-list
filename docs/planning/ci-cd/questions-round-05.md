# Round 5 questions: the scenarios

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

Each question gives one rule or a group of rules, with concrete cases. A case has a **Given** (the situation, with real values) and a **Then** (what you see). The cases become the tests and the manual checks later. Correct any **Then** that is wrong.

The commits in the cases are made up: `a1a1a1a`, `b2b2b2b`, `c3c3c3c` and so on, oldest first. The dates are in 2026.

Rule 20 is new. It comes from your answer "option B" in round 4, Q1: "The tag below" deploys the commit of the Production Tag in the text field.

---

❓ **Q1** - **Rules 1 to 3: the PR Checks and the merge**: Are these results right?

| Case | Given | Then |
| --- | --- | --- |
| All green | PR #14 from `feature/x`, up to date with `master`, all six checks pass | The **Merge pull request** button works, and offers only "Create a merge commit". |
| One red check | PR #14, `e2e` fails, the other five pass | The button is grey, with "Merging is blocked". The PR lists `e2e` as failed. |
| A check still runs | PR #14, five checks pass, `e2e` still runs | The button is grey until `e2e` finishes and passes. |
| A new push while the checks run | PR #14, the checks for commit `b2b2b2b` run, and you push `c3c3c3c` | GitHub cancels the runs for `b2b2b2b`, and starts six new checks for `c3c3c3c`. The cancelled runs don't block the merge. |
| Behind `master` | PR #14 is green, then PR #15 merges into `master` | PR #14 shows "This branch is out-of-date with the base branch" and an **Update branch** button. The merge stays blocked until the update's six checks pass. |
| Admin, red check | You, the repo admin, open PR #14 with a red `lint` check | No bypass box shows, and `gh pr merge 14 --admin` fails. |
| Direct push | `git push origin master` with a new commit on `master` | GitHub refuses the push, with an error that names the ruleset. |

📘 **Background:** Primer sections 5 and 12.

Also checked, nothing to decide: draft PRs (the checks run the same way), a PR into another branch (no checks, no deploy), PRs from forks (the six checks need no secret, so the checks run the same way).

➡️ Yes, all seven results are right.

**Answer:**
Yes

---

❓ **Q2** - **Rules 4 to 7: what the checks report**: Are these results right?

| Case | Given | Then |
| --- | --- | --- |
| No infra change | PR #14 changes only `frontend/src/` and `docs/` | `terraform` passes. Its log says "No changes in infra/: the Terraform checks are skipped." |
| Badly formatted infra | PR #14 changes `infra/modules/app/site.tf`, and the file fails `terraform fmt -check` | `terraform` fails. Its log names `infra/modules/app/site.tf`. |
| A failing unit test | `api/tests/todos.test.ts` line 40 expects `404`, and gets `500` | `unit-tests` fails. A red annotation names the test, and shows next to line 40 in **Files changed**. The log lists every test, with the passed ones too. |
| A failing e2e test | The e2e test "creates a Todo" fails | `e2e` fails, with a red annotation for "creates a Todo". The run's page has an artifact `e2e-report`, with the HTML report, the trace and the screenshot. GitHub keeps the artifact for 14 days. |
| All e2e tests pass | All e2e tests pass | `e2e` passes. The run's page has no artifact. |
| No AWS in e2e | Any run of `e2e` | The job has no AWS role and no AWS keys. The tests use DynamoDB Local on port 8000 and the table `tdl-e2e-todos`. |

📘 **Background:** Primer section 11. The 14 days for the artifact are a proposal. GitHub's default is 90 days, and a failure report is rarely useful after two weeks.

Also checked, nothing to decide: a flaky e2e test (retries stay at 0, as in `e2e/playwright.config.ts`, so a flaky test fails the check, and **Re-run jobs** runs it again).

➡️ Yes, all six results are right, with 14 days for the artifact.

**Answer:**
Yes

---

❓ **Q3** - **Rules 8 to 10: the Staging deploy**: Are these results right?

| Case | Given | Then |
| --- | --- | --- |
| A merge | PR #14 merges, and `master` becomes `c3c3c3c` | The "Deploy Staging" workflow starts for `c3c3c3c`. When the run passes, `https://todos-staging.msemko.com/version.json` shows the `git describe` value of `c3c3c3c`, such as `prod-2026-12-01-1-4-gc3c3c3c`. |
| Two merges close together | `b2b2b2b` deploys, then `c3c3c3c` merges | The run for `c3c3c3c` shows "Waiting", and starts when the run for `b2b2b2b` ends. |
| Three merges close together | `b2b2b2b` deploys, `c3c3c3c` waits, then `d4d4d4d` merges | GitHub cancels the waiting run for `c3c3c3c`. The run for `d4d4d4d` waits, then deploys. Staging never runs `c3c3c3c` alone, and `d4d4d4d` contains `c3c3c3c` anyway. |
| `terraform apply` fails | The run for `c3c3c3c` fails during `terraform apply` | The run is red, and GitHub emails you. The upload never runs, so Staging's site still shows the frontend of the last good deploy. Some AWS resources may already have changed. Nothing goes back automatically. |
| The upload fails | `terraform apply` passes, then `aws s3 sync` fails | The run is red, and GitHub emails you. Staging may serve a mix of old and new frontend files until the next successful deploy. |
| Fix after a failure | The run for `c3c3c3c` failed, and you click **Re-run jobs** | The same commit deploys again from the start. |

📘 **Background:** Primer section 9. The upload order in `bin/upload-frontend.sh` (new assets first, then `index.html`, then the old assets go) keeps a half-done upload as safe as it can be.

Also checked, nothing to decide: a merge commit that changes only docs (it deploys anyway, and Terraform finds no changes), the Terraform lock (the `concurrency` group stops a second apply first).

➡️ Yes, all six results are right.

**Answer:**
Yes

---

❓ **Q4** - **Rule 11: "Staging's commit"**: Are these results right?

| Case | Given | Then |
| --- | --- | --- |
| The normal case | The last Staging deploy, for `c3c3c3c`, passed. Production runs `b2b2b2b` | Promote deploys `c3c3c3c` to Production. |
| A newer Staging deploy still runs | The Staging deploy for `c3c3c3c` passed, and the one for `d4d4d4d` still runs | Promote deploys `c3c3c3c`. The run's summary says that a newer Staging deploy, for `d4d4d4d`, was still running. |
| The newest Staging deploy failed | The Staging deploy for `c3c3c3c` passed, then the one for `d4d4d4d` failed | Promote refuses, before it reaches AWS: "The newest Staging deploy, for d4d4d4d, failed. Fix Staging first, or choose The tag below." |
| No Staging deploy ever passed | The first days after this feature ships, and no "Deploy Staging" run passed yet | Promote refuses, before it reaches AWS: "No Staging deploy has passed yet." |
| Production already runs that commit | Staging and Production both run `c3c3c3c`, which has the tag `prod-2026-12-01-1` | Promote refuses, before it reaches AWS: "Production already runs c3c3c3c (prod-2026-12-01-1)." To deploy the same release again, choose "The tag below" with `prod-2026-12-01-1`. |

📘 **Background:** The third case is a choice. After a failed deploy, Staging may be half on `d4d4d4d`, so "the commit that Staging runs" is unclear. The recommendation refuses. The other choice deploys `c3c3c3c`, which passed on Staging earlier.

➡️ Yes, all five results are right.

**Answer:**
Yes

---

❓ **Q5** - **Rules 12 and 20: "One release back" and "The tag below"**: Should the button learn what Production runs now from Production's public `/version.json`, and are these results right?

A design point first. Rule 12 needs to know what Production runs now. ADR 0009 made `/version.json` exactly for this: "A later rollback feature needs that check." Production has no password, so the workflow can read `https://todos.msemko.com/version.json`. That file also sees a deploy from your laptop. GitHub's own record of the last deploy doesn't.

The cases assume three Production Tags: `prod-2026-12-01-1`, `prod-2026-12-02-1` and `prod-2026-12-03-1`.

| Case | Given | Then |
| --- | --- | --- |
| One back | `/version.json` shows `prod-2026-12-03-1` | "One release back" deploys `prod-2026-12-02-1`. |
| Two back | After the case above, `/version.json` shows `prod-2026-12-02-1` | "One release back" deploys `prod-2026-12-01-1`. |
| No earlier tag | `/version.json` shows `prod-2026-12-01-1` | Refused, before AWS: "prod-2026-12-01-1 is the oldest Production Tag." |
| Production runs an untagged commit | `/version.json` shows `prod-2026-12-03-1-2-ge5e5e5e`, after a laptop deploy of `e5e5e5e` | Refused, before AWS: "Production runs prod-2026-12-03-1-2-ge5e5e5e, which has no Production Tag. Choose The tag below." |
| `/version.json` can't be read | The site answers `503`, or the file isn't valid JSON | Refused, before AWS: "Can't read https://todos.msemko.com/version.json." "Staging's commit" and "The tag below" still work. |
| A tag in the field | "The tag below", text `prod-2026-12-01-1` | Deploys `prod-2026-12-01-1`'s commit. No new tag. |
| An unknown tag | "The tag below", text `v1.0` | Refused, before AWS: "v1.0 isn't a Production Tag." |
| An empty field | "The tag below", empty text | Refused, before AWS: "Type a Production Tag in the text field." |
| Text with another choice | "Staging's commit", text `prod-2026-12-01-1` | Refused, before AWS: "The text field is only for The tag below. Empty the field, or choose The tag below." |

📘 **Background:** The last case is a choice. The form always shows the text field (round 4, Q1). If the button ignored the field, a forgotten drop-down change would promote Staging, when you meant a Rollback. The recommendation refuses instead.

➡️ Yes, read Production's `/version.json`, and all nine results are right.

**Answer:**
Yes

---

❓ **Q6** - **Rules 13 to 16: Production deploys and tags**: Are these results right?

| Case | Given | Then |
| --- | --- | --- |
| A successful Promote | 3 December, no Production Tag yet that day. Promote deploys `c3c3c3c` | The tag `prod-2026-12-03-1` lands on `c3c3c3c`. `https://todos.msemko.com/version.json` shows `prod-2026-12-03-1`. |
| The second Promote of a day | `prod-2026-12-03-1` exists. Promote deploys `d4d4d4d` the same day | The tag is `prod-2026-12-03-2`. |
| The day changes | Promote runs at 23:30 on 3 December in your time zone, which is 04:30 on 4 December in UTC | The tag uses the UTC date: `prod-2026-12-04-1`. |
| A failed Promote | Promote of `d4d4d4d` fails during `terraform apply` | The run is red, and GitHub emails you. No tag. Production's `/version.json` still shows the old value, because the upload never ran. |
| The tag push fails | The deploy of `d4d4d4d` passes, then `git push` of the tag fails | The run is red, and the summary says that Production runs `d4d4d4d` with no pushed tag. `/version.json` already shows `prod-2026-12-03-2`. The summary gives the `git tag` and `git push` commands to fix the tag by hand. |
| A Rollback | "The tag below", `prod-2026-12-01-1` | Production runs that tag's commit. `/version.json` shows `prod-2026-12-01-1`. No new tag. |
| A second click while a deploy runs | A Promote runs, and you start a Rollback | The Rollback shows "Waiting", and starts when the Promote ends. |
| A third click while one waits | A Promote runs, a Rollback waits, and you start another Promote | GitHub cancels the waiting Rollback. The new Promote waits, then runs. |

📘 **Background:** For the first case to work, the workflow creates the tag on the runner **before** `pnpm deploy:prod`. Then `git describe` finds the new tag, and `/version.json` shows it. The workflow pushes the tag only after the deploy passes. A failed run's tag dies with the runner.

The UTC date in the third case is a choice. Runners use UTC, and a tag name shouldn't depend on where you are.

➡️ Yes, all eight results are right, with UTC dates.

**Answer:**
Yes

---

❓ **Q7** - **Rules 17 to 19: other branches and the laptop**: Are these results right?

| Case | Given | Then |
| --- | --- | --- |
| The button from a branch | **Run workflow** on Promote, with "Use workflow from" set to `feature/x` | The run fails before it reaches AWS, because the environment `production` allows only `master`. |
| A clean laptop deploy | On the laptop, `master` at `c3c3c3c` matches `origin/master`, with no changes. `pnpm deploy:prod` | The deploy runs as today. |
| Uncommitted changes | `api/src/index.ts` has an unsaved edit in git. `pnpm deploy:prod` | Refused before the build: "deploy:prod refused: the working folder has uncommitted changes." Nothing in AWS changes. |
| An untracked file | A new file `api/src/new-route.ts`, never added to git. `pnpm deploy:prod` | Refused, with the same message. The build would bundle the file, so the file counts as a change. |
| An unpushed commit | Local `master` has `e5e5e5e`, which isn't on `origin/master` yet | Refused: "deploy:prod refused: e5e5e5e isn't part of origin/master. Push it through a PR first." |
| A Production Tag on the laptop | `git checkout prod-2026-12-01-1`, then `pnpm deploy:prod` | The deploy runs: the tag's commit is part of `origin/master`. |
| No network | `git fetch origin master` fails | Refused: "deploy:prod refused: can't fetch origin/master." |
| Staging from a branch | On `feature/x`, with uncommitted changes. `pnpm deploy:staging` | The deploy runs, with no guard, as today. The next merge to `master` replaces it on Staging. |

📘 **Background:** Git ignores files listed in `.gitignore`, such as `node_modules` and `dist`, so those never count as changes.

➡️ Yes, all eight results are right.

**Answer:**
yes

---
