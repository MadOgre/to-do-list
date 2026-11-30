# Spec: CI/CD

## Scope

Every PR into `master` shows a green or red check for each test suite, and GitHub refuses the merge until all of them pass. Each merge then deploys `master` to Staging with no action from the developer. A button or a tag on the GitHub website then deploys the code that Staging runs to Production.

The smallest useful version has five parts:

1. **PR checks:** a workflow runs on each PR into `master`. The workflow runs lint, the type checks, the build and the end-to-end tests. It also runs the unit tests of every package with a `test` script, and the Terraform checks of `scripts/check-infra.js`. Each part shows up on the PR as its own check.
2. **The merge block:** a ruleset on `master` makes each check required, and requires a PR for every change to `master`.
3. **The Staging deploy:** a workflow on each push to `master` builds the code, runs `terraform apply` in `infra/envs/staging/` with no prompt, and runs `bin/upload-frontend.sh staging`.
4. **The Production deploy:** a workflow, started from the GitHub website, deploys the commit that Staging runs to Production, in the same three steps.
5. **The AWS login:** an OIDC identity provider and IAM roles in AWS let the two deploy workflows sign in. GitHub stores no AWS keys.

The Production deploy also does a manual Rollback, through the same button.

Out of scope:

- a preview Environment for each PR
- a Terraform plan as a PR comment
- end-to-end tests against Staging or Production
- more browsers in the e2e run
- dependency-update bots
- notifications outside GitHub
- release notes and a changelog
- `pnpm check:dev-start` in CI
- separate AWS accounts
- a fully automatic rollback (see Deferred)

## Behavior

### Rules 1 to 3: the PR Checks and the merge

Why: only checked code lands on `master`, and each part shows its own result. Source: questions-round-05.md, Q1.

1. Each PR into `master` starts six checks: `lint`, `typecheck`, `build`, `unit-tests`, `terraform` and `e2e`. A new push starts all six again.
2. A new push to a PR cancels the PR's checks that still run, and starts new ones.
3. GitHub merges a PR only when all six checks pass on the newest push, and the branch is up to date with `master`. Nobody can bypass the rule, and the only merge method is a merge commit.

| Case | Given | Then |
| --- | --- | --- |
| All green | PR #14 from `feature/x`, up to date with `master`, all six checks pass | The **Merge pull request** button works, and offers only "Create a merge commit". |
| One red check | PR #14, `e2e` fails, the other five pass | The button is grey, with "Merging is blocked". The PR lists `e2e` as failed. |
| A check still runs | PR #14, five checks pass, `e2e` still runs | The button is grey until `e2e` finishes and passes. |
| A new push while the checks run | PR #14, the checks for commit `b2b2b2b` run, and you push `c3c3c3c` | GitHub cancels the runs for `b2b2b2b`, and starts six new checks for `c3c3c3c`. The merge waits for those six. Results for `b2b2b2b` no longer count, whether they passed, failed or were cancelled. |
| Behind `master` | PR #14 is green, then PR #15 merges into `master` | PR #14 shows "This branch is out-of-date with the base branch" and an **Update branch** button. The merge stays blocked until the update's six checks pass. |
| Admin, red check | You, the repo admin, open PR #14 with a red `lint` check | No bypass box shows, and `gh pr merge 14 --admin` fails. |
| Direct push | `git push origin master` with a new commit on `master` | GitHub refuses the push, with an error that names the ruleset. |

Also checked, nothing to decide: draft PRs (the checks run the same way), a PR into another branch (no checks, no deploy). PRs from forks: the six checks need no secret, so the checks run the same way.

### Rules 4 to 7: what the checks report

Why: the developer sees which test failed without searching the log, and the e2e run never reaches AWS (invariant 3). Source: questions-round-05.md, Q2.

4. The `terraform` check passes with "No changes in infra/" when the PR changes nothing in `infra/`.
5. Each failing unit test and each failing e2e test shows as an annotation.
6. A failing `e2e` job uploads Playwright's report, traces and screenshots as the artifact `e2e-report`, kept for 14 days. A passing `e2e` job uploads nothing.
7. The `e2e` job never reaches AWS, and has no AWS login.

