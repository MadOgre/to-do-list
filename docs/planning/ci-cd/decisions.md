# Decisions: ci-cd

## Scope

### Outcome

- **Question:** Is this the one sentence that is true for you when this feature ships?
- **Decision:** Every PR into `master` shows a green or red check for each test suite, and GitHub refuses the merge until all of them pass. Each merge then deploys `master` to Staging with no action from the developer. A button or a tag on the GitHub website then deploys the code that Staging runs to Production.
- **Why:** The developer accepted the recommendation. The developer also hopes to see exactly which tests passed and failed in a suite. See "Test detail on the PR".
- **Rejected:** None offered.
- **Source:** questions-round-01.md, Q1

### Smallest useful version

- **Question:** Is the list below the least that delivers the outcome?
- **Decision:** Five parts:
  1. **PR checks:** a workflow runs on each PR into `master`. The workflow runs lint, the type checks, the build and the end-to-end tests. It also runs the unit tests of every package with a `test` script, and the Terraform checks of `scripts/check-infra.js`. Each part shows up on the PR as its own check.
  2. **The merge block:** a ruleset on `master` makes each check required, and requires a PR for every change to `master`.
  3. **The Staging deploy:** a workflow on each push to `master` builds the code, runs `terraform apply` in `infra/envs/staging/` with no prompt, and runs `bin/upload-frontend.sh staging`.
  4. **The Production deploy:** a workflow, started from the GitHub website, deploys the commit that Staging runs to Production, in the same three steps.
  5. **The AWS login:** an OIDC identity provider and IAM roles in AWS let the two deploy workflows sign in. GitHub stores no AWS keys.
- **Why:** The developer accepted the recommendation.
- **Rejected:** None offered.
- **Source:** questions-round-01.md, Q2

### Out of scope

- **Question:** Should this feature leave out every item below, each for a later feature or for never?
- **Decision:** Leave out items 2 to 10:
  - a preview Environment for each PR
  - a Terraform plan as a PR comment
  - end-to-end tests against Staging or Production
  - more browsers in the e2e run
  - dependency-update bots
  - notifications outside GitHub
  - release notes and a changelog
  - `pnpm check:dev-start` in CI
  - separate AWS accounts

  Item 1, a way to go back to an earlier deploy, stays open: see "What going back means" under Production deploy.
- **Why:** The developer accepted items 2 to 10. For item 1, the developer said: "I thought that there would be an automatic way to go back to an earlier deploy if we're using tags to do it."
- **Rejected:** None offered.
- **Source:** questions-round-01.md, Q3

### Extra rounds

- **Question:** Should the session run both extra rounds below?
- **Decision:** Yes. The session runs the scenarios round and a short prior art question.
- **Why:** The developer accepted the recommendation. Deploy failures leave AWS in some state, and the workflows call existing scripts.
- **Rejected:** None offered.
- **Source:** questions-round-01.md, Q5

## Invariants

- **Source:** questions-round-01.md, Q4. The developer accepted all eight.

1. **The deploys from the laptop still work.** `pnpm deploy:staging` and `pnpm deploy:prod` (root `package.json`) keep working, as an emergency path when GitHub is down.
2. **`/version.json` still holds the `git describe` value** of the deployed code (`bin/upload-frontend.sh`, ADR 0009). A CI deploy writes the same value that a laptop deploy writes for the same commit.
3. **The e2e tests never touch AWS.** They use DynamoDB Local and the table `tdl-e2e-todos` (`e2e/playwright.config.ts`, ADR 0003).
4. **The Staging Password stays only in the CloudFront KeyValueStore** (ADR 0004). The password goes into no GitHub secret and no workflow file.
5. **Terraform keeps its state in the S3 bucket `to-do-list-tfstate-d9a7bc3a`, with the lock file** (`backend "s3"` in `infra/envs/staging/main.tf` and `infra/envs/prod/main.tf`).
6. **Local work doesn't change.** `pnpm dev`, `pnpm test:e2e`, `pnpm verify` and the root `.env` work as before (`docs/local-development.md`).
7. **The Production table keeps its deletion protection** (`infra/envs/prod/main.tf`, ADR 0007).
8. **The AWS bill stays under the $10 monthly budget** (`infra/account/main.tf`).

