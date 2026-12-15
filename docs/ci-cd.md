# CI/CD

How the GitHub Actions workflows in `.github/workflows/` work, and the ruleset that makes `master` accept only PRs with green checks. Today there are three workflows: the PR Checks, the Staging deploy and Promote.

## The PR Checks

`.github/workflows/pr-checks.yml` runs on each PR into `master`, draft PRs too. A PR into another branch starts no checks. The workflow has six jobs. Each job runs on its own machine, at the same time as the others, and shows on the PR as its own check. So one failure doesn't hide the results of the other checks.

| Check | What it runs |
| --- | --- |
| `lint` | `pnpm lint` |
| `typecheck` | `pnpm typecheck` |
| `build` | `pnpm build` |
| `unit-tests` | `pnpm -r --reporter-hide-prefix test --reporter=verbose --reporter=github-actions`: the unit tests of every package with a `test` script, in one job. The command is `pnpm test` without the package prefix on each line, so GitHub reads each `::error` line |
| `terraform` | `node scripts/check-infra.js` |
| `e2e` | `pnpm test:integration`, then `pnpm test:e2e`. Both need DynamoDB Local, and only this job installs Java and DynamoDB Local |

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
- **The AWS login.** The job runs in the GitHub environment `staging`, which allows only `master`. The job signs in through OIDC with the role in the environment variable `AWS_ROLE_ARN`, so GitHub stores no AWS key (ADR 0011). The role, `github-deploy-staging`, lives in `infra/account/`. Its policy, which the Production role shares, allows only the services that `infra/modules/app/` uses, such as Cognito (`cognito-idp`), and a read of the Environments' Google client secrets in Parameter Store (`ssm:GetParameter` on `/tdl-*/google-client-secret`). A new kind of resource there needs its service in the policy first, applied from the laptop. Until then, the deploy fails with an access error.
- **Cognito's settings in the React front end.** `pnpm deploy:staging` builds the React front end a second time after `terraform apply`, with `bin/build-frontend.sh`, which reads Cognito's domain and client ID from the Terraform outputs. The job has no `frontend/.env.local`, and needs none. `pnpm deploy:prod` in Promote does the same for Production.
- **The JWT authorizer.** The same `terraform apply` puts API Gateway's JWT authorizer on every API route. The authorizer checks the access token against the user pool's issuer and the app client's ID, and answers `401` to a request without a valid token. That request never reaches Lambda (ADR 0014). A deploy therefore changes who can call the API: the new front end and the authorizer go live in the same run.

The job has a 30-minute timeout. Only the deploy job has the `id-token: write` permission, for the AWS login.

## Promote

`.github/workflows/promote.yml` deploys the commit that Staging runs to Production, or does a Rollback to an earlier Production Tag. To start it, open the **Actions** tab, choose **Deploy Production**, and click **Run workflow**. The form has the drop-down "What to deploy", with three choices: "Staging's commit" (the default), "One release back" and "The tag below". A text field under the drop-down holds the Production Tag for "The tag below". The run's title in the Actions tab is "Deploy Production: `<choice>`", or "Deploy Production: `<tag>`" for "The tag below".

- **Staging's commit.** Before the AWS login, the job reads the runs of the Staging deploy through the GitHub API, newest first. A cancelled run and a run that skipped (a re-run of an old commit) don't count. The job deploys the commit of the last Staging deploy that passed, even when a newer one still runs. The run's summary then says that a newer Staging deploy was still running.
- **Refusals.** The run fails before it reaches AWS, in four cases, checked in this order. Only the first one that is true shows:
  - The text field isn't empty: "The text field is only for The tag below. Empty the field, or choose The tag below."
  - The newest finished Staging deploy failed: "The newest Staging deploy, for d4d4d4d, failed. Fix Staging first, or choose The tag below."
  - No Staging deploy ever passed: "No Staging deploy has passed yet."
  - Production already runs that commit: "Production already runs c3c3c3c (prod-2026-12-01-1)." The job reads what Production runs from `https://todos.msemko.com/version.json`. When the file can't be read, the job skips this check, deploys, and says so in the run's summary.
- **One release back: a Rollback.** To go back one release, choose "One release back", and leave the text field empty. The job reads what Production runs from `https://todos.msemko.com/version.json`, so it also sees a laptop deploy. It deploys the Production Tag just before that one, by the date and then by the number, so `prod-2026-12-03-10` comes after `prod-2026-12-03-9`. Each click goes back one more release. A Rollback creates no tag, and Staging doesn't change. The run fails before it reaches AWS in four cases:
  - The text field isn't empty: "The text field is only for The tag below. Empty the field, or choose The tag below."
  - `/version.json` can't be read, such as a `503` answer or a file that isn't valid JSON: "Can't read https://todos.msemko.com/version.json." "Staging's commit" and "The tag below" still work.
  - Production runs a commit with no Production Tag, such as after a laptop deploy: "Production runs prod-2026-12-03-1-2-ge5e5e5e, which has no Production Tag. Choose The tag below."
  - Production runs the oldest Production Tag: "prod-2026-12-01-1 is the oldest Production Tag."
- **The tag below: a Rollback.** To go back to an earlier release, choose "The tag below", and type its Production Tag, such as `prod-2026-12-01-1`, in the text field. The Production Tags are on the repo's **Tags** page, and `git tag --list "prod-*"` lists them on the laptop. The job deploys the tag's commit, and `/version.json` then shows that tag. A Rollback creates no tag, and Staging doesn't change. A Rollback to the tag that Production already runs deploys that tag again: the refusal "Production already runs …" belongs to "Staging's commit" only. The run fails before it reaches AWS in two cases:
  - The text field is empty: "Type a Production Tag in the text field."
  - The text isn't a Production Tag: "v1.0 isn't a Production Tag."