| Case | Given | Then |
| --- | --- | --- |
| No infra change | PR #14 changes only `frontend/src/` and `docs/` | `terraform` passes. Its log says "No changes in infra/: the Terraform checks are skipped." |
| Badly formatted infra | PR #14 changes `infra/modules/app/site.tf`, and the file fails `terraform fmt -check` | `terraform` fails. Its log names `infra/modules/app/site.tf`. |
| A failing unit test | `api/tests/todos.test.ts` line 40 expects `404`, and gets `500` | `unit-tests` fails. A red annotation names the test, and shows next to line 40 in **Files changed**. The log lists every test, with the passed ones too. |
| A failing e2e test | The e2e test "creates a Todo" fails | `e2e` fails, with a red annotation for "creates a Todo". The run's page has an artifact `e2e-report`, with the HTML report, the trace and the screenshot. GitHub keeps the artifact for 14 days. |
| All e2e tests pass | All e2e tests pass | `e2e` passes. The run's page has no artifact. |
| No AWS in e2e | Any run of `e2e` | The job has no AWS role and no AWS keys. The tests use DynamoDB Local on port 8000 and the table `tdl-e2e-todos`. |

Also checked, nothing to decide: a flaky e2e test. Retries stay at 0, as in `e2e/playwright.config.ts`. So a flaky test fails the check, and **Re-run jobs** runs it again.

### Rules 8 to 10: the Staging deploy

Why: Staging always runs the newest `master`, and an automatic rollback is deferred. Source: questions-round-05.md, Q3.

8. Each push to `master` starts one Staging deploy: `pnpm deploy:staging`, with no prompt.
9. Only one Staging deploy runs at a time. A new merge waits. When a third merge arrives, GitHub cancels the waiting second deploy.
10. A failed Staging deploy shows as a red run, and GitHub emails the developer. Nothing goes back automatically.

| Case | Given | Then |
| --- | --- | --- |
| A merge | PR #14 merges, and `master` becomes `c3c3c3c` | The "Deploy Staging" workflow starts for `c3c3c3c`. When the run passes, `https://todos-staging.msemko.com/version.json` shows the `git describe` value of `c3c3c3c`, such as `prod-2026-12-01-1-4-gc3c3c3c`. |
| Two merges close together | `b2b2b2b` deploys, then `c3c3c3c` merges | The run for `c3c3c3c` shows "Waiting", and starts when the run for `b2b2b2b` ends. |
| Three merges close together | `b2b2b2b` deploys, `c3c3c3c` waits, then `d4d4d4d` merges | GitHub cancels the waiting run for `c3c3c3c`. The run for `d4d4d4d` waits, then deploys. Staging never runs `c3c3c3c` alone, and `d4d4d4d` contains `c3c3c3c` anyway. |
| `terraform apply` fails | The run for `c3c3c3c` fails during `terraform apply` | The run is red, and GitHub emails you. The upload never runs, so Staging's site still shows the frontend of the last good deploy. Some AWS resources may already have changed. Nothing goes back automatically. |
| The upload fails | `terraform apply` passes, then `aws s3 sync` fails | The run is red, and GitHub emails you. Staging may serve a mix of old and new frontend files until the next successful deploy. |
| Fix after a failure | The run for `c3c3c3c` failed, and you click **Re-run jobs** | The same commit deploys again from the start. |

Also checked, nothing to decide: a merge commit that changes only docs (it deploys anyway, and Terraform finds no changes). The Terraform lock: the `concurrency` group stops a second apply first.

### Rule 11: "Staging's commit"

Why: only a commit that reached Staging successfully goes to Production. Source: questions-round-05.md, Q4.

11. "Staging's commit" deploys the commit of the last successful Staging deploy, even when a newer Staging deploy still runs. A skipped Staging deploy (rule 21) doesn't count. Promote refuses, before it reaches AWS, in three cases: the newest finished Staging deploy failed, no Staging deploy ever passed, or Production already runs that commit. When the commit already has a Production Tag, Promote deploys it and creates no new tag.

