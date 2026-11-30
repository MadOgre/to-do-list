# Spec review: ticket 05, a re-run of an old Staging deploy skips

Commit reviewed: 6c95566. Base: 38a6c8b. Rulings checked: none apply to ticket 05.

## Findings

None.

## What I checked

- **Rule 21, "Re-run of an old run"**: `infra/tests/deploy-decision.test.ts:6` calls `decideStagingDeploy` (seam 1) with `commit: "c3c3c3c"` and `newestMasterCommit: "d4d4d4d"`. It checks the whole result against the literal summary "Skipped: master is now d4d4d4d, and its own deploy covers c3c3c3c." The criterion is met, and the test is not tautological.
- **Rule 21, "Re-run of the newest run"**: `infra/tests/deploy-decision.test.ts:27` checks `{ outcome: "deploy", commit: "c3c3c3c" }` as literals. The criterion is met.
- The extra test at `:15` (full 40-character SHAs give 7-character names) is in scope. The workflow passes full SHAs from `github.sha` and `git ls-remote`, so the summary needs this test to match the spec's text.
- **Skip before AWS**: `.github/workflows/deploy-staging.yml:32-51`. The decision step runs before `configure-aws-credentials`, and every later step has `if: steps.decision.outputs.outcome == 'deploy'`. A skip exits 0, so the run passes. The summary goes to `GITHUB_STEP_SUMMARY`.
- **Fail-safe**: if `git ls-remote` returns nothing, `readVariable` throws, and the run fails red. It never deploys silently.
- **No network in the module**: `infra/deploy-decision/deploy-decision.ts` is a pure function. The workflow gathers the facts.
- **`pnpm test` runs the tests**: `@to-do-list/infra` has `test: vitest run`, and `tsconfig.json` now includes `deploy-decision`. `.nvmrc` is Node 26, so `node *.ts` runs without a flag.
- **Invariant 2**: the deploy path (`pnpm deploy:staging`, `fetch-depth: 0`) did not change.
- **Structure doc**: lists `deploy-decision/`, both module files and the test file.
- **Interface for later Promote work**: the module exports one function for each decision, and each function has its own facts type. Promote can add its own function next to it. I accept this as the builder's design choice.
