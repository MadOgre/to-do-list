# Spec review: ticket 04, the Staging deploy

Base: 38a6c8b. Commit: 02cd397. Rulings: none apply to ticket 04.

## Findings

### S1 | partial | new | - | .github/workflows/deploy-staging.yml:5

Spec, Builder's Discretion: "**Run titles in the Actions tab (`run-name:`):** "Deploy Staging: `<short commit>`"". Ticket line 20 points to that entry.

The diff uses `run-name: "Deploy Staging: ${{ github.sha }}"`, which is the full 40-character SHA. The comment on line 4 gives the reason: GitHub expressions have no substring function. That reason is correct. Still, the diff departs from the spec, and no ruling records the departure. `docs/ci-cd.md` line 85 then says that the title is "Deploy Staging: `<commit>`". The developer should accept the full SHA as a ruling, or choose another title, such as `github.event.head_commit.message`.

## Checked, no finding

- Trigger on push to `master`. The job runs the unchanged `pnpm deploy:staging` with `TF_CLI_ARGS_apply=-auto-approve` and `TF_INPUT=0`. The workflow has no second PR Checks run and no Production gate.
- `fetch-depth: 0`. The init step uses `-lockfile=readonly`, so `git describe --dirty` matches a laptop deploy (invariant 2).
- `concurrency: deploy-staging`, `cancel-in-progress: false` (rule 9).
- `environment: staging`. The role ARN comes from `vars.AWS_ROLE_ARN`. The diff adds no AWS key and no ARN in the workflow file.
- `id-token: write` only on the deploy job. Timeout 30 minutes. Action major tags. Terraform 1.16.5 is the same version as `pr-checks.yml`.
- Trust policy: `sub` = `repo:MadOgre/to-do-list:environment:staging` and `aud` = `sts.amazonaws.com`. The policy lists the eight services. IAM is limited to `role/tdl-*`, which matches `tdl-staging-api-role`. There is no AdministratorAccess. The role lives in `infra/account/`, not in `envs/staging/`. `cloudfront-keyvaluestore` is left out (invariant 4). The `aws_cloudfront_key_value_store` resource needs only `cloudfront:*`.
- `CLAUDE.md` lists the four commands. `infra/CLAUDE.md` lists the new resources. `docs/structure.md` lists the new file. `docs/ci-cd.md` gives steps 1 and 2, each with a check.
- The extra `terraform init` step is needed on a fresh runner, and the ticket's "three steps" ban does not cover it. It is not scope creep.
- The Testing acceptance criteria boxes are unticked: they are manual checks on GitHub, and they wait for the closing manual check. Rule 21 (skip of an old re-run) belongs to a later ticket.
