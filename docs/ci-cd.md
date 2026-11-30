# CI/CD

How the GitHub Actions workflows in `.github/workflows/` work. Today there is one workflow: the PR Checks.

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
