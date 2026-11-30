# CI/CD

How the GitHub Actions workflows in `.github/workflows/` work, and the ruleset that makes `master` accept only PRs with green checks. Today there are two workflows: the PR Checks and the Staging deploy.

## The PR Checks

`.github/workflows/pr-checks.yml` runs on each PR into `master`, draft PRs too. A PR into another branch starts no checks. The workflow has six jobs. Each job runs on its own machine, at the same time as the others, and shows on the PR as its own check. So one failure doesn't hide the results of the other checks.

| Check | What it runs |
| --- | --- |
| `lint` | `pnpm lint` |
| `typecheck` | `pnpm typecheck` |
| `build` | `pnpm build` |
| `unit-tests` | `pnpm test --reporter=verbose --reporter=github-actions`: the unit tests of every package with a `test` script, in one job |
| `terraform` | `node scripts/check-infra.js` |
| `e2e` | `pnpm test:e2e` |

The jobs run the same root scripts as `pnpm verify`. A new push to the PR cancels the checks that still run, and starts six new ones.

Each job installs pnpm and Node in the versions of the root `package.json` (`packageManager` and `engines`), then runs `pnpm install --frozen-lockfile`. The local action `.github/actions/setup-workspace/action.yml` holds these steps. Every job has a 15-minute timeout and only the `contents: read` permission. No check has an AWS login or a secret, so the checks run the same way on a PR from a fork.

### What a failed check shows

- **`unit-tests`:** a red annotation for each failed test, next to the test's line in **Files changed**. The log lists every test, with the passed ones too. A `--reporter` option replaces Vitest's default list, so the command names both reporters: `verbose` for the log, and `github-actions` for the annotations. A local `pnpm test` keeps its own reporters.
- **`e2e`:** a red annotation for each failed test. The run's page has the artifact `e2e-report`, with Playwright's HTML report and `e2e/test-results/` (the trace and the screenshot of each failed test). GitHub keeps the artifact for 14 days. A passing run uploads nothing. Retries stay at 0, so a flaky test fails the check: click **Re-run jobs** to run it again.
- **`terraform`:** the log names the file that fails `terraform fmt -check`, or the folder that fails `terraform validate`.

### The `terraform` check

The check runs on every PR, with no path filter. `scripts/check-infra.js` compares the PR with the commit where the PR left `master`, so the job fetches the full history and creates a local `master` from `origin/master`. When the PR changes nothing in `infra/`, the check passes, and its log says "No changes in infra/: the Terraform checks are skipped." The job uses Terraform 1.16.5, the version on the developer's laptop.

### The `e2e` check

The job copies `.env.example` to `.env`, because `pnpm db:reset` and `pnpm dev` read the root `.env`. Then the job runs `bin/setup-local-deps.sh`, which installs Java, DynamoDB Local and WebKit when they are missing. The run uses DynamoDB Local on port 8000 and the table `tdl-e2e-todos`, as a local run does. The job never reaches AWS.

In CI, `e2e/playwright.config.ts` adds the `github` reporter, for the annotations, and the `html` reporter, for the report in the artifact. GitHub Actions sets the variable `CI`, which the config reads. A local run keeps the `list` reporter only.

## The ruleset on `master`

`.github/rulesets/master.json` holds every rule of the ruleset on `master`, so a change to the rules goes through a reviewed PR. GitHub doesn't read the file by itself: step 3 of the [first-time setup](#first-time-setup) sends it the first time, and [Changing the rules](#changing-the-rules) sends each change. The ruleset has no bypass, for the repo admin or anyone else (ADR 0012). Claude Code uses the developer's `gh` login, so a bypass would also let an agent merge a red PR.

- **A PR for every change.** GitHub refuses a direct push to `master`, with an error that names the ruleset. The PR needs no approving review.
- **The six PR Checks must pass**, by their exact names: `lint`, `typecheck`, `build`, `unit-tests`, `terraform` and `e2e`. Only a check from GitHub Actions counts. The checks must pass on the newest push: results for an older push don't count.
- **The branch must be up to date with `master`.** When another PR merges first, the PR shows **Update branch**, and the merge waits for the six checks of the update. So the code on `master` is always code that the PR Checks passed.
- **Merge commits only.** The **Merge pull request** button offers only "Create a merge commit".
- **Nobody can delete `master`.** GitHub refuses to delete the branch, for the repo admin too.

A rename of a check job in `.github/workflows/pr-checks.yml` needs the same rename in `master.json`. Otherwise every PR waits for a check that never runs.

### Changing the rules

A change to `master.json` has no effect until you send it to GitHub again. After the PR with the change merges, send the file to the existing ruleset, from the repo root:

1. Find the ruleset's id. The command prints the id of the ruleset `master`:

   ```sh
   gh api repos/MadOgre/to-do-list/rulesets --jq '.[] | select(.name == "master") | .id'
   ```