| Case | Given | Then |
| --- | --- | --- |
| The normal case | The last Staging deploy, for `c3c3c3c`, passed. Production runs `b2b2b2b` | Promote deploys `c3c3c3c` to Production. |
| A newer Staging deploy still runs | The Staging deploy for `c3c3c3c` passed, and the one for `d4d4d4d` still runs | Promote deploys `c3c3c3c`. The run's summary says that a newer Staging deploy, for `d4d4d4d`, was still running. |
| The newest Staging deploy failed | The Staging deploy for `c3c3c3c` passed, then the one for `d4d4d4d` failed | Promote refuses, before it reaches AWS: "The newest Staging deploy, for d4d4d4d, failed. Fix Staging first, or choose The tag below." |
| No Staging deploy ever passed | The first days after this feature ships, and no "Deploy Staging" run passed yet | Promote refuses, before it reaches AWS: "No Staging deploy has passed yet." |
| Production already runs that commit | Staging and Production both run `c3c3c3c`, which has the tag `prod-2026-12-01-1` | Promote refuses, before it reaches AWS: "Production already runs c3c3c3c (prod-2026-12-01-1)." To deploy the same release again, choose "The tag below" with `prod-2026-12-01-1`. |

Added in round 6 (questions-round-06.md, Q1), from a case that the developer found in the chat:

| Case | Given | Then |
| --- | --- | --- |
| Promote after a Rollback | Production runs `prod-2026-12-03-1`. Staging runs `d4d4d4d`, which has `prod-2026-12-03-2` | Promote deploys `d4d4d4d`, and creates no new tag. `/version.json` shows `prod-2026-12-03-2`. |

Why: a second tag on one commit gives `git describe` two names, and `/version.json` could show either one.

### Rules 12 and 20: "One release back" and "The tag below"

Why: repeated clicks walk back one release at a time, and a forgotten drop-down change can't promote Staging by mistake. The workflow reads what Production runs from `https://todos.msemko.com/version.json`, which ADR 0009 made for this, and which also sees a laptop deploy. Source: questions-round-05.md, Q5.

12. "One release back" deploys the Production Tag just before the tag that Production's `/version.json` shows.
20. "The tag below" deploys the commit of the Production Tag in the text field. Any other text, an empty field, and text with another choice fail the run before it reaches AWS.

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

Also settled by the table above (spec-review round 1):

- "One release back" refuses before AWS in three cases. The first case is a `/version.json` value that isn't a Production Tag, such as a tag with a distance and a short SHA, or a bare SHA. The other two are no earlier Production Tag, and a `/version.json` that can't be read.
- When `/version.json` can't be read, "Staging's commit" and "The tag below" still work. "Staging's commit" then skips the "Production already runs that commit" check, deploys, and says in the run's summary that the check was skipped.
- "One release back" sorts the Production Tags by the date, then by the number as a number. `prod-2026-12-03-10` comes after `prod-2026-12-03-9`.
- The "Production already runs that commit" refusal of rule 11 belongs to "Staging's commit" only. "The tag below" deploys the tag that Production already runs, if the developer types it.

### Rules 13 to 16: Production deploys and tags

Why: one rule for the laptop and CI, and a tag marks only a commit that Production really ran. Source: questions-round-05.md, Q6.

13. Each Promote and each Rollback runs `pnpm deploy:prod`, so the guard checks that the commit is part of `origin/master`.
14. Only one Production deploy runs at a time, and a second one waits. A third click while the second waits cancels the second.
15. A Promote of a commit with no Production Tag creates the next Production Tag on the runner before `pnpm deploy:prod`, so `/version.json` shows the new tag. The workflow pushes the tag only after the deploy passes. A failed Promote pushes no tag. The tag's date is the UTC date.
16. A Rollback creates no tag.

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

Also settled by the table above (spec-review round 1):

- When the tag push fails after a deploy that passed, the run is red. The summary says that Production runs the commit with no pushed tag, and gives the `git tag` and `git push` commands.

### Rules 17 to 19: other branches and the laptop

Why: a changed workflow file on a branch can't deploy, and only reviewed code reaches Production. Source: questions-round-05.md, Q7.

17. The deploy workflows run only from `master`. A run from another branch fails before it reaches AWS.
18. `pnpm deploy:prod` refuses to start when the working folder has uncommitted changes or untracked files, when the commit isn't part of `origin/master`, or when `git fetch origin master` fails. The refusal names the reason, and changes nothing in AWS.
19. `pnpm deploy:staging` has no guard.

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

Also settled by the table above and the invariants (spec-review round 1):

- A run from another branch fails because the GitHub environment allows only `master`.
- "Part of `origin/master`" means the commit is the tip of `origin/master` or an older commit in its history. A checkout of an older Production Tag passes.
- Files that git ignores, such as `.env`, `node_modules` and `dist`, don't count as untracked files. Invariant 1 needs this: the laptop has an ignored `.env`, and `pnpm deploy:prod` builds into an ignored `dist`.

