# 05 - A re-run of an old Staging deploy skips

**Status:** done
**Blocked by:** 04
**Model:** opus
**Skills:** `codebase-design` for the deploy decision module's interface; `tdd` for the test-first loop at seam 1
**Pattern:** The deploy decision module (seam 1): first of its kind, confirmed by the spec's Prior Art ("The deploy decision module (seam 1): the first of its kind"). For the test file, `infra/tests/cloudfront-site-gate.test.ts`: copy its Vitest layout (`describe` and `it` names in plain words, one case for each scenario). Don't copy its Node `vm` sandbox: the module's tests call its exported functions.

## What to build

A **Re-run jobs** click on an old Staging deploy never puts Staging behind `master`. When a Staging deploy starts, it compares its commit with the newest `origin/master`. If the commit isn't the newest `master`, the run deploys nothing, passes, and its summary names the newer `master` commit. A re-run of the newest commit deploys as usual.

- This ticket creates the deploy decision module. The module decides, before AWS, what a deploy run deploys. The module takes facts and returns a result as literal values: a commit and a tag, a skip, or a refusal message. Later Promote work adds its choices to the same module, so design the interface for the facts that the spec's Testing Decisions list.
- The module and its tests go in a workspace package that has a `test` script, so the `unit-tests` check runs them. The builder picks the package.
- The Staging workflow reads the newest `origin/master` and calls the module before AWS. How the workflow reads it is the builder's choice.

## Seam under test

Seam 1: the deploy decision module, driven through its exported functions. A test gives the module fake facts, such as the newest `master` commit and the run's commit, and checks the result as literal values. No test can run a GitHub workflow locally, and the module is the highest seam that a test can drive.

## Do not

- Don't make the skip a failure. A skipped run passes.
- Don't let the module reach GitHub, AWS or the network. The workflow gathers the facts and passes them in.
- Keep invariant 2: `/version.json` holds the `git describe` value of the deployed code.

## Testing acceptance criteria

### Rule 21: a re-run of an old Staging deploy

- [x] **Re-run of an old run**: given `master` is `d4d4d4d`. You re-run the failed Staging deploy for `c3c3c3c`; then The run passes with nothing deployed. Its summary says: "Skipped: master is now d4d4d4d, and its own deploy covers c3c3c3c."
  Test: `infra/tests/deploy-decision.test.ts::the Staging deploy's decision skips a re-run of an old Staging deploy and names the newer master commit`
- [x] **Re-run of the newest run**: given `master` is `c3c3c3c`. You re-run its failed Staging deploy; then The run deploys `c3c3c3c`.
  Test: `infra/tests/deploy-decision.test.ts::the Staging deploy's decision deploys a re-run of the newest master commit`

## Acceptance criteria

- [x] The skip happens before the job signs in to AWS.
- [x] `pnpm test` from the repo root runs the module's tests.
- [x] The commit checks of the project's verification doc pass.
- [x] The structure doc lists each new file.

## Notes

Base: ac87251c4c57d64d641c350ebc5708799f7000ce

Review (`reviews/05/`): the Spec reviewer reported no findings. The Standards reviewer reported two `judgment` findings. Blocking fixed: 0. Deferred: 0.

- Non-blocking S1: the comment at `deploy-staging.yml:31` cites "rule 21" with no explanation, and gives reasoning in a config comment.
- Non-blocking S2: the `commit` field on the deploy result is unused, and the name `DeployDecision` reads as the whole decision. Ticket 06 extends the types and can rename them.

Manual check (closing check), after the Staging setup of ticket 04:

1. Let two merges deploy, so that `master` moves past an older commit.
2. Open the older commit's "Deploy Staging" run, and click **Re-run jobs**. See the run pass with no AWS step, and the summary "Skipped: master is now <newer>, and its own deploy covers <older>."
3. Re-run the newest commit's run. See the run deploy as usual.

For later tickets:

- The deploy decision module is `infra/deploy-decision/deploy-decision.ts`, with `decideStagingDeploy({ commit, newestMasterCommit })`. It returns `{ outcome: "deploy", commit }` or `{ outcome: "skip", summary }`. The result types aren't exported yet. Add Promote's function and a refusal type next to it, and add a tag field when Promote needs it.
- The module compares full commits and shortens them to seven characters only in the summary.
- The workflow step `id: decision` runs `infra/deploy-decision/decide-staging-deploy.ts` with Node 26, which runs `.ts` as it is. The script reads `COMMIT` and `NEWEST_MASTER_COMMIT`, writes `outcome` to `$GITHUB_OUTPUT`, and writes a skip to `$GITHUB_STEP_SUMMARY`. The AWS steps check `if: steps.decision.outputs.outcome == 'deploy'`. Promote can copy the pattern, and a refusal can exit non-zero.
- The step reads the newest `master` with `git ls-remote origin refs/heads/master`.
- `infra/tsconfig.json` includes `deploy-decision`.
