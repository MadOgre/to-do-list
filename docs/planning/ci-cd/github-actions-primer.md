# GitHub Actions primer

This file teaches the parts of GitHub Actions that the ci-cd grilling session uses. Read it before round 1. Each later round adds a section when a question needs a new idea. The questions files point back to the sections here.

## 1. The big picture

GitHub Actions runs your commands on a computer that GitHub rents to you, when something happens in your repo. "Something happens" is an **event**: a push, a new PR, a new tag, or a click on a button. The commands are the same commands that you type in a terminal today, such as `pnpm install` and `pnpm test`.

CI and CD are two uses of the same tool:

- **CI (continuous integration):** GitHub runs the checks on each PR, and shows the result on the PR page.
- **CD (continuous deployment):** GitHub runs the deploy after a merge, or when you ask for one.

## 2. Workflows, jobs and steps

GitHub Actions has three levels. Each level holds the next one.

1. **Workflow.** A workflow is one YAML file in `.github/workflows/`, such as `.github/workflows/pr-checks.yml`. A repo can have many workflows. Each workflow says which events start it, in its `on:` section.
2. **Job.** A workflow holds one or more jobs. Each job runs on its own fresh computer. By default, the jobs of one workflow run at the same time. A job with `needs: [other-job]` waits until the other job passes.
3. **Step.** A job holds a list of steps, and the steps run in order on the job's computer. A step is either a shell command (`run: pnpm test`) or an **action** (`uses: actions/checkout@v5`).

An **action** is a ready-made, reusable step that somebody published, much like an npm package for your workflow. Examples:

- `actions/checkout` copies your repo's code onto the job's computer. A job starts with an empty disk, so almost every job starts with this action.
- `actions/setup-node` installs a Node version.
- `pnpm/action-setup` installs pnpm.
- `aws-actions/configure-aws-credentials` signs the job in to AWS.

A small example, with comments:

```yaml
name: PR checks            # The name that GitHub shows in the Actions tab.

on:
  pull_request:            # The event: start this workflow for each PR...
    branches: [master]     # ...that targets master.

jobs:
  unit-tests:              # The job's ID. The PR page shows the job as a check.
    runs-on: ubuntu-latest # The kind of computer: a fresh Ubuntu Linux machine.
    steps:
      - uses: actions/checkout@v5      # Copy the repo onto the machine.
      - uses: pnpm/action-setup@v4     # Install pnpm (the version comes from packageManager in package.json).
      - uses: actions/setup-node@v5    # Install Node.
        with:
          node-version-file: package.json
          cache: pnpm                  # Keep pnpm's download cache between runs, so installs get faster.
      - run: pnpm install --frozen-lockfile  # Fail if the lockfile doesn't match package.json.
      - run: pnpm test
```

The version numbers above (`@v5`, `@v4`) only show the format. The builder checks the current versions.

## 3. Runners: the computer that runs a job

A **runner** is the computer that runs one job. `runs-on: ubuntu-latest` asks for a GitHub-hosted runner: a new virtual machine that GitHub creates for the job and deletes after it.

Facts that matter for this project:

- **Every job starts clean.** Nothing from an earlier job or an earlier run is on the disk. Your `.env` file, `api/.dynamodb-local/` and the WebKit browser aren't there. The job has to install or create each one.
- **Files don't pass between jobs by themselves.** One job can upload files as an **artifact**, and a later job can download them. An artifact is a zip that GitHub keeps for a number of days.
- **Cost.** For a public repo, GitHub-hosted Linux runners are free, with no minute limit. This repo, `MadOgre/to-do-list`, is public.
- **The runner has common tools already.** An Ubuntu runner already has Git, Java, the AWS CLI and more. The builder checks the exact list for Terraform and Java versions.

## 4. Events: what starts a workflow

The `on:` section lists the events. The events that this feature can use:

| Event | When it fires | Typical use |
| --- | --- | --- |
| `pull_request` | A PR opens, or gets a new push | Run the checks on the PR |
| `push` to a branch | A commit lands on the branch, which includes a merged PR | Deploy `master` to Staging |
| `push` of a tag | Somebody pushes a tag, such as `v1.2.0` | Deploy a release to Production |
| `release` | Somebody publishes a release on the GitHub website | The same as a tag, with a button and release notes |
| `workflow_dispatch` | Somebody clicks **Run workflow** in the Actions tab | A manual deploy, with a form for inputs |

A merge of a PR into `master` is a `push` to `master`, as far as GitHub Actions knows.

## 5. Checks on the PR page, and the merge block

Each job in a `pull_request` workflow shows up on the PR page as a **check**, with a yellow dot while it runs, a green tick when it passes and a red cross when it fails. A click on a check opens the job's log, step by step.

A check alone doesn't block a merge. GitHub blocks a merge only through a rule on the branch:

- A **ruleset** (the newer way) or **branch protection** (the older way) is a set of rules on `master`, set in the repo's **Settings**.
- The rule "Require status checks to pass" lists the check names that must be green before the **Merge** button works.
- The rule "Require a pull request before merging" stops direct pushes to `master`.
- A rule can let an admin **bypass** it. You are this repo's admin.

Today, `master` has no ruleset and no branch protection. `gh api repos/MadOgre/to-do-list/branches/master/protection` answers "Branch not protected", and the repo's ruleset list is empty.

A ruleset lives in GitHub's settings, not in a file in the repo. Somebody sets it once, on the website or with the `gh` command line.

## 6. Secrets and variables

A workflow often needs a value that must not be in the repo, such as a password. GitHub keeps such values as **secrets**:

- You add a secret in **Settings → Secrets and variables → Actions**.
- A workflow reads a secret as `${{ secrets.NAME }}`. GitHub hides the value in the logs, and shows `***` instead.
- A PR from somebody else's copy of the repo (a **fork**) gets no secrets. This rule protects a public repo from a stranger's PR that prints your secrets.

A **variable** works the same way for a value that isn't secret, such as an AWS account ID or a region.

## 7. Environments: named deploy targets

A GitHub **environment** is a named deploy target in the repo's settings, such as `staging` or `production`. A job opts in with `environment: production`. An environment can have:

- **Required reviewers:** the job waits, and GitHub shows a **Review deployments** button. The job starts only after a listed person clicks **Approve**. For a public repo, this costs nothing.
- **Deployment branches and tags:** only jobs on the listed branches or tags can use the environment.
- **Its own secrets and variables,** which only that environment's jobs can read.
- **A deploy history:** the repo's main page shows "Deployments", with the last commit that each environment got.

A GitHub environment isn't the same thing as the project's Environment (Staging or Production in AWS). The two usually share a name, and one GitHub environment usually stands for one AWS Environment.

## 8. Signing in to AWS without stored keys (OIDC)

The deploy jobs must change AWS, so they need an AWS login. The old way stores an AWS access key in a GitHub secret. That key never expires, and anybody who steals the key can use it for years.

The modern way uses **OIDC** (OpenID Connect). You don't need to know OAuth for this. The idea in five steps:

1. Once, you tell AWS IAM: "Trust tokens that GitHub signs." This creates an **identity provider** in IAM.
2. Once, you create an IAM **role** with a **trust policy**. The trust policy says which tokens may use the role, for example "only jobs from repo `MadOgre/to-do-list`, in the GitHub environment `production`".
3. At run time, GitHub gives the job a short-lived signed token. The token states facts about the job: the repo, the branch or tag, the environment.
4. The `aws-actions/configure-aws-credentials` action sends the token to AWS, and asks to use the role.
5. AWS checks the signature and the facts, and gives back AWS keys that expire after about an hour.

Nothing secret lives in GitHub, and the trust policy limits which jobs can deploy. The identity provider and the roles cost nothing in AWS.

## 9. Two deploys at the same time

Two merges close together start two deploy runs. A workflow can say `concurrency: staging-deploy`. Then GitHub runs only one run of that group at a time, and the second run waits. A group keeps only one waiting run: when a third run arrives, GitHub cancels the waiting second run. For a Staging deploy, the newest `master` still gets deployed. Terraform's state lock (`use_lockfile = true` in each `backend "s3"` block) already stops two `terraform apply` runs at once, but the lock makes the second run fail, not wait.