## PR checks

### Test detail on the PR

- **Question:** Should the PR show test detail as option B?
- **Decision:** Option B. Each failing unit test and each failing e2e test becomes an annotation. Vitest adds its `github-actions` reporter by itself in GitHub Actions. The e2e run adds Playwright's `github` reporter in CI only, and keeps `reporter: "list"` locally. The CI log names every test: the CI unit-test run uses Vitest's `verbose` reporter. When the e2e job fails, the job uploads Playwright's HTML report, the traces and the screenshots as an artifact.
- **Why:** The developer accepted the recommendation.
- **Rejected:** A, the log only: the developer wants to see which tests failed. C, a third-party check that lists every test: deferred (see Deferred).
- **Source:** questions-round-02.md, Q1

### The six checks

- **Question:** Should the PR checks run as six jobs, so that the PR shows six checks?
- **Decision:** Option A. Six jobs run at the same time, each on its own machine: `lint` (`pnpm lint`), `typecheck` (`pnpm typecheck`), `build` (`pnpm build`), `unit-tests` (`pnpm test`, every package in one job), `terraform` (`node scripts/check-infra.js`) and `e2e` (`pnpm test:e2e`). The `terraform` job runs on every PR, and passes when the PR doesn't change `infra/`.
- **Why:** The developer accepted the recommendation. Each failure shows on its own, and the jobs run the same root scripts as `pnpm verify`.
- **Rejected:** B, `unit-tests` split by package with a matrix: each new package with tests needs a new matrix entry and a new required check. C, one `pnpm verify` job and one e2e job: the first failure hides the later results.
- **Source:** questions-round-02.md, Q2

## The merge block

### No bypass

- **Question:** Should the ruleset on `master` have an empty bypass list?
- **Decision:** Yes. Nobody can merge a PR with a red or missing check. In an emergency, the developer turns the ruleset off in **Settings → Rules → Rulesets**, merges, and turns the ruleset on again.
- **Why:** The developer accepted the recommendation. Claude Code uses the developer's `gh` login, so an admin bypass also lets an agent merge a red PR with `gh pr merge --admin`.
- **Rejected:** B, the admin can bypass.
- **Source:** questions-round-02.md, Q3

### PRs must be up to date with `master`

- **Question:** Should the ruleset turn on "Require branches to be up to date before merging"?
- **Decision:** Yes.
- **Why:** The developer accepted the recommendation. The checks then always ran on exactly the code that lands on `master`.
- **Rejected:** The rule off: two PRs can combine into code that no check saw.
- **Source:** questions-round-02.md, Q4

### The ruleset as a JSON file

- **Question:** Should the ruleset live in the repo as a JSON file, which the developer applies with one `gh api` command from `docs/`?
- **Decision:** Option A. A JSON file, for example `.github/rulesets/master.json`, holds every rule. A doc gives the one `gh api` command that sends the file to GitHub. The developer runs the command. Claude never runs the command without the developer's yes.
- **Why:** The developer accepted the recommendation. The file records the settings, and a change to the rules goes through a reviewed PR.
- **Rejected:** B, by hand on the website: nothing in the repo records the result. C, Terraform with the GitHub provider: deferred (see Deferred).
- **Source:** questions-round-02.md, Q5

### Merge commits only

- **Question:** Should the ruleset allow only merge commits, as the repo uses today?
- **Decision:** Option A. The ruleset allows only merge commits.
- **Why:** The developer accepted the recommendation. The history stays as it is today.
- **Rejected:** B, squash only. C, any method.
- **Source:** questions-round-03.md, Q8

## Staging deploy

### No second test run before the Staging deploy