2. Send the changed file. Replace `<id>` with the id from step 1:

   ```sh
   gh api --method PUT repos/MadOgre/to-do-list/rulesets/<id> --input .github/rulesets/master.json
   ```

   The command replaces every rule of the ruleset with the rules in the file, and prints the ruleset as JSON. Don't use the `POST` command of the first-time setup for a change: it creates a second ruleset.

### In an emergency

If the checks can't pass for a reason outside the code, such as a GitHub outage, turn the ruleset off for one merge:

1. Go to **Settings → Rules → Rulesets** in the repo, open the ruleset `master`, set **Enforcement status** to **Disabled**, and save.
2. Merge the PR.
3. Set **Enforcement status** back to **Active**, and save.

## The Staging deploy

`.github/workflows/deploy-staging.yml` runs on each push to `master`, so each merge deploys Staging with no action from you. The run's title in the Actions tab is "Deploy Staging: `<commit>`". The job runs `pnpm deploy:staging`, the same script as a laptop deploy. The PR Checks don't run again: the "up to date" rule of the ruleset makes the code on `master` the code that the checks passed.

- **No prompt.** The job sets `TF_CLI_ARGS_apply=-auto-approve` and `TF_INPUT=0`, so `terraform apply` doesn't ask for `yes`. The plan prints in the job's log.
- **The same `/version.json` as a laptop deploy.** The job checks out the full history with the tags, so `git describe` in `bin/upload-frontend.sh` gives the same value as on the laptop. `terraform init` keeps the lock file as committed, so the value has no `-dirty`.
- **One deploy at a time.** A merge while a deploy runs waits, and shows "Waiting". A third merge cancels the waiting run, and its own run waits instead. A running deploy is never cancelled.
- **A failed deploy stays red.** GitHub emails you, and nothing goes back automatically. When `terraform apply` fails, the upload never runs, so the site keeps the frontend of the last good deploy, but some AWS resources may already have changed. When the upload fails, the site may serve a mix of old and new frontend files. Fix the cause, then click **Re-run jobs**, or merge the fix.
- **A re-run of an old commit skips.** Before the AWS login, the job compares its commit with the newest `master` on GitHub. When `master` has moved on, the run deploys nothing and passes, and its summary says, for example, "Skipped: master is now d4d4d4d, and its own deploy covers c3c3c3c." The deploy of the newer `master` holds the old commit's changes anyway. A re-run of the newest commit deploys as usual. The decision lives in `infra/deploy-decision/`, with its tests in `infra/tests/deploy-decision.test.ts`.
- **The AWS login.** The job runs in the GitHub environment `staging`, which allows only `master`. The job signs in through OIDC with the role in the environment variable `AWS_ROLE_ARN`, so GitHub stores no AWS key (ADR 0011). The role, `github-deploy-staging`, lives in `infra/account/`. Its policy allows only the services that `infra/modules/app/` uses. A new kind of resource there needs its service in the policy first, applied from the laptop. Until then, the deploy fails with an access error.

The job has a 30-minute timeout. Only the deploy job has the `id-token: write` permission, for the AWS login.

## First-time setup

Do these steps once, in order, from the repo root. You need admin rights on the repo, a `gh` login (`gh auth status` shows it), and an AWS login (`aws login`).

1. Create the AWS login of the deploy workflows. The command creates the OIDC identity provider for GitHub, and the role `github-deploy-staging` with its policy. Terraform shows the plan and asks for `yes`:

   ```sh
   terraform -chdir=infra/account apply
   ```

   The plan adds only the provider, the role and the role's policy, and changes nothing in the budget. To check the result, run `terraform -chdir=infra/account output -raw staging_deploy_role_arn`. The command prints the role's ARN, which ends in `:role/github-deploy-staging`.

2. Create the GitHub environment `staging`, which the Staging deploy runs in. The first command creates the environment and limits it to the branches in its list. The second command puts `master` in the list, as the only branch:

   ```sh
   echo '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}' \
     | gh api --method PUT repos/MadOgre/to-do-list/environments/staging --input -
   gh api --method POST repos/MadOgre/to-do-list/environments/staging/deployment-branch-policies -f name=master -f type=branch
   ```

   Then put the role's ARN from step 1 into the environment's variable `AWS_ROLE_ARN`:

   ```sh
   gh variable set AWS_ROLE_ARN --env staging --body "$(terraform -chdir=infra/account output -raw staging_deploy_role_arn)"
   ```

   To check the result, open **Settings → Environments → staging** in the repo. **Deployment branches and tags** shows "Selected branches and tags" with the rule `master`, and **Environment variables** shows `AWS_ROLE_ARN` with the ARN. `gh variable list --env staging` shows the variable too.


3. Send the ruleset to GitHub. The command creates the ruleset from `.github/rulesets/master.json`, and prints the new ruleset as JSON:

   ```sh
   gh api --method POST repos/MadOgre/to-do-list/rulesets --input .github/rulesets/master.json
   ```

   To check the result, run `gh api repos/MadOgre/to-do-list/rulesets`. The list shows the ruleset `master`, with `"enforcement": "active"`. **Settings → Rules → Rulesets** shows it too. Run the command only once: a second run creates a second ruleset.