## 10. Where you see the results

- **The PR page:** the checks, with links to each job's log.
- **The Actions tab:** every run of every workflow, with logs, timings and artifacts. A run that failed has a **Re-run jobs** button.
- **The repo's main page:** the "Deployments" box, when the jobs use GitHub environments.
- **Email:** by default, GitHub emails you when a workflow that you started fails.

## 11. Test detail: logs, annotations, summaries and reports (round 2)

A check on the PR page says only "passed" or "failed". GitHub gives four places for more detail:

1. **The job log.** Every line that a step prints. Vitest and Playwright print each test file or test there. A click on a check opens this log.
2. **Annotations.** A tool can print a line in a special format, such as `::error file=api/tests/x.test.ts,line=12::expected 404`. GitHub turns each such line into a red note. The note shows on the run's summary page, and in the PR's **Files changed** tab, next to the failing line. GitHub shows only a limited number of annotations for each step.
3. **The job summary.** A step can write Markdown to a file whose path is in `$GITHUB_STEP_SUMMARY`. GitHub shows that Markdown on the run's summary page, for example a table of the tests.
4. **Artifacts.** A job can upload files, such as Playwright's HTML report and its traces. You download the zip from the run's page, and open the report on your laptop.

What the project's two test tools do in GitHub Actions:

- **Vitest** (`vitest@5.1.2` here) adds its `github-actions` reporter by itself when `GITHUB_ACTIONS` is `true`. GitHub sets that variable on every runner. So each failing unit test becomes an annotation, with no change to the project.
- **Playwright** (`@playwright/test@1.65.1` here) has a `github` reporter, but uses it only when the config asks for it. `e2e/playwright.config.ts` sets `reporter: "list"` today.

Annotations show failures only. A list of every passed test needs the log, a job summary, or a third-party action that reads a test report file (often a JUnit XML file) and builds its own check.

## 12. More about rulesets (round 2)

The rules of a ruleset on `master` that matter here:

- **Required status checks.** You list each check by its name, which is the job's name. A required check that never runs keeps the PR waiting forever, with "Expected — Waiting for status to be reported". So a required job must run on every PR. A job can still decide inside its steps that it has nothing to do, and pass.
- **Require branches to be up to date before merging.** With this rule, GitHub refuses a merge when `master` got new commits after the PR's checks ran. The PR page shows an **Update branch** button. The button merges `master` into the branch, and the checks run again. Without this rule, the merged result of two PRs can contain a combination that no check ever ran on.
- **Required approvals.** GitHub never lets the author of a PR approve that PR. For a project with one developer, the number of required approvals must be 0.
- **Bypass list.** A ruleset can let some people or roles, such as the repo admin, skip its rules. The PR page then offers a "Merge without waiting for requirements to be met" box, and `gh pr merge --admin` does the same. Claude Code uses your own `gh` login, so whatever you can bypass, Claude Code can bypass too.
- **Block force pushes** and **Restrict deletions** stop a rewrite or a deletion of `master`.

A ruleset can also be written as JSON and sent with `gh api`. The same JSON can live in the repo as a record of the settings.

## 13. Three ways to deploy to Production (round 2)

**A. An approval gate in the Staging run.** The workflow that deploys Staging has a second job, `production`, with `environment: production`. The GitHub environment `production` has you as its required reviewer. After the Staging job passes, the run stops and waits, and GitHub shows a **Review deployments** button on the run's page. A click on **Approve and deploy** starts the `production` job for the same commit. The `production` job can reuse the exact files that the Staging job built, through an artifact. A waiting job waits for up to 30 days, then fails.

**B. A tag or a release.** A workflow starts on `push` of a tag such as `v1.4.0`, or on `release: published`. You create the tag with `git tag` and `git push`, or on the GitHub website through **Releases → Draft a new release**, where you type a new tag name. The workflow checks out the tag's commit, builds it and deploys it.