- **Question:** Should the Staging deploy skip the PR Checks, and only build and deploy?
- **Decision:** Yes. The Staging deploy builds and deploys only.
- **Why:** The developer accepted the recommendation. With the "up to date" rule, the code that lands on `master` is the code that the PR Checks passed.
- **Rejected:** A second run of the PR Checks after each merge, through a reusable workflow.
- **Source:** questions-round-03.md, Q7

## Production deploy

### A "Promote Staging" button

- **Question:** Should the Production deploy be an approval gate in the Staging run?
- **Decision:** No. Option C: a separate workflow with a **Run workflow** button in the Actions tab. The workflow looks up the commit of the last successful Staging deploy through the GitHub API, deploys that commit to Production, and creates a tag. Round 3 settled the build, the tag format and the rollback (see the entries below).
- **Why:** "After chatting about it, I like C." In the chat, C always promotes what Staging runs now, and leaves no pile of waiting runs. C also can't deploy an older or untested commit by mistake. The same button can take an earlier tag for a rollback.
- **Rejected:** A, an approval gate in the Staging run: each merge leaves one waiting run. An approval of an older run deploys older code than Staging. B, a tag or a release: the developer must find Staging's commit by hand. A tag can name a commit that never went to Staging. A pushed tag can't be pushed again for a rollback.
- **Source:** questions-round-02.md, Q6, and the chat before the answer

### What going back means

- **Question:** Which kind of going back do you mean?
- **Decision:** A: a manual rollback with an automatic deploy. The developer chooses an earlier Production release in GitHub, and a workflow deploys that release's commit again, with no laptop step. The rollback is in scope (see "Rollback through the Promote button").
- **Why:** The developer accepted the recommendation.
- **Rejected:** B, a fully automatic rollback: deferred (see Deferred). C, both.
- **Source:** questions-round-02.md, Q7

### Rollback through the Promote button

- **Question:** Should this feature include a manual rollback, as an optional "tag" field on the Promote button's form?
- **Decision:** Yes, the rollback is in scope, through the Promote button's form. A rollback deploys a Production Tag's commit again. A rollback creates no new tag. Staging doesn't change. The button refuses any value that isn't an existing Production Tag. The form has a drop-down and a text field (see "The Promote form").
- **Why:** "It's unclear from the question whether this field is a dropdown or a text field. I would probably prefer a dropdown."
- **Rejected:** A rollback only from the laptop, with `git checkout <tag>` and `pnpm deploy:prod`.
- **Source:** questions-round-03.md, Q1

### The Promote form

- **Question:** Should the Promote form have one drop-down, "What to deploy", with two fixed choices?
- **Decision:** Option B. The drop-down "What to deploy" has three fixed choices: "Staging's commit" (the default), "One release back" and "The tag below". A text field under the drop-down holds the tag for "The tag below".
- **Why:** "I like option B". A GitHub drop-down takes a fixed list from the workflow file, so it can't list the Production Tags. A text field covers any older tag in one click.
- **Rejected:** A, two fixed choices only: an older tag needs several clicks. C, a text field only: the developer prefers a drop-down. D, a drop-down that lists every Production Tag: the workflow would push to `master`, and the ruleset blocks that with no bypass.
- **Source:** questions-round-04.md, Q1

### Every Promote builds again

- **Question:** Should every Promote build the commit again from the source, rather than reuse the files that the Staging deploy built?
- **Decision:** Option B. Every Promote and every rollback checks out the commit, runs `pnpm install --frozen-lockfile` and `pnpm build`, and deploys the result.
- **Why:** The developer accepted the recommendation. One path works for every tag of any age. The lockfile pins every package, and the build has no Environment-specific settings (ADR 0005).
- **Rejected:** A, reuse Staging's artifact when it exists: two paths to test. C, always reuse: a rollback to a tag older than 90 days fails, because GitHub deletes artifacts after 90 days.
- **Source:** questions-round-03.md, Q2

### The Production Tag's format

