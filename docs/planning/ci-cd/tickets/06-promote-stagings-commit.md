# 06 - Promote "Staging's commit"

**Status:** done
**Blocked by:** 01, 05
**Model:** opus
**Skills:** `tdd` for the test-first loop at seam 1
**Pattern:** `pnpm deploy:prod` (root `package.json`), with the guard: copy running the same script, with the same two Terraform variables as the Staging job (`TF_CLI_ARGS_apply=-auto-approve` and `TF_INPUT=0`). The guard runs inside the script. Don't copy a second guard into the workflow file. `bin/upload-frontend.sh`: copy nothing, because the script doesn't change. The deploy job checks out the full history with the tags (`fetch-depth: 0`). Don't copy a `version.json` written by the workflow itself. `infra/account/main.tf`: copy its layout: the provider block, the S3 backend, plain resources, a short comment on each. Don't copy the `alert_email` variable and the `terraform.tfvars` file. The setup step in the doc: the Staging Password commands in `docs/local-development.md`. Copy one numbered step for each command, with what the command does and how to check the result. The deploy decision module: first of its kind, confirmed by the spec's Prior Art. Extend the module that the branch already has.

## What to build

A **Run workflow** button in the Actions tab deploys the commit that Staging runs to Production. The form has the drop-down "What to deploy", with "Staging's commit" as its only choice for now. Promote finds the commit of the last successful Staging deploy through the GitHub API. Promote checks out that commit, runs `pnpm install --frozen-lockfile` and `pnpm build`, and runs `pnpm deploy:prod`.

- Promote refuses, before it reaches AWS, in three cases: the newest finished Staging deploy failed, no Staging deploy ever passed, or Production already runs that commit. Promote checks in that order and shows only the first refusal that is true.
- A skipped Staging deploy and a cancelled Staging deploy don't count. Promote looks at the deploys before them.
- Promote reads what Production runs from `https://todos.msemko.com/version.json`. When the file can't be read, "Staging's commit" skips the "Production already runs that commit" check, deploys, and says in the run's summary that the check was skipped.
- When the commit already has a Production Tag, Promote deploys it and creates no new tag. This ticket creates no new Production Tag in any case.
- A refusal fails the run. Each refusal message is the literal text in the scenario's Then.
- The account configuration gets the IAM role for the Production deploy, with the same policy as the Staging role. Its trust policy accepts only jobs from `MadOgre/to-do-list` in the GitHub environment `production`.
- The job runs in the GitHub environment `production`, signs in through OIDC with `${{ vars.AWS_ROLE_ARN }}`, and has a `concurrency` group with no cancel of the running deploy.
- The CI/CD doc adds the GitHub environment `production` to step 2 of the first-time setup, with "deployment branches: `master` only", the variable `AWS_ROLE_ARN`, and no required reviewer.
- Follow the spec's Builder's Discretion for the workflow file name, the run title, the token permissions (`id-token: write`, `actions: read` and `contents: write` only in the Promote job), the timeout (30 minutes) and the run's summary.

## Seam under test

Seam 1: the deploy decision module, driven through its exported functions. A test gives the module fake facts: the choice, the Staging deploy runs, the Production Tags and the `/version.json` value. The test checks the result as literal values. "The button from a branch" lives in GitHub's environment settings, so the developer checks it by hand.

## Do not

- Don't add a pushed tag or a GitHub release that starts the Production deploy.
- Don't reuse the files that the Staging deploy built. Each Promote builds again.
- Don't add a required reviewer on the `production` environment.
- Don't add a pause before `terraform apply` for Production.
- Don't give the role `AdministratorAccess`, and don't put it in the Production Environment's own folder.
- Don't add a second guard in the workflow file.
- Keep invariant 2: `/version.json` holds the `git describe` value of the deployed code.
- Keep invariant 7: the Production table keeps its deletion protection.
- One commit has at most one Production Tag.
- A CI role never changes its own permissions. The developer applies the account configuration from the laptop only.

## Testing acceptance criteria

### Rule 11: "Staging's commit"

- [x] **The normal case**: given The last Staging deploy, for `c3c3c3c`, passed. Production runs `b2b2b2b`; then Promote deploys `c3c3c3c` to Production.
  Test: `infra/tests/deploy-decision.test.ts::Promote with "Staging's commit" > deploys the commit of the last passed Staging deploy`
- [x] **A newer Staging deploy still runs**: given The Staging deploy for `c3c3c3c` passed, and the one for `d4d4d4d` still runs; then Promote deploys `c3c3c3c`. The run's summary says that a newer Staging deploy, for `d4d4d4d`, was still running.
  Test: `infra/tests/deploy-decision.test.ts::Promote with "Staging's commit" > deploys the last passed Staging deploy while a newer one still runs, and says so in the summary`
- [x] **The newest Staging deploy failed**: given The Staging deploy for `c3c3c3c` passed, then the one for `d4d4d4d` failed; then Promote refuses, before it reaches AWS: "The newest Staging deploy, for d4d4d4d, failed. Fix Staging first, or choose The tag below."
  Test: `infra/tests/deploy-decision.test.ts::Promote with "Staging's commit" > refuses when the newest finished Staging deploy failed`
- [x] **No Staging deploy ever passed**: given The first days after this feature ships, and no "Deploy Staging" run passed yet; then Promote refuses, before it reaches AWS: "No Staging deploy has passed yet."
  Test: `infra/tests/deploy-decision.test.ts::Promote with "Staging's commit" > refuses when no Staging deploy has passed yet`
