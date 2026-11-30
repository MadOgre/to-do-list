# Spec review: reviewer b

## Paraphrase

I would build three GitHub workflows, a guard, a decision module and AWS OIDC setup.

- `pr-checks.yml` runs six parallel jobs on each PR into `master`: lint, typecheck, build, unit-tests, terraform and e2e. A new push cancels the older runs. A JSON ruleset file for `master` requires a PR, the six checks, an up-to-date branch and merge commits only, with no bypass. A doc gives the `gh api` command that applies it.
- `deploy-staging.yml` runs on each push to `master`. It runs `pnpm deploy:staging` with auto-approve. One deploy runs at a time, and a waiting deploy is replaced by a newer one. If the run's commit isn't the newest `origin/master`, it deploys nothing and passes with a summary.
- `promote.yml` is started by hand. It has a choice (Staging's commit, One release back, The tag below) and a tag text field. A decision module picks the commit, or refuses before AWS. Then the job checks out the commit, installs, builds and runs `pnpm deploy:prod`. For a new Promote it creates a `prod-<UTC date>-<n>` tag on the runner before the deploy, and pushes it only after the deploy passes. A Rollback makes no tag.
- `deploy:prod` gets a guard. It fetches `origin/master`, then refuses on a dirty or untracked tree, a commit not in `origin/master`, or a failed fetch.
- `infra/account/` gets an OIDC provider and two IAM roles, one per environment. A `docs/ci-cd.md` doc covers the first-time setup.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-3 | All green | Merge button enabled, merge commit only |
| 1-3 | One red check | Merge blocked |
| 1-3 | A check still runs | Merge blocked until it finishes |
| 1-3 | A new push while the checks run | The `b2b2b2b` checks are cancelled, and six new checks start for `c3c3c3c` |
| 1-3 | Behind `master` | PR #14 can't merge until it is updated, and the six checks run again |
| 1-3 | Admin, red check | Blocked, because there is no bypass |
| 1-3 | Direct push | GitHub rejects the push |
| 4-7 | No infra change | `terraform` passes with "No changes in infra/" |
| 4-7 | Badly formatted infra | `terraform` fails on `terraform fmt -check` |
| 4-7 | A failing unit test | An annotation at `api/tests/todos.test.ts` line 40. The spec doesn't say the exact text. |
| 4-7 | A failing e2e test | An annotation for "creates a Todo", the `e2e` check is red, and the artifact `e2e-report` is kept 14 days |
| 4-7 | All e2e tests pass | Green, with no artifact |
| 4-7 | No AWS in e2e | No AWS login step, and the job uses DynamoDB Local |
| 8-10 | A merge | One Staging deploy for `c3c3c3c` runs `pnpm deploy:staging` |
| 8-10 | Two merges close together | `c3c3c3c` waits, then runs after `b2b2b2b` |
| 8-10 | Three merges close together | `c3c3c3c` is cancelled, and `d4d4d4d` runs after `b2b2b2b` |
| 8-10 | `terraform apply` fails | Red run, email, no upload, nothing goes back |
| 8-10 | The upload fails | Red run, email. Infra is already applied. |
| 8-10 | Fix after a failure | Rerun deploys `c3c3c3c` only if it is the newest `master`. Otherwise rule 21 skips it. The spec doesn't say what happens to the commits in between. |
| 11 | The normal case | Deploy `c3c3c3c`, tag it |
| 11 | A newer Staging deploy still runs | Deploy `c3c3c3c` |
| 11 | The newest Staging deploy failed | Refuse before AWS. The message is not given. |
| 11 | No Staging deploy ever passed | Refuse before AWS. The message is not given. |
| 11 | Production already runs that commit | Refuse before AWS. The message is not given. |
| 11 | Promote after a Rollback | Deploy `d4d4d4d`, create no new tag, and `/version.json` shows `-2` |
| 12/20 | One back | The tag before `prod-2026-12-03-1`, probably `prod-2026-12-02-1` |
| 12/20 | Two back | `prod-2026-12-01-1` |
| 12/20 | No earlier tag | The spec doesn't say: refuse or no-op, and no message |
| 12/20 | Production runs an untagged commit | The spec doesn't say: the base tag `-1`, or the tag before it |
| 12/20 | `/version.json` can't be read | The spec doesn't say: Open Question 1 covers only "Staging's commit" |
| 12/20 | A tag in the field | Deploy that tag's commit, no new tag |
| 12/20 | An unknown tag | Fail before AWS. The message is not given. |
| 12/20 | An empty field | Fail before AWS |
| 12/20 | Text with another choice | Fail before AWS |
| 13-16 | A successful Promote | Tag `prod-2026-12-03-1` is created, then pushed after the deploy passes |
| 13-16 | The second Promote of a day | `prod-2026-12-03-2` |
| 13-16 | The day changes | `prod-2026-12-04-1` (UTC) |
| 13-16 | A failed Promote | No tag is pushed |
| 13-16 | The tag push fails | The spec doesn't say whether the run is red, whether Production keeps the new code, or how the next Promote avoids reusing the number |
| 13-16 | A Rollback | Deploy that tag's commit, no tag |
| 13-16 | A second click while a deploy runs | The Rollback waits |
| 13-16 | A third click while one waits | The waiting Rollback is cancelled, and the new Promote waits |
| 17-19 | The button from a branch | The run fails before AWS |
| 17-19 | A clean laptop deploy | The guard passes, and the deploy goes on |
| 17-19 | Uncommitted changes | Refuse, naming the reason, exit non-zero |
| 17-19 | An untracked file | Refuse |
| 17-19 | An unpushed commit | Refuse, because the commit isn't in `origin/master` |
| 17-19 | A Production Tag on the laptop | Passes if the tagged commit is in `origin/master` |
| 17-19 | No network | Refuse, naming the fetch failure |
| 17-19 | Staging from a branch | The deploy runs with no guard |
| 21 | Re-run of an old run | Nothing is deployed, the job passes, and the summary names `d4d4d4d` |
| 21 | Re-run of the newest run | Deploys `c3c3c3c` |

## Findings

### F1 - Blocker - Open Questions are unresolved, and each one changes behavior

- **Where:** Open Questions 1-5.
- **Problem:**
  - Q1: "Staging's commit" with an unreadable `/version.json` can go ahead (A) or be refused (B).
  - Q2: a cancelled Staging deploy counts as ignored or as failed.
  - Q3: whether the Promote job can read the runs through the API at all.
  - Q4: the tag sort order.
  - Q5: whether the seam tests run in the `unit-tests` check.
- **Why it matters:** Two builders ship different Promote results, and a builder may build a Promote job that gets a 403 when it reads the Staging runs.

### F2 - Blocker - Root `pnpm test` runs only workspace packages, so seam tests may run nowhere

- **Where:** Rule 1, Testing Decisions, Open Question 5. The root `package.json` has `"test": "pnpm -r test"`.
- **Problem:** The spec doesn't say where the decision module and the guard test live. It also doesn't say whether the PR check runs them. A rule with no required check cannot protect the merge.
- **Why it matters:** The builder may put the module in a place that no required check runs.

### F3 - Major - "Rule 11" refusals and rule 20 interaction

- **Where:** Rules 11, 12, 20.
- **Problem:**
  - The spec doesn't say if the "Production already runs that commit" refusal applies to "The tag below" and "One release back".
  - It also doesn't say what happens when a Rollback target is the commit Production runs now.
  - No refusal message text is given for any case. Seam 1 tests literal refusal messages.
- **Why it matters:** The refusal messages and the cases differ between builders, and tests can't be written to a literal.

### F4 - Major - "One release back" edge cases are undefined

- **Where:** Rule 12 table: "No earlier tag", "Production runs an untagged commit", "`/version.json` can't be read".
- **Problem:**
  - With `prod-2026-12-03-1-2-ge5e5e5e`, the spec doesn't say if "just before" means the tag before `-1` or `-1` itself. Going to `-1` is arguably a one-step Rollback of the laptop deploy.
  - It also doesn't say what happens with no earlier tag.
  - It doesn't say what happens when the JSON is unreadable, or lacks a tag, or has a non-tag value such as a bare hash.
  - Each case needs a result and a message.
- **Why it matters:** These are the stated edge cases, and the Then column is empty with no rule to derive it.

### F5 - Major - A skipped deploy is hard to tell from a real pass

- **Where:** Rule 21 and rule 11.
- **Problem:** Rule 21 says a stale deploy "passes", and rule 11 says a skipped deploy doesn't count. The workflow finds the last successful run through the GitHub API, where a skipped run looks like a success. The spec doesn't say how Promote tells them apart (a step output, a job conclusion, or the summary text).
- **Why it matters:** A builder could count a skipped run as Staging's commit, and promote code that never reached Staging.

### F6 - Major - Failure of the tag push, and of the tag number

- **Where:** Rule 15, scenario "The tag push fails".
- **Problem:**
  - The deploy has already changed Production, but the tag is missing.
  - The spec doesn't say if the run is red, how the developer recovers, or how the next Promote avoids reusing the number or giving a second tag to the same commit.
  - It also doesn't say where the number comes from: the remote tags or the local ones, and whether the tags are fetched before counting.
  - It doesn't say what happens when two Promotes' tag creation races.
- **Why it matters:** `/version.json` and the tag history can drift apart, and builders would handle it differently.

### F7 - Major - Re-run semantics for rule 21 and gaps in Staging

- **Where:** Rules 8-10, 21, and the "Fix after a failure" scenario.
- **Problem:** The spec doesn't say what is expected when the failed run is for an older commit than the newest `master`. The run is skipped and passes, so the failure goes away with no deploy of the commit. The spec doesn't say if the intended fix is to wait for the newest run. It also doesn't say how "newest `origin/master`" is read, since the job starts later than the push.
- **Why it matters:** The developer sees a green run that deployed nothing.

### F8 - Major - "Untracked files" in the guard

- **Where:** Rule 18 and the guard.
- **Problem:** The spec doesn't say if gitignored files count (`.env`, `node_modules`, build output). A builder who counts them blocks every laptop deploy. A builder who doesn't count them differs from a "clean tree" test. It also doesn't say what "commit" is: `HEAD`. In the CI Promote it is a detached checkout of an old tag.
- **Why it matters:** The seam 2 outcome differs between builders.

### F9 - Major - Rule 17 has no observable mechanism or seam

- **Where:** Rule 17 and the "button from a branch" scenario.
- **Problem:** The rule says a run from another branch "fails before it reaches AWS". The environment's "deployment branches: master only" rule causes that, but the spec doesn't say whether the workflow also checks the ref in a first step. For the Staging deploy, which runs only on push to `master`, the rule is not stated.
- **Why it matters:** Whether the failure is a clear red step or a blocked deployment differs. The "no AWS reached" claim has no check in Testing Decisions.

### F10 - Major - The e2e check and the "unit-tests" check need undefined setup

- **Where:** Implementation Decisions, PR Checks.
- **Problem:**
  - The `terraform` job needs a local `master` created from `origin/master`. For a PR from a fork or a branch behind `master`, the spec doesn't say what the job compares against.
  - The `e2e` job runs `bin/setup-local-deps.sh`, which may need DynamoDB Local or Java. The spec doesn't say that it works on a runner with no sudo or a changed OS.
  - The spec says the checks need no secret, but the `terraform` job downloads providers over the network.
- **Why it matters:** A builder verifying this must guess. These are code claims that the spec makes without a check.