- **Question:** Should each Promote tag its commit `prod-<date>-<number>`, such as `prod-2026-12-01-1`?
- **Decision:** Option A. The workflow names the tag `prod-<date>-<number>`, such as `prod-2026-12-01-1`, where the number counts the Promotes of that day.
- **Why:** The developer accepted the recommendation. The name says when the release happened, and nobody outside uses version numbers.
- **Rejected:** B, a version that the developer types, such as `v1.4.0`. C, a counter, such as `prod-17`.
- **Source:** questions-round-03.md, Q3

### One click for Production

- **Question:** Should the GitHub environment `production` have no required reviewer, so that one click on **Run workflow** is enough?
- **Decision:** Option A. No required reviewer. Both GitHub environments, `staging` and `production`, allow deploys from `master` only.
- **Why:** The developer accepted the recommendation. The Promote button is the deliberate act. Only the developer has write access, and a second click doesn't stop an agent with the developer's `gh` login.
- **Rejected:** B, the developer as a required reviewer.
- **Source:** questions-round-03.md, Q4

### Terraform applies with no pause

- **Question:** Should both deploy workflows run `terraform apply -auto-approve`, with no pause to read the plan?
- **Decision:** Option A, for both Environments. The plan prints in the job's log.
- **Why:** The developer accepted the recommendation. Each infra change gets its review in its PR, and runs on Staging before any Promote.
- **Rejected:** B, a pause for Production only. C, a pause for both.
- **Source:** questions-round-03.md, Q6

### The guard on `pnpm deploy:prod`

- **Question:** Should `pnpm deploy:prod` refuse to start when the working folder has uncommitted changes, or when the commit isn't on `origin/master`?
- **Decision:** Option A, both checks. The guard runs `git fetch origin master` first, then checks that the working folder is clean and that the commit is part of `origin/master`. The Production workflow runs the same guard.
- **Why:** The developer accepted the recommendation. The laptop and CI follow one rule, and a CI job with no branch name passes the check.
- **Rejected:** B, uncommitted changes only: a laptop deploy of an unmerged branch stays possible. C, no guard.
- **Source:** questions-round-02.md, Q10

### "Staging's commit" with an unreadable `/version.json`

- **Question:** What should "Staging's commit" do when `https://todos.msemko.com/version.json` can't be read?
- **Decision:** Option A. "Staging's commit" skips the "Production already runs that commit" check, deploys, and says in the run's summary that the check was skipped.
- **Why:** The developer accepted the recommendation. The scenario "`/version.json` can't be read" (rules 12 and 20) already says that "Staging's commit" still works.
- **Rejected:** B, refuse before AWS: it contradicts that scenario.
- **Source:** spec-review round-01, Q2

### A cancelled Staging deploy

- **Question:** Does a cancelled Staging deploy count when Promote checks "Staging's commit"?
- **Decision:** Option A. Promote ignores a cancelled Staging deploy, the same as a skipped one, and looks at the deploys before it.
- **Why:** The developer accepted the recommendation. A cancelled Staging deploy never ran. Its commit is part of the newer deploy that replaced it (rule 9, "Three merges close together").
- **Rejected:** B, a cancelled Staging deploy counts as a failed one.
- **Source:** spec-review round-01, Q3

### The order of the Production Tags

- **Question:** In which order should "One release back" sort the Production Tags?
- **Decision:** Option A. By the date, then by the number as a number. `prod-2026-12-03-10` comes after `prod-2026-12-03-9`.
- **Why:** The developer accepted the recommendation. The order comes from the tag's name alone, so a tag made by hand after a failed push still sorts in its right place.
- **Rejected:** B, by the date and time that git records on each tag.
- **Source:** spec-review round-01, Q5

### Two refusals of rule 11 at once

- **Question:** When two of rule 11's refusals are true at the same time, which message should Promote show?
- **Decision:** Option A. Promote checks in the order that rule 11 lists, and shows only the first refusal that is true.
- **Why:** The developer accepted the recommendation. The first refusal tells the developer to fix Staging first, and that fix also changes the second refusal.
- **Rejected:** B, every refusal that is true, one per line.
- **Source:** spec-review round-01, Q7