**C. A manual button.** A workflow with `on: workflow_dispatch` gets a **Run workflow** button in the Actions tab. The button can show a small form, such as a field for a tag name. The workflow finds the commit to deploy, deploys it, and can create a tag itself.

All three can create a git tag as a record. A workflow can push a tag when its job has `permissions: contents: write`.

**Re-running an old run.** A **Re-run jobs** click runs the same workflow file again, for the same commit as the first time. GitHub allows a re-run for 30 days after the first run. An artifact lives for 90 days by default.

## 14. What Terraform needs from the AWS role (round 2)

`terraform apply` in `infra/envs/staging/` creates and changes every resource in `infra/modules/app/`: Lambda, API Gateway, DynamoDB, S3, CloudFront with its function and KeyValueStore, ACM, Route 53, CloudWatch Logs and an IAM role for the Lambda. It also reads and writes the state in the S3 bucket. So the CI role needs permissions in all of these services.

One fact limits how safe any such role can be. A role that may create IAM roles and attach policies can give a new role more rights than it has itself. A tight policy then stops mistakes, not a determined attacker. The trust policy (primer section 8) is the main protection: only jobs from this repo, in the right GitHub environment, can use the role.

## 15. The Run workflow button, in more detail (round 3)

A workflow with `on: workflow_dispatch` gets a **Run workflow** button in the Actions tab. The workflow file must be on `master` for the button to appear. Details that matter for the Promote button:

- **A form.** The `inputs:` section adds fields to the button's form. A field can be free text, a yes-or-no box, or a drop-down list of fixed values. The workflow reads a field as `${{ inputs.tag }}`.
- **A branch drop-down.** The form always has a "Use workflow from" drop-down, with `master` as the default. GitHub runs the workflow file **from the branch you pick**. So somebody could pick a feature branch with a changed workflow file. A GitHub environment with the rule "deployment branches: `master` only" refuses such a run before it reaches AWS, and the AWS trust policy accepts only that environment.
- **The command line.** `gh workflow run promote.yml -f tag=prod-2026-12-01-1` presses the same button from a terminal. Claude Code uses your `gh` login, so Claude Code can press the button too.

**Files from another run.** The `actions/download-artifact` action can download an artifact from a different run, even a run of a different workflow, when the step gets that run's ID and a token. A public repo keeps artifacts for 90 days at most. After that, GitHub deletes them.

## 16. Terraform in a workflow (round 3)

On the laptop, `terraform apply` shows the plan and waits for you to type `yes`. A workflow has nobody to type, so a job uses one of two patterns:

- **Apply with `-auto-approve`.** Terraform plans and applies in one step, with no question. The plan still prints in the job's log.
- **Plan, pause, apply.** One job runs `terraform plan -out=tfplan` and saves the plan file as an artifact. A second job waits for a required reviewer (primer section 7). After the approval, the second job runs `terraform apply tfplan`, which applies exactly the saved plan.

The `hashicorp/setup-terraform` action installs a chosen Terraform version on the runner. The backend in each `main.tf` still points at the S3 state bucket, so CI and the laptop share one state, and one lock.

## 17. Small settings with big effects (round 6)

- **`permissions:`** A workflow gets a token, `GITHUB_TOKEN`, that can act on the repo. The `permissions:` section limits what the token may do. Common values: `contents: read` (read the code), `contents: write` (also push tags), and `id-token: write` (ask GitHub for the OIDC token of primer section 8). Each job should get only what it needs.
- **`timeout-minutes:`** A job that hangs runs for 6 hours by default before GitHub stops it. A shorter timeout ends a stuck job sooner.
- **Action versions.** `uses: actions/checkout@v5` follows the newest `v5.x` release, which the action's owner can move. `uses: actions/checkout@<40-character commit SHA>` fixes the exact code, and nobody can change it later. A fixed SHA is safer, and needs more updates by hand.
- **Annotated and lightweight tags.** A lightweight tag is only a name for a commit. An annotated tag also stores who made it, when, and a message, such as "Promoted by run 42". `git describe --tags` finds both kinds.
- **`run-name:`** sets the title of each run in the Actions tab, such as "Promote: Staging's commit", instead of the workflow's name only.