### Rule 21: a re-run of an old Staging deploy

Why: a **Re-run jobs** click uses the run's old commit, and must never put Staging behind `master`. Source: questions-round-06.md, Q2.

21. A Staging deploy whose commit isn't the newest `origin/master` when the job starts deploys nothing, and passes. Its summary names the newer `master` commit.

| Case | Given | Then |
| --- | --- | --- |
| Re-run of an old run | `master` is `d4d4d4d`. You re-run the failed Staging deploy for `c3c3c3c` | The run passes with nothing deployed. Its summary says: "Skipped: master is now d4d4d4d, and its own deploy covers c3c3c3c." |
| Re-run of the newest run | `master` is `c3c3c3c`. You re-run its failed Staging deploy | The run deploys `c3c3c3c`. |

### Refusals

- Each refusal message is the literal text in a scenario table's Then cell.
- Promote ignores a cancelled Staging deploy, the same as a skipped one, and looks at the deploys before it.
- When two of rule 11's refusals are true at once, Promote checks in the order that rule 11 lists. Promote shows only the first refusal that is true.
- A refusal fails the run, before it reaches AWS. Rule 20 says "fail the run", and the table of rules 12 and 20 calls the same results "Refused".

### Verified another way

- **The ruleset, the environments and the concurrency groups (rules 2, 3, 9, 14 and 17):** these behaviors live in GitHub's settings and GitHub's runner, not in the repo's code. A manual check after the first-time setup verifies them. The check tries a PR with a red check, a direct push to `master` and two merges close together. It also tries two Promote clicks, and a run of Promote from a branch.
- **The real deploys (rules 8, 10, 11 and 15):** a manual check of the first Staging deploy and the first Promote verifies them, with `/version.json` on both sites.

## Invariants

1. **The deploys from the laptop still work.** `pnpm deploy:staging` and `pnpm deploy:prod` (root `package.json`) keep working, as an emergency path when GitHub is down.
2. **`/version.json` still holds the `git describe` value** of the deployed code (`bin/upload-frontend.sh`, ADR 0009). A CI deploy writes the same value that a laptop deploy writes for the same commit.
3. **The e2e tests never touch AWS.** They use DynamoDB Local and the table `tdl-e2e-todos` (`e2e/playwright.config.ts`, ADR 0003).
4. **The Staging Password stays only in the CloudFront KeyValueStore** (ADR 0004). The password goes into no GitHub secret and no workflow file.
5. **Terraform keeps its state in the S3 bucket `to-do-list-tfstate-d9a7bc3a`, with the lock file** (`backend "s3"` in `infra/envs/staging/main.tf` and `infra/envs/prod/main.tf`).
6. **Local work doesn't change.** `pnpm dev`, `pnpm test:e2e`, `pnpm verify` and the root `.env` work as before (`docs/local-development.md`).
7. **The Production table keeps its deletion protection** (`infra/envs/prod/main.tf`, ADR 0007).
8. **The AWS bill stays under the $10 monthly budget** (`infra/account/main.tf`).

Other constraints:

- **No AWS key in GitHub.** The deploy jobs sign in through OIDC only (ADR 0011). The role ARNs live in the GitHub environment variable `AWS_ROLE_ARN`, not in the public workflow files.
- **No bypass on `master`.** The ruleset's bypass list stays empty (ADR 0012). Claude Code uses the developer's `gh` login, so a bypass would also let an agent merge a red PR.
- **A CI role never changes its own permissions.** The developer applies `infra/account/` from the laptop only (ADR 0011).
- **One commit has at most one Production Tag**, so `git describe` has one name for each commit (ADR 0010).

## Implementation Decisions

**The PR Checks**

- One workflow runs six jobs at the same time, each on its own machine. Each failure then shows on its own.
- The jobs and their commands: `lint` (`pnpm lint`), `typecheck` (`pnpm typecheck`), `build` (`pnpm build`), `unit-tests` (`pnpm test`, every package in one job), `terraform` (`node scripts/check-infra.js`) and `e2e` (`pnpm test:e2e`). The jobs run the same root scripts as `pnpm verify`.
- The `terraform` job runs on every PR, with no path filter. The job fetches the full history and creates a local `master` from `origin/master`, because `scripts/check-infra.js` needs both.
- The `unit-tests` job uses Vitest's `verbose` reporter, so the CI log names every test. Vitest adds its `github-actions` reporter by itself in GitHub Actions, but only to its default reporter list. A `--reporter` option on the command line replaces that list. So the CI command names both reporters, `verbose` and `github-actions`, and the annotations of rule 5 stay. Local runs keep their reporters (invariant 6).
- The e2e run adds Playwright's `github` reporter in CI only, and keeps `reporter: "list"` locally.
- The `e2e` job runs `bin/setup-local-deps.sh` to set up the machine, and copies `.env.example` to `.env` first.

