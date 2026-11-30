# 02 - The PR Checks workflow

**Status:** done
**Blocked by:** 01
**Model:** opus
**Skills:** None
**Pattern:** `bin/setup-local-deps.sh`: copy running the script to set up the machine for the `e2e` job. It installs only what is missing. Don't copy: nothing to leave out. `.env.example`: copy the file to `.env` before the jobs that read it. Don't copy any change to how the local scripts read `.env` (invariant 6). `scripts/check-infra.js`: copy running the script in the `terraform` job. The job fetches the full history and creates a local `master` from `origin/master`. Don't copy a path filter on the job. The workflow file itself: first of its kind, confirmed by the spec's Prior Art ("The workflows are the first of their kind in the repo").

## What to build

Each PR into `master` starts six PR Checks: `lint`, `typecheck`, `build`, `unit-tests`, `terraform` and `e2e`. Each check runs on its own machine, at the same time as the others, and shows on the PR as its own result. A new push to the PR cancels the checks that still run, and starts six new ones.

- The jobs run the same root scripts as `pnpm verify`: `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` and `node scripts/check-infra.js`. The `e2e` job runs `pnpm test:e2e`.
- The `unit-tests` command names both Vitest reporters, `verbose` and `github-actions`. A `--reporter` option replaces Vitest's default list, so a command with only `verbose` loses the annotations. Local runs keep their reporters.
- The e2e run adds Playwright's `github` reporter in CI only, and keeps `reporter: "list"` locally.
- The `e2e` job copies `.env.example` to `.env`, then runs the machine setup script. A failing `e2e` job uploads Playwright's report, traces and screenshots as the artifact `e2e-report`, kept for 14 days. A passing job uploads nothing.
- The `terraform` job runs on every PR, with no path filter.
- No PR check has an AWS login or any secret.
- The CI/CD doc starts here, with how the PR Checks work. The verification doc and the local development doc get the lines that the change touches.
- Follow the spec's Builder's Discretion for the workflow file name, the action versions, the tool versions, the token permissions (`contents: read`) and the timeouts (15 minutes).

## Seam under test

No test can run a GitHub workflow locally. The developer checks the scenarios by hand on a real PR, after the developer pushes the branch. The rules for what the checks report (rules 4 to 7) have a check of the builder's choice, as the spec's Testing Decisions say.

## Do not

- Don't run all the checks in one `pnpm verify` job and one e2e job. The first failure would hide the later results.
- Don't split `unit-tests` by package with a matrix. Each new package with tests would need a new matrix entry and a new required check.
- Don't add `actionlint` or another linter for the workflow files. The spec defers it.
- Don't add a third-party action, such as a JUnit test reporter. Use only actions from GitHub, AWS, HashiCorp and pnpm.
- Don't add `pnpm check:dev-start` to CI, more browsers, a preview Environment or a Terraform plan comment. They are out of scope.
- Don't change the e2e retries. They stay at 0.
- Keep invariant 3: the e2e tests never touch AWS. They use DynamoDB Local and the table `tdl-e2e-todos`.
- Keep invariant 6: local runs of `pnpm test`, `pnpm test:e2e` and `pnpm verify` work as before.

## Testing acceptance criteria

These scenarios have no automated test. Tick each box when the ticket's closing manual check lists the scenario's steps, or the builder's own check passes.

### Rules 4 to 7: what the checks report

- [x] **No infra change**: given PR #14 changes only `frontend/src/` and `docs/`; then `terraform` passes. Its log says "No changes in infra/: the Terraform checks are skipped."
- [x] **Badly formatted infra**: given PR #14 changes `infra/modules/app/site.tf`, and the file fails `terraform fmt -check`; then `terraform` fails. Its log names `infra/modules/app/site.tf`.
- [x] **A failing unit test**: given `api/tests/todos.test.ts` line 40 expects `404`, and gets `500`; then `unit-tests` fails. A red annotation names the test, and shows next to line 40 in **Files changed**. The log lists every test, with the passed ones too.
- [x] **A failing e2e test**: given The e2e test "creates a Todo" fails; then `e2e` fails, with a red annotation for "creates a Todo". The run's page has an artifact `e2e-report`, with the HTML report, the trace and the screenshot. GitHub keeps the artifact for 14 days.
- [x] **All e2e tests pass**: given All e2e tests pass; then `e2e` passes. The run's page has no artifact.
- [x] **No AWS in e2e**: given Any run of `e2e`; then The job has no AWS role and no AWS keys. The tests use DynamoDB Local on port 8000 and the table `tdl-e2e-todos`.

## Acceptance criteria

- [x] Rule 1: each PR into `master` starts the six checks, with these exact names. A new push starts all six again.
- [x] Rule 2: a new push cancels the PR's checks that still run.
- [x] Draft PRs run the checks the same way. A PR into another branch starts no checks.
- [x] Local `pnpm test` and `pnpm test:e2e` print the same output as before.
- [x] The commit checks of the project's verification doc pass.
- [x] The structure doc lists each new file.

## Notes

Base: 98190d846923992eaff4eecc402724a6e929c5a8

Review: the Spec reviewer reported no findings. The Standards reviewer reported two `judgment` findings (`reviews/02/standards.md`). Blocking fixed: 0. Deferred: 0.

- Non-blocking S1: the workflow and the composite action have comments of several lines, and the rule asks for one short line. Not fixed: the comments explain CI choices that the file can't show.
- Non-blocking S2: the `terraform` job may repeat the Node setup of the composite action. Not fixed: the reviewer recommends to leave it, because the job needs Node without `pnpm install`.

Manual check (closing check): the scenarios need a real PR on GitHub. The boxes are ticked because this closing check lists their steps. The developer runs the check on the first PR of this branch.

1. Push the branch and open a PR into `master`. See six checks: `lint`, `typecheck`, `build`, `unit-tests`, `terraform`, `e2e`.
2. Push again while the checks run. See the old runs cancelled and six new ones start.
3. Open the `terraform` log on a PR that changes `infra/`. See the real Terraform checks run. On a PR without an `infra/` change, see "No changes in infra/: the Terraform checks are skipped."
4. Open the `unit-tests` log. See every test listed, the passed tests too.
5. Open the `e2e` run page. If `e2e` passes, see no artifact. If `e2e` fails, see `e2e-report`, kept 14 days, and a red annotation for the failed test.
6. Read `.github/workflows/pr-checks.yml`. See no secret, no `id-token` and no AWS action in any job.
7. Optional, on a throwaway branch: break one unit test and one `.tf` format. See a red annotation next to the test line in **Files changed**, and a `terraform` log that names the `.tf` file.

For later tickets:

- The check names are the job IDs `lint`, `typecheck`, `build`, `unit-tests`, `terraform` and `e2e`, with no `name:`. Ticket 03 must use these exact names.
- `.github/actions/setup-workspace` sets up pnpm, Node (with the pnpm cache) and `pnpm install --frozen-lockfile`. The deploy workflows can reuse it after `actions/checkout`.
- The `terraform` job uses `hashicorp/setup-terraform@v4` with Terraform 1.16.5 and `terraform_wrapper: false`. The deploy jobs can copy these settings.
- Action versions: `actions/checkout@v7`, `actions/setup-node@v7`, `pnpm/action-setup@v6`, `hashicorp/setup-terraform@v4`, `actions/upload-artifact@v7`.
- In CI, Playwright adds the `github` and `html` reporters. Local runs keep `list`.
- Vitest annotations use absolute paths. If they don't show next to the line in **Files changed**, try Vitest's `onWritePath` option.
