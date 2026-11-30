# 04 - The Staging deploy

**Status:** todo
**Blocked by:** 03
**Model:** opus
**Skills:** `writing-for-agents` for the change to the project `CLAUDE.md`
**Pattern:** `pnpm deploy:staging` (root `package.json`): copy running the same script. The job sets `TF_CLI_ARGS_apply=-auto-approve` and `TF_INPUT=0`, so `terraform apply` doesn't ask for `yes`. Don't copy the three steps into the workflow file. `bin/upload-frontend.sh`: copy nothing, because the script doesn't change. The deploy job checks out the full history with the tags (`fetch-depth: 0`). Don't copy a `version.json` written by the workflow itself. `infra/account/main.tf` (the budget): copy its layout: the provider block, the S3 backend, plain resources, a short comment on each. Don't copy the `alert_email` variable and the `terraform.tfvars` file. The setup steps in the doc: the Staging Password commands in `docs/local-development.md`. Copy one numbered step for each command, with what the command does and how to check the result.

## What to build

Each push to `master` starts one Staging deploy, with no action from the developer. The deploy runs the unchanged `pnpm deploy:staging`, with no prompt. Only one Staging deploy runs at a time. A new merge waits, and a third merge cancels the waiting one. A failed deploy shows as a red run, GitHub emails the developer, and nothing goes back automatically.

- The account configuration gets the OIDC identity provider and the IAM role for the Staging deploy. The role's trust policy accepts only jobs from `MadOgre/to-do-list` in the GitHub environment `staging`. The role's policy allows Lambda, API Gateway, DynamoDB, S3, CloudFront, ACM, Route 53 and CloudWatch Logs, and IAM actions on roles named `tdl-*` only.
- The deploy job signs in through OIDC, with the role ARN from `${{ vars.AWS_ROLE_ARN }}`, in the GitHub environment `staging`.
- The job checks out the full history with the tags, so `git describe` gives the same value as on the laptop.
- A `concurrency` group lets one Staging deploy run at a time, with no cancel of the running deploy.
- The CI/CD doc gets steps 1 and 2 of the first-time setup: `terraform apply` in the account configuration, then the GitHub environment `staging`, with "deployment branches: `master` only" and the variable `AWS_ROLE_ARN`. The developer runs the commands. Run none of them.
- The project `CLAUDE.md` adds four commands to the "AWS and Terraform" list that waits for the developer's yes: `gh workflow run` of a deploy workflow, `gh run rerun` of a deploy run, a push of a Production Tag, and `gh pr merge`. A merge deploys Staging, so `gh pr merge` changes AWS.
- The infra routing map lists the new resources in the account configuration.
- Follow the spec's Builder's Discretion for the workflow file name, the run title, the action versions, the tool versions, the token permissions (`id-token: write` only in the deploy job) and the timeout (30 minutes).

## Seam under test

No test can run a GitHub workflow locally. The developer checks the scenarios by hand on GitHub, after the first-time setup and a merge into `master`.

## Do not

- Don't run the PR Checks again after the merge. The "up to date" rule makes the code on `master` the code that the checks passed.
- Don't add an approval gate for Production in the Staging run.
- Don't give the role `AdministratorAccess`.
- Don't put the role in the Staging Environment's own folder. A bad change could lock the CI out.
- Don't add a fully automatic rollback. The spec defers it.
- Don't store any AWS key in GitHub. Don't write a role ARN in a workflow file.
- Keep invariant 2: `/version.json` holds the `git describe` value, the same value that a laptop deploy writes for the same commit.
- Keep invariant 4: the Staging Password stays only in the CloudFront KeyValueStore. It goes into no GitHub secret and no workflow file.
- Keep invariant 5: Terraform keeps its state in the S3 bucket `to-do-list-tfstate-d9a7bc3a`, with the lock file.
- Keep invariant 8: the AWS bill stays under the $10 monthly budget.
- A CI role never changes its own permissions. The developer applies the account configuration from the laptop only.

## Testing acceptance criteria

These scenarios have no automated test. Tick each box when the ticket's closing manual check lists the scenario's steps.

### Rules 8 to 10: the Staging deploy

- [ ] **A merge**: given PR #14 merges, and `master` becomes `c3c3c3c`; then The "Deploy Staging" workflow starts for `c3c3c3c`. When the run passes, `https://todos-staging.msemko.com/version.json` shows the `git describe` value of `c3c3c3c`, such as `prod-2026-12-01-1-4-gc3c3c3c`.
- [ ] **Two merges close together**: given `b2b2b2b` deploys, then `c3c3c3c` merges; then The run for `c3c3c3c` shows "Waiting", and starts when the run for `b2b2b2b` ends.
- [ ] **Three merges close together**: given `b2b2b2b` deploys, `c3c3c3c` waits, then `d4d4d4d` merges; then GitHub cancels the waiting run for `c3c3c3c`. The run for `d4d4d4d` waits, then deploys. Staging never runs `c3c3c3c` alone, and `d4d4d4d` contains `c3c3c3c` anyway.
- [ ] **`terraform apply` fails**: given The run for `c3c3c3c` fails during `terraform apply`; then The run is red, and GitHub emails you. The upload never runs, so Staging's site still shows the frontend of the last good deploy. Some AWS resources may already have changed. Nothing goes back automatically.
- [ ] **The upload fails**: given `terraform apply` passes, then `aws s3 sync` fails; then The run is red, and GitHub emails you. Staging may serve a mix of old and new frontend files until the next successful deploy.
- [ ] **Fix after a failure**: given The run for `c3c3c3c` failed, and you click **Re-run jobs**; then The same commit deploys again from the start.

## Acceptance criteria

- [ ] Verified another way (rule 9): the closing manual check tries two merges close together.
- [ ] Verified another way (rules 8 and 10): the closing manual check covers the first Staging deploy, with `/version.json` on the Staging site.
- [ ] `terraform validate` passes in the account configuration. The developer's `terraform plan -lock=false` there shows only the new provider and role.
- [ ] `pnpm deploy:staging` from the laptop works as before.
- [ ] The commit checks of the project's verification doc pass.
- [ ] The structure doc lists each new file.

## Notes

(Empty. `/forge:implement` adds notes here.)