## AWS login

### The OIDC provider and the roles live in `infra/account/`

- **Question:** Should the OIDC identity provider and the two CI roles live in `infra/account/`?
- **Decision:** Option A. `infra/account/` holds the identity provider and two roles: one for the Staging deploy and one for the Production deploy. Each role's trust policy accepts only jobs from `MadOgre/to-do-list` in the matching GitHub environment, `staging` or `production`. The developer applies `infra/account/` from the laptop.
- **Why:** The developer accepted the recommendation. The provider is one per account, like the budget, and a CI role never changes its own permissions.
- **Rejected:** B, a new `infra/ci/` configuration: one more folder to apply. C, each role in its own Environment's folder: a bad change can lock the CI out.
- **Source:** questions-round-02.md, Q8

### The roles' policy lists Terraform's services

- **Question:** Should each CI role get a policy that lists the services Terraform uses?
- **Decision:** Option B. The policy allows Lambda, API Gateway, DynamoDB, S3, CloudFront, ACM, Route 53 and CloudWatch Logs, and IAM actions on roles named `tdl-*` only. A new kind of AWS resource needs a policy change first, applied from the laptop.
- **Why:** The developer accepted the recommendation. The policy stops mistakes. The trust policy is the main protection.
- **Rejected:** A, `AdministratorAccess`: no limit on mistakes. C, least privilege by resource name: the most work, and it breaks on resources with generated IDs.
- **Source:** questions-round-02.md, Q9

## First-time setup

### Commands in a doc, which the developer runs

- **Question:** Should the GitHub environments `staging` and `production` be set up the same way as the ruleset: by commands in a doc, which you run?
- **Decision:** Yes. A doc lists the `gh api` commands and the order of the whole first-time setup. First `terraform apply` in `infra/account/`. Then the two GitHub environments, each with "deployment branches: `master` only" and one variable `AWS_ROLE_ARN`. Then the ruleset. The deploy workflows read `${{ vars.AWS_ROLE_ARN }}`. The developer runs the commands. Claude runs none of them without the developer's yes.
- **Why:** The developer accepted the recommendation. The role ARNs stay out of the public workflow files.
- **Rejected:** None offered.
- **Source:** questions-round-04.md, Q2

## Agents

### Claude Code waits for a yes before a deploy through GitHub

- **Question:** Should the project's `CLAUDE.md` add the deploy workflows to the commands that wait for the developer's yes?
- **Decision:** Yes. The "AWS and Terraform" section of `CLAUDE.md` adds four commands: `gh workflow run` of a deploy workflow, `gh run rerun` of a deploy run, and a push of a Production Tag. The fourth is `gh pr merge`, because a merge deploys Staging.
- **Why:** The developer accepted the recommendation. The line names the GitHub commands that change AWS.
- **Rejected:** None offered.
- **Source:** questions-round-03.md, Q5

## ADRs

### Three ADRs, and a note in ADR 0007

- **Question:** Which of these decisions should get an ADR?
- **Decision:** Three ADRs. ADR 0010 records the Promote button, with the use of `/version.json` as a consequence. ADR 0011 records the OIDC roles in `infra/account/`. ADR 0012 records the ruleset with no bypass. ADR 0007 gets a note that this feature adds the guard on `pnpm deploy:prod`.
- **Why:** The developer accepted the recommendation, and confirmed the shared understanding.
- **Rejected:** A separate ADR for `/version.json` in "One release back": the decision serves the Promote button.
- **Source:** questions-round-07.md, Q2 and Q3

## Testing

### Two seams

- **Question:** Do you accept these two seams?
- **Decision:** Two seams. Seam 1 is a "deploy decision" module, driven through its exported functions with fake facts. The module decides, before AWS, what a deploy run deploys: rules 11, 12, 15, 16, 20 and 21. Seam 2 is the `deploy:prod` guard, run as a command against a temporary git repo with a local "origin": rule 18, and rules 13 and 19 through the `package.json` script lines.
- **Why:** The developer accepted the proposal. No test can run a GitHub workflow locally, so the module is the highest seam that a test can drive. A run that passes the guard goes on to AWS, so the guard command is the highest seam that stops before AWS.
- **Rejected:** One seam for both: the guard must read real git state, and the Promote logic must take fake GitHub and `/version.json` answers.
- **Source:** the /forge:to-spec seams check, 2026-11-30

