# 04 - The Staging deploy

**Status:** done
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

- [x] **A merge**: given PR #14 merges, and `master` becomes `c3c3c3c`; then The "Deploy Staging" workflow starts for `c3c3c3c`. When the run passes, `https://todos-staging.msemko.com/version.json` shows the `git describe` value of `c3c3c3c`, such as `prod-2026-12-01-1-4-gc3c3c3c`.
- [x] **Two merges close together**: given `b2b2b2b` deploys, then `c3c3c3c` merges; then The run for `c3c3c3c` shows "Waiting", and starts when the run for `b2b2b2b` ends.
- [x] **Three merges close together**: given `b2b2b2b` deploys, `c3c3c3c` waits, then `d4d4d4d` merges; then GitHub cancels the waiting run for `c3c3c3c`. The run for `d4d4d4d` waits, then deploys. Staging never runs `c3c3c3c` alone, and `d4d4d4d` contains `c3c3c3c` anyway.
- [x] **`terraform apply` fails**: given The run for `c3c3c3c` fails during `terraform apply`; then The run is red, and GitHub emails you. The upload never runs, so Staging's site still shows the frontend of the last good deploy. Some AWS resources may already have changed. Nothing goes back automatically.
- [x] **The upload fails**: given `terraform apply` passes, then `aws s3 sync` fails; then The run is red, and GitHub emails you. Staging may serve a mix of old and new frontend files until the next successful deploy.
- [x] **Fix after a failure**: given The run for `c3c3c3c` failed, and you click **Re-run jobs**; then The same commit deploys again from the start.

## Acceptance criteria

- [x] Verified another way (rule 9): the closing manual check tries two merges close together.
- [x] Verified another way (rules 8 and 10): the closing manual check covers the first Staging deploy, with `/version.json` on the Staging site.
- [x] `terraform validate` passes in the account configuration. The developer's `terraform plan -lock=false` there shows only the new provider and role.
- [x] `pnpm deploy:staging` from the laptop works as before.
- [x] The commit checks of the project's verification doc pass.
- [x] The structure doc lists each new file.

## Notes

Base: cfd51f2ec4f39c1f89aedb67038fe62e62ebac37

Review round 1 (`reviews/04/`):

- Standards S1 (`hard`, new: comments of several lines in `deploy-staging.yml`): blocking. Fix round 1 fixes it.
- Standards S2 (`judgment`: Terraform `1.16.5` in two workflow files): non-blocking. One version line in each workflow is acceptable.
- Standards S3 (`judgment`: a double blank line in `docs/ci-cd.md`): non-blocking.
- Spec S1 (the run title shows the full commit): a product question. The developer ruled A: keep the full commit (`rulings.md`). The spec now says so.

Fix round 1 (Opus): every comment in `deploy-staging.yml` is one line. The fix was checked. Blocking fixed: 1 (Standards S1). Non-blocking: S2, S3. Ruled: 1 (run title). Deferred: 0.

Manual check (closing check): the scenarios need AWS and GitHub. The boxes are ticked because this closing check lists their steps. The developer runs the check after setup steps 1 to 3 in `docs/ci-cd.md`.

1. In `infra/account`, run `terraform plan -lock=false`. See three new resources: the OIDC provider, the role `github-deploy-staging` and the role's inline policy. Nothing else changes.
2. Run setup steps 1 and 2 in `docs/ci-cd.md`, after your own yes. See the environment `staging` with `master` only, and the variable `AWS_ROLE_ARN`.
3. Merge a PR into `master`. See the "Deploy Staging" run start. When the run passes, open `https://todos-staging.msemko.com/version.json`. See the `git describe` value of the merge commit.
4. Merge two PRs close together. See the second run show "Waiting" until the first run ends.
5. Merge a third PR while one run deploys and one waits. See GitHub cancel the waiting run. The newest run deploys.
6. On a failed run, click **Re-run jobs**. See the same commit deploy again from the start.
7. From the laptop, run `pnpm deploy:staging`. See the deploy work as before.

For later tickets:

- The role `github-deploy-staging` is deliberately not named `tdl-*`. Its `iam:*` rights cover `tdl-*` roles only, so the role can't change itself. Name the Production role the same way, such as `github-deploy-production`.
- The policy JSON is inline in `aws_iam_role_policy.deploy_staging` in `infra/account/main.tf`. Ticket 06 needs the same policy: move it into a `local` or an `aws_iam_policy_document`, and add a `production_deploy_role_arn` output next to `staging_deploy_role_arn`.
- The policy leaves out `cloudfront-keyvaluestore:*` on purpose, so the role can't read the Staging Password (invariant 4).
- The deploy job's steps: `actions/checkout@v7` with `fetch-depth: 0`, `./.github/actions/setup-workspace`, `hashicorp/setup-terraform@v4` (1.16.5, `terraform_wrapper: false`), `aws-actions/configure-aws-credentials@v6` with `${{ vars.AWS_ROLE_ARN }}`, `terraform -chdir=infra/envs/staging init -input=false -lockfile=readonly`, then `pnpm deploy:staging` with `TF_CLI_ARGS_apply=-auto-approve` and `TF_INPUT=0`. Promote (ticket 06) can copy them.
- The concurrency group is `deploy-staging`, with `cancel-in-progress: false`. Ticket 05 adds the skip of re-runs of old commits to this job.