- [x] **Production already runs that commit**: given Staging and Production both run `c3c3c3c`, which has the tag `prod-2026-12-01-1`; then Promote refuses, before it reaches AWS: "Production already runs c3c3c3c (prod-2026-12-01-1)." To deploy the same release again, choose "The tag below" with `prod-2026-12-01-1`.
  Test: `infra/tests/deploy-decision.test.ts::Promote with "Staging's commit" > refuses when Production already runs the commit of the last passed Staging deploy`
- [x] **Promote after a Rollback**: given Production runs `prod-2026-12-03-1`. Staging runs `d4d4d4d`, which has `prod-2026-12-03-2`; then Promote deploys `d4d4d4d`, and creates no new tag. `/version.json` shows `prod-2026-12-03-2`.
  Test: `infra/tests/deploy-decision.test.ts::Promote with "Staging's commit" > deploys a Staging commit that already has a Production Tag with that tag, after a Rollback`

### Rules 17 to 19: other branches and the laptop

This scenario has no automated test. Tick the box when the ticket's closing manual check lists its steps.

- [x] **The button from a branch**: given **Run workflow** on Promote, with "Use workflow from" set to `feature/x`; then The run fails before it reaches AWS, because the environment `production` allows only `master`.

## Acceptance criteria

- [x] A cancelled or skipped Staging deploy doesn't count, and Promote looks at the deploys before it.
- [x] When `/version.json` can't be read, "Staging's commit" deploys and says in the summary that the check was skipped.
- [x] Verified another way (rule 17): the closing manual check tries a run of Promote from a branch.
- [x] Verified another way (rule 11): the closing manual check covers the first Promote, with `/version.json` on the Production site.
- [x] The commit checks of the project's verification doc pass.
- [x] The structure doc lists each new file.

## Notes

Base: d2316ca5565900282facc41b03a6bf2c97d56be5

Review round 1 (`reviews/06/`):

- Spec S1 (wrong behavior: the "already runs" check matches tag names only, so an untagged Production commit deploys again): blocking. SPEC rule 11 settles it: Promote refuses when Production already runs that commit. The builder's open question about laptop deploys is settled by the same rule. Fix round 1 fixes it.
- Spec S2 (the Rollback test doesn't check "creates no new tag"): blocking, as a weak scenario test. Fix round 1 fixes it.
- Standards S1 (`judgment`: the Production URL literal repeats the host of `productionVersionUrl`): non-blocking.
- Standards S2 (`judgment`: the step name "Deploy to Staging" is in two files by hand, with a comment in each): non-blocking.
- Not a finding: the read-only `terraform plan` in `infra/account` removes the outputs `account_id` and `caller_arn`. Commit `eed10b0` removed them before this branch.

Fix round 1 (Opus): both blocking findings were fixed and checked. Two new tests cover an untagged `/version.json` value: "refuses when Production already runs the commit untagged, after Promotes past its tag" and "refuses when Production already runs the commit, shown as a bare commit before any Production Tag". The Rollback test checks the whole result, with `newTag: null`. Blocking fixed: 2. Non-blocking: Standards S1, S2. Deferred: 0.

Builder's choice in fix round 1: a `-dirty` `/version.json` value never counts as "already runs", so Promote deploys. The guard on `pnpm deploy:prod` refuses a dirty tree, so a CI or laptop Production deploy never writes such a value.

Manual check (closing check), after the setup of `docs/ci-cd.md` with the environment `production`:

1. In the Actions tab, open "Promote" and click **Run workflow**. Set "Use workflow from" to a branch other than `master`. See the run fail before any AWS step, because the environment `production` allows only `master`.
2. Run Promote from `master` with "Staging's commit", after a Staging deploy passed. See the run deploy that commit. Open `https://todos.msemko.com/version.json`. See the `git describe` value of Staging's commit.
3. Run Promote again with no new Staging deploy. See the refusal "Production already runs <commit> (<value>)."

For later tickets:

- `decideStagingsCommitPromote({ stagingDeploys, productionTags, productionVersion })` in `infra/deploy-decision/deploy-decision.ts` returns `{ outcome: "deploy", commit, existingTag, newTag: null, notes }` or `{ outcome: "refuse", message }`. Ticket 07 widens `newTag` to `string | null`. `decide-promote.ts` doesn't read `newTag` yet.
- `productionRunsCommit` matches a Production Tag name, a `git describe` value `<tag>-N-g<sha>`, or a bare commit.
- `infra/deploy-decision/decide-promote.ts` gathers the facts: the Staging runs through the GitHub REST API (newest 100, `branch=master&event=push`), the `prod-*` tags through `git for-each-ref`, and `/version.json` with a 10-second timeout. It finds a rule-21 skip through the jobs API: the step "Deploy to Staging" has the conclusion `skipped`. Keep that step name the same in both files.
- `.github/workflows/promote.yml`: input `what_to_deploy`, concurrency group `deploy-production`, environment `production`, permissions `contents: write`, `actions: read`, `id-token: write`. After the decision step: `git checkout --detach <commit>`, `pnpm install --frozen-lockfile`, Terraform, the AWS login, `terraform init -lockfile=readonly` in `infra/envs/prod`, then `pnpm deploy:prod`.
- `infra/account/main.tf` has `local.github_trust_policy[env]` and `local.deploy_policy`, the role `github-deploy-production` and the output `production_deploy_role_arn`.
- Summary texts: "A newer Staging deploy, for d4d4d4d, was still running." and "Can't read https://todos.msemko.com/version.json, so the check whether Production already runs c3c3c3c was skipped."