### Where the seam tests run

- **Question:** Should the tests of both seams run in the `unit-tests` check?
- **Decision:** Option A. The code of both seams and their tests go in a workspace package that has a `test` script. The builder picks the package.
- **Why:** The developer accepted the recommendation. The root `test` script is `pnpm -r test`, which doesn't run the root package. The `unit-tests` check then runs the seam tests with no change to the root scripts.
- **Rejected:** B, the code at the root, with a root `test` script that also runs the root's tests. C, the seam tests only on the laptop.
- **Source:** spec-review round-01, Q6

## Deferred

- **A check that lists every test.** A third-party action, such as `dorny/test-reporter`, reads a JUnit XML report and adds a check with every test. Cost later: one step in each test job, and a JUnit reporter in each tool's config. Source: questions-round-02.md, Q1.
- **The ruleset in Terraform, with the GitHub provider.** Cost later: a new configuration, a provider and a GitHub token, and an import of the existing ruleset. Source: questions-round-02.md, Q5.
- **`actionlint` in the `lint` check.** A linter for the workflow files. Cost later: one new tool and one step. Source: questions-round-06.md, Q3.
- **A fully automatic rollback.** GitHub sees a failed deploy or a broken site, and goes back by itself. Cost later: a health check after each deploy, a definition of "broken", and a decision on what going back means for the AWS resources. Source: questions-round-02.md, Q7.

## Prior Art

- **Source:** questions-round-04.md, Q3. The developer accepted the table. The workflows are the first of their kind in the repo.

| New part | Closest existing code | What to copy | What not to copy |
| --- | --- | --- | --- |
| Staging deploy job | `pnpm deploy:staging` (root `package.json`) | Run the same script. The job sets `TF_CLI_ARGS_apply=-auto-approve` and `TF_INPUT=0`, so `terraform apply` doesn't ask for `yes`. | No copy of the three steps into the workflow file. |
| Promote job | `pnpm deploy:prod` (root `package.json`), with the new guard | The same script, with the same two variables. The guard runs inside the script. | No second guard in the workflow file. |
| Machine setup for the `e2e` job | `bin/setup-local-deps.sh` | Run the script. It installs only what is missing. | Nothing to leave out. |
| `.env` in CI | `.env.example` | Copy the file to `.env` before the jobs that read it. | No change to how the local scripts read `.env` (invariant 6). |
| The `terraform` check | `scripts/check-infra.js` | Run the script. The job fetches the full history and creates a local `master` from `origin/master`. | No path filter on the job. |
| `git describe` in a deploy | `bin/upload-frontend.sh` | Nothing changes in the script. The deploy jobs check out the full history with the tags (`fetch-depth: 0`). | No `version.json` written by the workflow itself. |
| OIDC provider and roles | `infra/account/main.tf` (the budget) | Its layout: the provider block, the S3 backend, plain resources, a short comment on each. | The `alert_email` variable and the `terraform.tfvars` file. |
| First-time setup doc | The Staging Password commands in `docs/local-development.md` | One numbered step per command, with what the command does and how to check the result. | Nothing to leave out. |

## Rules and Scenarios

- **Source:** questions-round-04.md, Q4 (the rules), and questions-round-05.md, Q1 to Q7 (the scenarios). The developer accepted rules 1 to 19, and rule 20 comes from round 4, Q1. The developer accepted every scenario as recommended.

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



### Rule 21: a re-run of an old Staging deploy

Why: a **Re-run jobs** click uses the run's old commit, and must never put Staging behind `master`. Source: questions-round-06.md, Q2.