**The merge block**

- A JSON file in the repo holds every rule of the ruleset on `master`, so a change to the rules goes through a reviewed PR.
- The ruleset requires a PR, the six checks, and an up-to-date branch. The ruleset blocks deleting `master`. The ruleset allows only merge commits, and has an empty bypass list. The CI/CD doc gives the `POST` command for the first setup and the `PUT` command for a later change.
- A doc gives the one `gh api` command that sends the file to GitHub. The developer runs the command.

**The Staging deploy**

- The workflow runs on each push to `master`. The workflow runs the unchanged `pnpm deploy:staging`, with no second run of the PR Checks. With the "up to date" rule, the code on `master` is the code that the PR Checks passed.
- The job sets `TF_CLI_ARGS_apply=-auto-approve` and `TF_INPUT=0`, so `terraform apply` doesn't ask for `yes`. The plan prints in the job's log.
- The job checks out the full history with the tags (`fetch-depth: 0`), so `git describe` gives the same value as on the laptop.
- A `concurrency` group lets one Staging deploy run at a time, with no cancel of the running deploy.

**The Production deploy ("Promote")**

- A separate workflow has a **Run workflow** button in the Actions tab. The form has the drop-down "What to deploy", with three fixed choices: "Staging's commit" (the default), "One release back" and "The tag below". A text field under the drop-down holds the tag for "The tag below".
- The workflow finds Staging's commit through the GitHub API, from the last successful Staging deploy.
- "One release back" learns what Production runs from `https://todos.msemko.com/version.json` (ADR 0009), because that file also sees a laptop deploy.
- Every Promote and every Rollback checks out the commit, runs `pnpm install --frozen-lockfile` and `pnpm build`, and deploys the result. One path then works for every tag of any age. The lockfile pins every package, and the build has no Environment-specific settings (ADR 0005).
- The job runs `pnpm deploy:prod`, with the same two Terraform variables as the Staging job. The guard runs inside the script, so the workflow has no second guard.
- The Production Tag's name is `prod-<date>-<number>`, such as `prod-2026-12-01-1`. The number counts the Promotes of that day, and the date is the UTC date. Promote ignores a `prod-*` tag that doesn't match `prod-YYYY-MM-DD-N`: the tag counts in no sort, no numbering and no lookup.
- The GitHub environment `production` has no required reviewer. The Promote button is the deliberate act.
- A `concurrency` group lets one Production deploy run at a time, with no cancel of the running deploy.

**The guard on `pnpm deploy:prod`**

- The guard runs `git fetch origin master` first. Then the guard checks that the working folder is clean and that the commit is part of `origin/master`.
- `pnpm deploy:staging` gets no guard.
- ADR 0007's note already records the guard.

**The AWS login**

- `infra/account/` holds the OIDC identity provider and two IAM roles: one for the Staging deploy and one for the Production deploy. The provider is one per account, like the budget.
- Each role's trust policy accepts only jobs from `MadOgre/to-do-list` in the matching GitHub environment, `staging` or `production`.
- Each role's policy allows Lambda, API Gateway, DynamoDB, S3, CloudFront, ACM, Route 53 and CloudWatch Logs, and IAM actions on roles named `tdl-*` only. The policy stops mistakes. The trust policy is the main protection.
- A new kind of AWS resource needs a policy change first, applied from the laptop.

**The first-time setup**

- A doc lists the commands and the order of the whole first-time setup:
  1. `terraform apply` in `infra/account/`.
  2. The two GitHub environments, `staging` and `production`. Each one has "deployment branches: `master` only" and one variable `AWS_ROLE_ARN`.
  3. The ruleset.
- The deploy workflows read `${{ vars.AWS_ROLE_ARN }}`.
- The developer runs the commands. Claude runs none of the commands without the developer's yes.

**Agents**

