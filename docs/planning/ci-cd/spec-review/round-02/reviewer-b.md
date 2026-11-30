# Spec review: reviewer b

## Paraphrase

I would build three workflows (pr-checks, deploy-staging, promote), a ruleset JSON plus a `gh api` doc, OIDC provider and two roles in `infra/account/`, a guard on `pnpm deploy:prod`, and a deploy-decision module. Both are unit-tested in a workspace package.

- PR checks: six parallel jobs (lint, typecheck, build, unit-tests, terraform, e2e). A new push cancels the older runs. The ruleset requires a PR, the six checks, an up-to-date branch, merge commits only and no bypass.
- Staging deploy: each push to `master` runs `pnpm deploy:staging` with no prompt. One runs at a time, and a waiting run is replaced by a newer one. A re-run of an old commit deploys nothing and passes.
- Promote: a manual workflow with the choices "Staging's commit", "One release back" and "The tag below". It decides the commit (or refuses) before AWS, builds, creates a Production Tag on the runner if the commit has none, and runs `pnpm deploy:prod`. It pushes the tag only after success. Rollbacks create no tag.
- The guard on `deploy:prod`: it fetches `origin/master`, then refuses on a dirty tree, an untracked non-ignored file, a commit not in `origin/master`, or a failed fetch.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-3 | All green | Merge allowed, merge commit only |
| 1-3 | One red check | Merge blocked |
| 1-3 | A check still runs | Merge blocked until it finishes |
| 1-3 | A new push while the checks run | Runs for `b2b2b2b` cancelled; six new checks start for `c3c3c3c` |
| 1-3 | Behind `master` | Merge blocked until the branch is updated and the checks pass again |
| 1-3 | Admin, red check | Merge blocked (no bypass) |
| 1-3 | Direct push | Rejected by GitHub (PR required) |
| 4-7 | No infra change | `terraform` passes with "No changes in infra/: the Terraform checks are skipped." The exact message is unclear (see F9). |
| 4-7 | Badly formatted infra | `terraform` fails (fmt check) |
| 4-7 | A failing unit test | Annotation on `api/tests/todos.test.ts` line 40 (placement is a guess) |
| 4-7 | A failing e2e test | Annotation for the test; `e2e-report` artifact kept 14 days |
| 4-7 | All e2e tests pass | No artifact |
| 4-7 | No AWS in e2e | No AWS login step, no AWS call |
| 8-10 | A merge | One Staging deploy for `c3c3c3c` runs, with no prompt |
| 8-10 | Two merges close together | `c3c3c3c` waits, then deploys after `b2b2b2b` finishes |
| 8-10 | Three merges close together | `c3c3c3c` is cancelled; `d4d4d4d` waits and then deploys |
| 8-10 | `terraform apply` fails | Red run, email, nothing rolled back |
| 8-10 | The upload fails | Red run. Terraform changes stay, and the site files are not uploaded. |
| 8-10 | Fix after a failure | Rerun uses `c3c3c3c`; if `master` is newer, rule 21 skips it and it passes |
| 11 | The normal case | Deploy `c3c3c3c`; tag `prod-<UTC date>-<n>` created and pushed after success |
| 11 | A newer Staging deploy still runs | Deploy `c3c3c3c` |
| 11 | The newest Staging deploy failed | Refuse. The message isn't given. |
| 11 | No Staging deploy ever passed | Refuse. The message isn't given. |
| 11 | Production already runs that commit | Refuse. The message isn't given. |
| 11 | Promote after a Rollback | Deploy `d4d4d4d` with the existing tag `prod-2026-12-03-2`; no new tag |
| 12/20 | One back | `prod-2026-12-02-1` or the previous tag by date and number (the tag list isn't given) |
| 12/20 | Two back | The tag before `prod-2026-12-02-1` |
| 12/20 | No earlier tag | Refuse. The message isn't given. |
| 12/20 | Production runs an untagged commit | Refuse. The message isn't given. |
| 12/20 | `/version.json` can't be read | "One release back" refuses. The message isn't given. |
| 12/20 | A tag in the field | Deploy that tag's commit, no new tag |
| 12/20 | An unknown tag | Refuse. The message isn't given. |
| 12/20 | An empty field | Refuse. The message isn't given. |
| 12/20 | Text with another choice | Refuse. The message isn't given. |
| 13-16 | A successful Promote | Tag `prod-2026-12-03-1` on `c3c3c3c`, pushed after the deploy |
| 13-16 | The second Promote of a day | Tag `prod-2026-12-03-2` |
| 13-16 | The day changes | Tag `prod-2026-12-04-1` (UTC date) |
| 13-16 | A failed Promote | Red run, no tag pushed |
| 13-16 | The tag push fails | Red run; summary says no pushed tag and gives the commands |
| 13-16 | A Rollback | Deploy the commit of `prod-2026-12-01-1`, no tag |
| 13-16 | A second click while a deploy runs | The Rollback waits |
| 13-16 | A third click while one waits | The waiting Rollback is cancelled; the new Promote waits |
| 17-19 | The button from a branch | Run fails before AWS (environment allows only `master`) |
| 17-19 | A clean laptop deploy | Guard passes; deploy goes on |
| 17-19 | Uncommitted changes | Refuse, naming the reason. The text isn't given. |
| 17-19 | An untracked file | Refuse. The text isn't given. |
| 17-19 | An unpushed commit | Refuse. The text isn't given. |
| 17-19 | A Production Tag on the laptop | Guard passes, if the tag is in `origin/master` history |
| 17-19 | No network | Refuse. The text isn't given. |
| 17-19 | Staging from a branch | Deploys with no guard |
| 21 | Re-run of an old run | Nothing deployed, job passes, summary names `d4d4d4d` |
| 21 | Re-run of the newest run | Deploys `c3c3c3c` normally |

## Findings

### F1 - Blocker - Refusal messages are not in the spec

- **Where:** "Refusals" ("Each refusal message is the literal text in a scenario table's Then cell"); all Then columns of rules 11, 12/20 and 18.
- **Problem:** The Then cells are empty, so no refusal text exists. The guard messages (rule 18) and the Promote messages (rule 11, 12, 20) have no literal text. The summary texts of rule 21, of the unreadable `/version.json` skip and of the tag-push failure also have no literal text.
- **Why it matters:** Seams 1 and 2 check "literal values" and messages. Each builder writes different text, and no test can pass for both.

### F2 - Major - A skipped Staging deploy looks like a success

- **Where:** Rule 21 and rule 11, plus the seam 1 facts.
- **Problem:** Rule 21 says a skipped deploy "passes". Rule 11 says a skipped deploy doesn't count. The spec doesn't say how Promote tells a skipped pass from a real pass through the GitHub API. The seam 1 facts ("Staging deploy runs") don't name a "skipped" field. Rule 11's refusal order also doesn't say whether "newest finished deploy failed" ignores a skipped deploy.
- **Why it matters:** One builder counts the skipped deploy as the last successful deploy, so Promote ships a commit Staging never ran. Another builder skips it.

### F3 - Major - How "Production already runs that commit" is decided

- **Where:** Rule 11, rule 12, the seam 1 facts.
- **Problem:** `/version.json` shows a tag, or a `tag-N-gSHA` string, or a bare SHA. The spec doesn't say how to compare it with Staging's commit. A tag needs a lookup of the commit. A laptop deploy of an untagged commit needs SHA parsing. The seam 1 facts list "Production Tags" but not their commits.
- **Why it matters:** Builders disagree on the untagged and bare-SHA cases. For example, Production shows `...-1-2-ge5e5e5e` and Staging runs `e5e5e5e`. One builder refuses, another deploys.

### F4 - Major - Validity of the text field in "The tag below"

- **Where:** Rule 20.
- **Problem:** "Any other text" fails, but the spec doesn't define a "Production Tag". A tag with the `prod-` format that doesn't exist is one case. A non-`prod-` tag that exists in git, such as `v1.0`, is another. A branch name or a SHA is a third. Whitespace around the tag is a fourth.
- **Why it matters:** The builders ship different accept and reject sets for the same input.

### F5 - Major - The tag number and the unpushed-tag case

- **Where:** Rule 15.
- **Problem:** "The number counts the Promotes of that day" doesn't say what it counts. It could count the pushed tags that have that UTC date. After a failed tag push (Production runs the commit, and the tag is unpushed), the next Promote reuses the number or skips it. The spec doesn't say which. `/version.json` could then show a name that points to two commits.
- **Why it matters:** Builders ship different numbering after a failure. This also touches the "at most one tag per commit" constraint.

### F6 - Major - The "One release back" order after a Rollback or an untagged laptop deploy

- **Where:** Rule 12.
- **Problem:** The rule is "the tag just before the tag `/version.json` shows". This is by date and number, not by commit ancestry. After a Rollback to an older tag, the next "One release back" moves further back in the sorted list. That is probably intended, but the spec never states it. Nor does it say whether deleted or non-`master` tags count.
- **Why it matters:** A builder who uses the history order ships a different result.

### F7 - Major - No manual check for rules 5, 6, 7 and 1

- **Where:** "Verified another way" and "Rules with no automated test".
- **Problem:** Rules 5 to 7 (annotations, the artifact, no AWS in e2e) and the six check names of rule 1 are in no seam. The "Verified another way" list leaves them out. Testing Decisions says the manual checks "cover them", but the list names only rules 2, 3, 9, 14, 17, 8, 10, 11 and 15.
- **Why it matters:** No test or manual check observes these rules, so a builder can skip them with no sign.

### F8 - Major - Rule 21 and "the newest `origin/master`"

- **Where:** Rule 21.
- **Problem:** The job needs the `origin/master` tip when it starts. The spec doesn't say if the job fetches it or reads it from the checkout. The checkout is the commit of the event, so it can be stale. The skip is a "pass", so a stale read deploys old code to Staging. The case where `master` is newer but its own deploy was cancelled or failed isn't covered either.
- **Why it matters:** Builders ship different freshness of the check. The result is Staging behind `master`, which rule 21 forbids.

### F9 - Major - The `unit-tests` command and its reporter

- **Where:** Implementation Decisions, PR Checks.
- **Problem:** The job runs `pnpm test` and uses the Vitest `verbose` reporter. Root `pnpm test` is `pnpm -r test`, which runs plain `vitest run`. A `test:verbose` script exists but is not named as the job's command. The spec doesn't say how the reporter is set: the command, or the package configs. That could change local output, against invariant 6. Rule 4's text ("No changes in infra/") is also only a prefix of the actual script line "No changes in infra/: the Terraform checks are skipped."
- **Why it matters:** Builders ship different commands and different local output.

### F10 - Major - A failed run of Promote after the tag is created on the runner

- **Where:** Rule 15 with rule 13.
- **Problem:** The tag is created locally before `pnpm deploy:prod`, so `git describe` sees the tag. The guard on `deploy:prod` treats the working folder as clean, so the local tag is fine. But a build or Terraform failure leaves no deploy and no tag. If `terraform apply` passes and the upload fails, Production is half-deployed. The spec doesn't say whether the tag is pushed. Rule 15 says only "after the deploy passes", and the summary for a half-deploy is not described.
- **Why it matters:** Builders ship different tag and summary behavior for a partly failed Production deploy.