21. A Staging deploy whose commit isn't the newest `origin/master` when the job starts deploys nothing, and passes. Its summary names the newer `master` commit.

| Case | Given | Then |
| --- | --- | --- |
| Re-run of an old run | `master` is `d4d4d4d`. You re-run the failed Staging deploy for `c3c3c3c` | The run passes with nothing deployed. Its summary says: "Skipped: master is now d4d4d4d, and its own deploy covers c3c3c3c." |
| Re-run of the newest run | `master` is `c3c3c3c`. You re-run its failed Staging deploy | The run deploys `c3c3c3c`. |

## Verified Another Way

- **The ruleset, the environments and the concurrency groups (rules 2, 3, 9, 14 and 17):** these behaviors live in GitHub's settings and GitHub's runner, not in the repo's code. A manual check after the first-time setup verifies them. The check tries a PR with a red check, a direct push to `master` and two merges close together. It also tries two Promote clicks, and a run of Promote from a branch.
- **The real deploys (rules 8, 10, 11 and 15):** a manual check of the first Staging deploy and the first Promote verifies them, with `/version.json` on both sites.

## Builder's Discretion

- **Source:** questions-round-06.md, Q3. The developer accepted all ten values.
- **Workflow file names:** `.github/workflows/pr-checks.yml`, `.github/workflows/deploy-staging.yml` and `.github/workflows/promote.yml`.
- **Run titles in the Actions tab (`run-name:`):** "Deploy Staging: `<full commit>`" (a `run-name` expression can't shorten the hash), and "Promote: `<choice>`", such as "Promote: One release back".
- **Action versions:** each action by its major version tag, such as `actions/checkout@v5`. Only actions from GitHub, AWS, HashiCorp and pnpm. No other third-party action.
- **Node, pnpm and Terraform versions:** Node from `engines` in the root `package.json`, pnpm from `packageManager`, and the same Terraform version that `terraform version` shows on the developer's laptop.
- **Token permissions:** `contents: read` for every job. `id-token: write` only in the two deploy jobs. `contents: write` only in the Promote job, for the tag push. `actions: read` only in the Promote job, to read the Staging deploy runs (spec-review round-01, Q4: the developer accepted the recommendation).
- **Timeouts:** 15 minutes for each PR check, and 30 minutes for each deploy.
- **The Production Tag:** an annotated tag, with the message "Promoted by run `<run number>`: `<run URL>`", made as `github-actions[bot]`.
- **The Promote run's summary:** the choice, the commit, the tag, and the link `https://todos.msemko.com`.
- **The docs:** a new `docs/ci-cd.md` holds the first-time setup, the commands and how the three workflows work. `docs/agents/verification.md`, `docs/local-development.md`, `docs/structure.md`, the project `CLAUDE.md` and `infra/CLAUDE.md` get the lines that the change touches.
- **No linter for the workflow files.** `actionlint` is deferred to a later feature.

Everything else, the builder decides alone.

## Rulings during implementation

- **Source:** `/forge:implement`, ticket 03, 2026-11-30. See `rulings.md`.
- **The ruleset blocks deleting `master`.** `.github/rulesets/master.json` has a `deletion` rule.
- **The CI/CD doc gives the update command.** A changed `master.json` goes to GitHub with `gh api --method PUT repos/MadOgre/to-do-list/rulesets/<id>`. The doc says how to find the id.
- **The Staging run title shows the full commit.** Source: ticket 04, 2026-11-30. A `run-name` expression can't shorten the hash, and GitHub shows the short commit in the run list.
- **No refusal for an unpushed Production Tag.** Source: ticket 07, 2026-11-30. After a failed tag push, the developer pushes the tag by hand, as `docs/ci-cd.md` says. Promote doesn't detect a `/version.json` tag that GitHub doesn't have.
- **Promote ignores a malformed `prod-*` tag.** Source: ticket 09, 2026-11-30. A tag that doesn't match `prod-YYYY-MM-DD-N` counts in no sort, no numbering and no lookup, so a stray tag can't block or misdirect a deploy.