- The "AWS and Terraform" section of the project `CLAUDE.md` adds four commands to the list that waits for the developer's yes. The commands are `gh workflow run` of a deploy workflow, `gh run rerun` of a deploy run, a push of a Production Tag, and `gh pr merge`. A merge deploys Staging, so `gh pr merge` changes AWS.

**ADRs**

- ADR 0010, ADR 0011 and ADR 0012 already exist for this feature, and ADR 0007 already has its note. The design contradicts no ADR.

Starting points: verify before trusting.

- `package.json` (root): the `deploy:prod` script, and the existing `test:verbose` script
- `scripts/check-infra.js`
- `bin/upload-frontend.sh` (no change expected)
- `bin/setup-local-deps.sh`
- `.env.example`
- `e2e/playwright.config.ts`
- `infra/account/main.tf`
- `.github/` (new)
- `docs/ci-cd.md` (new)
- `docs/agents/verification.md`
- `docs/local-development.md`
- `docs/structure.md`
- `CLAUDE.md` (project)
- `infra/CLAUDE.md`

## Prior Art

The workflows are the first of their kind in the repo.

- **Staging deploy job**: `pnpm deploy:staging` (root `package.json`). Copy: run the same script. The job sets `TF_CLI_ARGS_apply=-auto-approve` and `TF_INPUT=0`, so `terraform apply` doesn't ask for `yes`. Don't copy: the three steps into the workflow file.
- **Promote job**: `pnpm deploy:prod` (root `package.json`), with the new guard. Copy: the same script, with the same two variables. The guard runs inside the script. Don't copy: a second guard in the workflow file.
- **Machine setup for the `e2e` job**: `bin/setup-local-deps.sh`. Copy: run the script. It installs only what is missing. Don't copy: nothing to leave out.
- **`.env` in CI**: `.env.example`. Copy: copy the file to `.env` before the jobs that read it. Don't copy: any change to how the local scripts read `.env` (invariant 6).
- **The `terraform` check**: `scripts/check-infra.js`. Copy: run the script. The job fetches the full history and creates a local `master` from `origin/master`. Don't copy: a path filter on the job.
- **`git describe` in a deploy**: `bin/upload-frontend.sh`. Copy: nothing changes in the script. The deploy jobs check out the full history with the tags (`fetch-depth: 0`). Don't copy: a `version.json` written by the workflow itself.
- **OIDC provider and roles**: `infra/account/main.tf` (the budget). Copy: its layout: the provider block, the S3 backend, plain resources, a short comment on each. Don't copy: the `alert_email` variable and the `terraform.tfvars` file.
- **First-time setup doc**: the Staging Password commands in `docs/local-development.md`. Copy: one numbered step per command, with what the command does and how to check the result. Don't copy: nothing to leave out.
- **The deploy decision module (seam 1)**: the first of its kind.
- **The guard on `pnpm deploy:prod` (seam 2)**: the first of its kind.

## Testing Decisions

