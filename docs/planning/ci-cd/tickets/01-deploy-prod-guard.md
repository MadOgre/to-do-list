# 01 - The guard on `pnpm deploy:prod`

**Status:** done
**Blocked by:** None
**Model:** sonnet
**Skills:** `tdd` for the test-first loop at seam 2
**Pattern:** The guard itself: first of its kind, confirmed by the spec's Prior Art ("The guard on `pnpm deploy:prod` (seam 2): the first of its kind"). For the test file, `infra/tests/cloudfront-site-gate.test.ts`: copy its Vitest layout (`describe` and `it` names in plain words, one case for each scenario). Don't copy its Node `vm` sandbox: the guard test runs a command against a temporary git repo.

## What to build

`pnpm deploy:prod` checks the working folder before it builds anything. The guard first runs `git fetch origin master`. The guard then refuses in three cases: the working folder has uncommitted changes or untracked files, the commit isn't part of `origin/master`, or the fetch fails. Each refusal prints its message, exits with an error, and changes nothing in AWS. A clean commit that is part of `origin/master` deploys as today.

- "Part of `origin/master`" means the commit is the tip of `origin/master` or an older commit in its history. So a checkout of an older Production Tag passes.
- Files that git ignores, such as `.env`, `node_modules` and `dist`, don't count as untracked files.
- `pnpm deploy:staging` gets no guard.
- The guard and its test go in a workspace package that has a `test` script, so the `unit-tests` check runs them later. The builder picks the package.
- The local development doc says what the guard refuses, and why.

## Seam under test

Seam 2: the `deploy:prod` guard, run as a command against a temporary git repo with a local "origin". The test checks the exit code and the message. The guard command is the highest seam that stops before AWS.

## Do not

- Don't add a second guard anywhere else. The Promote workflow runs the same script, and the guard inside the script is the only guard.
- Don't fake git. The test uses a real temporary repo, so it tests the real git checks.
- Keep invariant 1: `pnpm deploy:staging` and `pnpm deploy:prod` keep working from the laptop, as an emergency path when GitHub is down.
- Keep invariant 6: `pnpm dev`, `pnpm test:e2e`, `pnpm verify` and the root `.env` work as before.

## Testing acceptance criteria

### Rules 17 to 19: other branches and the laptop

- [x] **A clean laptop deploy**: given On the laptop, `master` at `c3c3c3c` matches `origin/master`, with no changes. `pnpm deploy:prod`; then The deploy runs as today.
  Test: `infra/tests/deploy-prod-guard.test.ts::the guard on pnpm deploy:prod passes on a clean master that matches origin/master`
- [x] **Uncommitted changes**: given `api/src/index.ts` has an unsaved edit in git. `pnpm deploy:prod`; then Refused before the build: "deploy:prod refused: the working folder has uncommitted changes." Nothing in AWS changes.
  Test: `infra/tests/deploy-prod-guard.test.ts::the guard on pnpm deploy:prod refuses when a tracked file has uncommitted changes`
- [x] **An untracked file**: given A new file `api/src/new-route.ts`, never added to git. `pnpm deploy:prod`; then Refused, with the same message. The build would bundle the file, so the file counts as a change.
  Test: `infra/tests/deploy-prod-guard.test.ts::the guard on pnpm deploy:prod refuses when a file is untracked`
- [x] **An unpushed commit**: given Local `master` has `e5e5e5e`, which isn't on `origin/master` yet; then Refused: "deploy:prod refused: e5e5e5e isn't part of origin/master. Push it through a PR first."
  Test: `infra/tests/deploy-prod-guard.test.ts::the guard on pnpm deploy:prod refuses a commit that isn't on origin/master yet`
- [x] **A Production Tag on the laptop**: given `git checkout prod-2026-12-01-1`, then `pnpm deploy:prod`; then The deploy runs: the tag's commit is part of `origin/master`.
  Test: `infra/tests/deploy-prod-guard.test.ts::the guard on pnpm deploy:prod passes on a Production Tag that is an older commit of origin/master`
- [x] **No network**: given `git fetch origin master` fails; then Refused: "deploy:prod refused: can't fetch origin/master."
  Test: `infra/tests/deploy-prod-guard.test.ts::the guard on pnpm deploy:prod refuses when origin/master can't be fetched`
- [x] **Staging from a branch**: given On `feature/x`, with uncommitted changes. `pnpm deploy:staging`; then The deploy runs, with no guard, as today. The next merge to `master` replaces it on Staging.
  Test: `infra/tests/deploy-prod-guard.test.ts::the scripts in package.json has no guard in deploy:staging`

At seam 2, "The deploy runs" means that the guard passes with exit code 0. "Staging from a branch" comes from the `deploy:staging` script line, which has no guard (rule 19).

## Acceptance criteria

- [x] An ignored file, such as `.env`, doesn't make the guard refuse.
  Test: `infra/tests/deploy-prod-guard.test.ts::the guard on pnpm deploy:prod passes when the only extra files are ignored by git`
- [x] `pnpm deploy:prod` runs the guard before `pnpm build`.
  Test: `infra/tests/deploy-prod-guard.test.ts::the scripts in package.json runs the guard before the build in deploy:prod`
- [x] The commit checks of the project's verification doc pass.
- [x] The structure doc lists each new file.

## Notes

Base: 510268bca4e0c7d95456776e8f439f34fb4d1a18

Review: the Standards and Spec reviewers reported no findings (`reviews/01/`). Blocking fixed: 0. Accepted: 0. Deferred: 0.

For later tickets:

- The guard is `bin/guard-deploy-prod.sh`. `deploy:prod` in `package.json` runs the guard before `pnpm build`. `deploy:staging` has no guard.
- The guard's test is `infra/tests/deploy-prod-guard.test.ts`, in `@to-do-list/infra`. The test runs the real script against a temporary git repo.
- The guard uses `git merge-base --is-ancestor`, so it needs the history. A workflow that runs `pnpm deploy:prod` must check out with `fetch-depth: 0`. Otherwise the guard can refuse a good commit.
- The Promote workflow runs `pnpm deploy:prod` unchanged. Don't add a second guard.
