# 02 - The PR Checks workflow

**Status:** todo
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

- [ ] **No infra change**: given PR #14 changes only `frontend/src/` and `docs/`; then `terraform` passes. Its log says "No changes in infra/: the Terraform checks are skipped."
- [ ] **Badly formatted infra**: given PR #14 changes `infra/modules/app/site.tf`, and the file fails `terraform fmt -check`; then `terraform` fails. Its log names `infra/modules/app/site.tf`.
- [ ] **A failing unit test**: given `api/tests/todos.test.ts` line 40 expects `404`, and gets `500`; then `unit-tests` fails. A red annotation names the test, and shows next to line 40 in **Files changed**. The log lists every test, with the passed ones too.
- [ ] **A failing e2e test**: given The e2e test "creates a Todo" fails; then `e2e` fails, with a red annotation for "creates a Todo". The run's page has an artifact `e2e-report`, with the HTML report, the trace and the screenshot. GitHub keeps the artifact for 14 days.
- [ ] **All e2e tests pass**: given All e2e tests pass; then `e2e` passes. The run's page has no artifact.
- [ ] **No AWS in e2e**: given Any run of `e2e`; then The job has no AWS role and no AWS keys. The tests use DynamoDB Local on port 8000 and the table `tdl-e2e-todos`.

## Acceptance criteria

- [ ] Rule 1: each PR into `master` starts the six checks, with these exact names. A new push starts all six again.
- [ ] Rule 2: a new push cancels the PR's checks that still run.
- [ ] Draft PRs run the checks the same way. A PR into another branch starts no checks.
- [ ] Local `pnpm test` and `pnpm test:e2e` print the same output as before.
- [ ] The commit checks of the project's verification doc pass.
- [ ] The structure doc lists each new file.

## Notes

(Empty. `/forge:implement` adds notes here.)