- **Seam 1: the deploy decision module, driven through its exported functions.** The module decides, before AWS, what a deploy run deploys. A test gives the module fake facts. The facts are the choice, the text field, the Staging deploy runs and the Production Tags. They also include the `/version.json` value, the newest `master` commit and the UTC date. The test checks the result as literal values: a commit and a tag, a skip, or a refusal message. Seam 1 covers rules 11, 12, 15 (the tag's name), 16, 20 and 21.
  - Why this seam: no test can run a GitHub workflow locally. The module is the highest seam that a test can drive, and the module still shows every refusal message and every result.
- **Seam 2: the `deploy:prod` guard, run as a command against a temporary git repo with a local "origin".** The test checks the exit code and the message. Seam 2 covers rule 18. Rules 13 and 19 come from the `package.json` script lines.
  - Why this seam: `pnpm deploy:prod` is higher, but a run that passes the guard goes on to AWS. The guard command is the highest seam that stops before AWS. A real git repo tests the real git checks, with no fakes.
- **Where the tests run:** the code of both seams and their tests go in a workspace package that has a `test` script, so the `unit-tests` check runs them. The builder picks the package.
- **Two seams, not one:** the guard must read real git state, and the Promote logic must take fake GitHub and `/version.json` answers.
- **Rules with no automated test:** rules 1 to 3, 5 to 10, 14 and 17 live in GitHub's settings, runners and reporters. The manual checks in "Verified another way" cover rules 2, 3, 8, 9, 10, 14 and 17. Rules 1 and 5 to 7 have no stated check, so the builder decides how to check them. Rule 4 comes from the existing `scripts/check-infra.js`.
- **How much testing:** unit tests at the two seams, and the manual checks after the first-time setup. No browser test is new.
- A good test checks external behavior only. It drives a scenario's Given through the seam, and checks its Then as literal values.
- Similar existing tests: the Vitest tests in `api/tests/` and the CloudFront Function's test in `infra/tests/`.

## Builder's Discretion

- **Workflow file names:** `.github/workflows/pr-checks.yml`, `.github/workflows/deploy-staging.yml` and `.github/workflows/promote.yml`.
- **Run titles in the Actions tab (`run-name:`):** "Deploy Staging: `<full commit>`" (a `run-name` expression can't shorten the hash), and "Promote: `<choice>`", such as "Promote: One release back".
- **Action versions:** each action by its major version tag, such as `actions/checkout@v5`. Only actions from GitHub, AWS, HashiCorp and pnpm. No other third-party action.
- **Node, pnpm and Terraform versions:** Node from `engines` in the root `package.json`, pnpm from `packageManager`, and the same Terraform version that `terraform version` shows on the developer's laptop.
- **Token permissions:** `contents: read` for every job. `id-token: write` only in the two deploy jobs. `contents: write` only in the Promote job, for the tag push. `actions: read` only in the Promote job, to read the Staging deploy runs.
- **Timeouts:** 15 minutes for each PR check, and 30 minutes for each deploy.
- **The Production Tag:** an annotated tag, with the message "Promoted by run `<run number>`: `<run URL>`", made as `github-actions[bot]`.
- **The Promote run's summary:** the choice, the commit, the tag, and the link `https://todos.msemko.com`.
- **The docs:** a new `docs/ci-cd.md` holds the first-time setup, the commands and how the three workflows work. `docs/agents/verification.md`, `docs/local-development.md`, `docs/structure.md`, the project `CLAUDE.md` and `infra/CLAUDE.md` get the lines that the change touches.
- **No linter for the workflow files.** `actionlint` is deferred to a later feature.

Everything else, the builder decides alone.

## Deferred

- **A check that lists every test**: deferred because it needs a third-party action, such as `dorny/test-reporter`. The action reads a JUnit XML report and adds a check with every test. Adding it later costs one step in each test job, and a JUnit reporter in each tool's config.
- **The ruleset in Terraform, with the GitHub provider**: deferred because it needs a new provider and a GitHub token with admin rights. Adding it later costs a new configuration, a provider and a GitHub token, and an import of the existing ruleset.
- **`actionlint` in the `lint` check**: deferred by the developer to a later feature. Adding it later costs one new tool and one step.
- **A fully automatic rollback**: deferred because the developer chose a manual Rollback. GitHub would see a failed deploy or a broken site, and go back by itself. Adding it later costs a health check after each deploy and a definition of "broken". It also costs a decision on what going back means for the AWS resources.

## Rejected Alternatives

- **An approval gate in the Staging run for Production**: rejected because each merge leaves one waiting run. An approval of an older run deploys older code than Staging.
- **A pushed tag or a GitHub release that starts the Production deploy**: rejected because the developer must find Staging's commit by hand. A tag can name a commit that never went to Staging.
- **Reuse of the files that the Staging deploy built**: rejected because GitHub deletes artifacts after 90 days. A Rollback to an older tag then needs a second path.
- **A drop-down that lists every Production Tag**: rejected because the workflow would push to `master`, and the ruleset blocks that with no bypass.
- **A second run of the PR Checks after each merge**: rejected because of the "up to date" rule. With that rule, the code on `master` is the code that the PR Checks passed.
- **`unit-tests` split by package with a matrix**: rejected because each new package with tests needs a new matrix entry and a new required check.
- **One `pnpm verify` job and one e2e job**: rejected because the first failure hides the later results.
- **`AdministratorAccess` on the CI roles**: rejected because it sets no limit on mistakes.
- **Each CI role in its own Environment's folder**: rejected because a bad change can lock the CI out.
- **An admin bypass on the ruleset**: rejected because it opens the bypass to every agent with the developer's login.
- **A pause before `terraform apply` for Production**: rejected because each infra change gets its review in its PR, and runs on Staging before any Promote.
- **A required reviewer on the `production` environment**: rejected because a second click doesn't stop an agent with the developer's `gh` login.

## Open Questions

None.
