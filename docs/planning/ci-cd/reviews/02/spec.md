# Spec review: ticket 02, the PR Checks workflow

Diff: commit 0301c77 (one commit), branch base 38a6c8b. Rulings: none.

## Findings

None.

## Checked, no finding

- Rule 1: `.github/workflows/pr-checks.yml:35-37` triggers on `pull_request` into `master` only. The six job ids match the ticket's exact names. Draft PRs run with the default trigger types.
- Rule 2: `concurrency` groups by PR number with `cancel-in-progress: true` (`pr-checks.yml:40-42`).
- Commands: each job runs the root script that the ticket names. The root `test` script is `pnpm -r test`. pnpm passes the arguments after `test` to each package's `vitest run`, as the existing `test:verbose` script already does. So Vitest gets both `verbose` and `github-actions`.
- `terraform` job: `fetch-depth: 0`, `git branch master origin/master`, no path filter. `scripts/check-infra.js` uses only Node built-ins, so the job needs no `pnpm install`.
- `e2e` job: copies `.env.example` to `.env`, then runs `bin/setup-local-deps.sh`. The upload runs only when the test step fails (`pr-checks.yml:114`). It uses the name `e2e-report` and keeps the artifact for 14 days. The webServer env overrides `.env`, so the run uses `tdl-e2e-todos` and `DATABASE=local`. No job has a secret, an AWS step or `id-token`.
- Builder's Discretion: the file name, major-version action tags (GitHub, pnpm and HashiCorp only), `contents: read`, 15-minute timeouts, and Node and pnpm from the root `package.json`.
- Invariant 6: the local Playwright reporter stays `"list"` when `CI` is unset (`e2e/playwright.config.ts:13`). Local `pnpm test` doesn't change. Retries stay at 0.
- Docs: `docs/ci-cd.md` is new. The verification doc and the local development doc change only the lines that the ticket touches. The structure doc lists all three new files.

## Notes (no finding)

- The spec says "The e2e run adds Playwright's `github` reporter in CI only" (SPEC.md:237). The diff also adds the `html` reporter in CI (`e2e/playwright.config.ts:13`). Rule 6 needs this reporter, because the artifact must hold "the HTML report", so this is not scope creep.
- Nothing ticks a box under "Testing acceptance criteria" yet. The ticket has no automated test to open, and the diff adds no check for rules 4 to 7. That check belongs to the ticket's closing manual check, so this review does not report it as missing.
- This review could not confirm two things without running them: that Terraform 1.16.5 matches the developer's laptop, and that the commit checks pass.