- **A fresh build.** The job checks out the commit, runs `pnpm install --frozen-lockfile`, and runs `pnpm deploy:prod`, with `TF_CLI_ARGS_apply=-auto-approve` and `TF_INPUT=0`. The script builds again, so nothing comes from the Staging deploy's files, and a Rollback works for a tag of any age. The guard in the script checks that the commit is part of `origin/master`, so the workflow has no second guard.
- **The Production Tag.** When the commit has no Production Tag, the job creates the next one on the runner before `pnpm deploy:prod`, so `/version.json` shows the new tag. The name is `prod-<date>-<number>`, such as `prod-2026-12-03-1`. The date is the UTC date, and the number counts the Promotes of that day, from 1. Promote ignores each `prod-*` tag that doesn't match `prod-YYYY-MM-DD-N`, such as `prod-test`: such a tag counts in no choice, so "The tag below" refuses it with "prod-test isn't a Production Tag." The tag is an annotated tag by `github-actions[bot]`, with the message "Promoted by run `<run number>`: `<run URL>`". The job pushes the tag only after the deploy passes, so a failed Promote pushes no tag. When the commit already has a Production Tag, the job creates no new tag, and `/version.json` shows the existing tag. The tag is only a record: no workflow starts on a tag.
- **A failed tag push.** When the deploy passes but the tag push fails, the run is red. Production then runs the commit, and `/version.json` shows the new tag, but GitHub doesn't have the tag. The run's summary gives the two commands that fix the tag by hand, such as:

  ```sh
  git tag -a prod-2026-12-03-2 -m "Promoted by run 42: https://github.com/MadOgre/to-do-list/actions/runs/123" <full commit>
  git push origin prod-2026-12-03-2
  ```

  Copy the commands from the summary, which has the real values, and run them on the laptop. A push of a Production Tag waits for your yes, as the project `CLAUDE.md` says. Push the tag before the next Promote. Without the tag on GitHub, Promote doesn't see that Production already runs the commit, and puts a second tag on it.
- **One Production deploy at a time.** Promote and Rollback share one queue. A second click waits, and shows "Waiting". A third click while the second waits cancels the second, and waits in its place. A running deploy is never cancelled.
- **The AWS login.** The job runs in the GitHub environment `production`, which allows only `master`, so a run from another branch fails before it reaches AWS. The environment has no required reviewer: the **Run workflow** click is the deliberate act. The job signs in through OIDC with the role `github-deploy-production` in the environment variable `AWS_ROLE_ARN`.

The run's summary shows the choice, the commit, the commit's Production Tag, and the link `https://todos.msemko.com`. The decision lives in `infra/deploy-decision/`, with its tests in `infra/tests/deploy-decision.test.ts`. The job has a 30-minute timeout, and the permissions `id-token: write` for the AWS login, `actions: read` for the Staging deploy runs, and `contents: write` for the tag push.

A rename of the step "Deploy to Staging" in `.github/workflows/deploy-staging.yml` needs the same rename in `infra/deploy-decision/decide-promote.ts`. Promote finds a skipped Staging deploy by that step's name.

## First-time setup

Do these steps once, in order, from the repo root. You need admin rights on the repo, a `gh` login (`gh auth status` shows it), and an AWS login (`aws login`).

1. Create the AWS login of the deploy workflows. The command creates the OIDC identity provider for GitHub, and the roles `github-deploy-staging` and `github-deploy-production` with their policies. Terraform shows the plan and asks for `yes`:

   ```sh
   terraform -chdir=infra/account apply
   ```

   The plan adds only the provider, the two roles and their policies, and changes nothing in the budget. To check the result, run `terraform -chdir=infra/account output -raw staging_deploy_role_arn`, then `terraform -chdir=infra/account output -raw production_deploy_role_arn`. The commands print the roles' ARNs, which end in `:role/github-deploy-staging` and `:role/github-deploy-production`.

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

   Then create the GitHub environment `production`, which Promote runs in, the same way. Add no required reviewer:

   ```sh
   echo '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}' \
     | gh api --method PUT repos/MadOgre/to-do-list/environments/production --input -
   gh api --method POST repos/MadOgre/to-do-list/environments/production/deployment-branch-policies -f name=master -f type=branch
   gh variable set AWS_ROLE_ARN --env production --body "$(terraform -chdir=infra/account output -raw production_deploy_role_arn)"
   ```

   To check the result, open **Settings → Environments → production**. **Deployment branches and tags** shows the rule `master`, **Environment variables** shows `AWS_ROLE_ARN` with the ARN that ends in `:role/github-deploy-production`, and **Required reviewers** is off.

3. Send the ruleset to GitHub. The command creates the ruleset from `.github/rulesets/master.json`, and prints the new ruleset as JSON:

   ```sh
   gh api --method POST repos/MadOgre/to-do-list/rulesets --input .github/rulesets/master.json
   ```

   To check the result, run `gh api repos/MadOgre/to-do-list/rulesets`. The list shows the ruleset `master`, with `"enforcement": "active"`. **Settings → Rules → Rulesets** shows it too. Run the command only once: a second run creates a second ruleset.
