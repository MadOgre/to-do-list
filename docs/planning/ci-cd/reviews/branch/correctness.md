# Correctness review: ci-cd branch

Base: 38a6c8b. Scope: every changed file outside `docs/planning/`. Rulings in `docs/planning/ci-cd/rulings.md` were applied (07: a failed tag push isn't re-checked; 09: stray `prod-*` tags are ignored).

## Traced paths with no finding

- `decide-staging-deploy.ts`: a failed `git ls-remote` gives an empty `NEWEST_MASTER_COMMIT`, and `readVariable` throws. The run fails before AWS, and Promote reads that run as "failed". This is a safe result.
- Staging re-runs: a re-run of an old commit skips, and `deployedNothing` reads the latest attempt's jobs. The run keeps its place in the list, so Promote skips it and finds the newest real deploy.
- A failed Staging run whose deploy step shows "skipped" because an earlier step failed: `resultOf` returns "failed" from the run's conclusion before `deployedNothing` runs.
- `productionRunsCommit`: no valid Production Tag name matches `describedCommit`, because the name has no `-g<hex>` suffix and isn't pure hex. A `-dirty` value matches neither branch, so the result is "not running". This is correct.
- `nextProductionTag`: `decidePromote` filters tags by `productionTagName` first, so `Number(...)` never gets non-digits. The date is the UTC date of the decision.
- `byRelease`: numbers compare as numbers, and dates compare as ISO text. `-1`/`-10` ordering is correct.
- Promote outputs: `commit` is a SHA and `new_tag` has a fixed format, so `GITHUB_OUTPUT` can't be broken by input. `TAG_TEXT` reaches the shell only through `env`, so there is no expression injection.
- Guard: the tag that the workflow creates and `pnpm install` don't make `git status --porcelain` dirty (`node_modules`, `dist`, `.terraform/` and `function.zip` under `api/dist` are ignored). A Rollback to an older commit passes `merge-base --is-ancestor`.
- Deploy policy: every resource type in `infra/modules/app/` is covered. The Lambda role is `tdl-<env>-api-role`, so `iam:PassRole`/attach fall under `role/tdl-*`.
- `node <file>.ts` with top-level await: `infra/package.json` has `"type": "module"`, and Node is `^26.13`.

## Findings

### C1 (non-blocking): A queued Promote is cancelled silently by a later click

- Trigger: Promote run 1 is deploying. The developer clicks Run workflow again (run 2 is queued), then clicks once more (run 3).
- Place: `.github/workflows/promote.yml:24-26` (`concurrency: group: deploy-production, cancel-in-progress: false`).
- Wrong result: in a concurrency group, GitHub keeps at most one pending run. Run 3's arrival cancels run 2, with no message in the summary. If run 2 was a Rollback ("The tag below"), it never happens, and the developer can miss this. `cancel-in-progress: false` protects only the running job.
- Fix: say so in `docs/ci-cd.md` ("a second queued Promote replaces the first"). As an alternative, use a per-run group and serialize with a check in the decision step. The doc line is the plainest fix.

### C2 (non-blocking): Staging-run lookup reads only the first page of 100 runs

- Trigger: the 100 newest Staging deploy runs on `master` are all skipped, cancelled or running. An example is a long series of re-runs or cancelled pushes, with the last passed deploy older than those 100 runs.
- Place: `infra/deploy-decision/decide-promote.ts:75` (`per_page=100`, no pagination), then `deploy-decision.ts:122-123`.
- Wrong result: Promote refuses with "No Staging deploy has passed yet.", but a passed deploy exists. The refusal is wrong but safe.
- Fix: follow the `Link: rel="next"` header until a passed run is found, or change the message to "No passed Staging deploy in the newest 100 runs."

### C3 (non-blocking): "Production already runs" misses a commit described by a non-Production tag

- Trigger: Production's commit carries another tag, such as `v1.0` or a stray `prod-test` that is filtered out under ruling 09. `git describe --tags` in `bin/upload-frontend.sh:30` then writes that tag name to `/version.json`.
- Place: `infra/deploy-decision/deploy-decision.ts:78-84`. The version doesn't match `describedCommit`, and the tag lookup searches only the filtered `productionTags`.
- Wrong result: "Staging's commit" doesn't refuse, and the run deploys the commit that Production already runs again. "One release back" refuses with "has no Production Tag" when the commit has one. The deploy is harmless but redundant, and the Rollback refusal is misleading.
- Fix: in `bin/upload-frontend.sh`, use `git describe --tags --match 'prod-*' --always --dirty`, or resolve the version to a commit with all tags (`git rev-parse <version>^{commit}`) in `decide-promote.ts`.

## Index

C1 | non-blocking | .github/workflows/promote.yml:24 | third Promote click while one runs → queued second Promote cancelled silently
C2 | non-blocking | infra/deploy-decision/decide-promote.ts:75 | 100 newest Staging runs not passed → wrong "No Staging deploy has passed"
C3 | non-blocking | infra/deploy-decision/deploy-decision.ts:78 | Production commit described by non-prod tag → redeploy, misleading Rollback refusal
