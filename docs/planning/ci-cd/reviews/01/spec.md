# Spec review: ticket 01, the guard on `pnpm deploy:prod`

Base: 38a6c8b. Commit: f8956da. Rulings: none.

## Result

No findings. The diff meets the ticket.

## What was checked

- `bin/guard-deploy-prod.sh` runs `git fetch origin master` first. It then refuses on `git status --porcelain` output, which includes untracked files and leaves out ignored files. It also refuses when `git merge-base --is-ancestor HEAD origin/master` fails. The three messages match the spec's literal text. Each refusal exits with code 1 before `pnpm build`.
- `package.json:22`: `deploy:prod` starts with `bin/guard-deploy-prod.sh &&`. `deploy:staging` is unchanged (rule 19, invariant 1).
- There is no second guard (the "Do not" list is met). Git is not faked: the test uses a real bare origin and a real clone (seam 2, as agreed; no seam drift).
- The package is `@to-do-list/infra`, which has `"test": "vitest run"`.
- `docs/local-development.md` gives each refusal and the reason. `docs/structure.md` lists both new files.

## Scenario tests

I opened each test that a `Test:` line names.

- Clean master, Production Tag and ignored files: each sets up the Given and checks exit code 0, which the ticket defines as "the deploy runs" at seam 2.
- Uncommitted change (`api/src/index.ts`), untracked file (`api/src/new-route.ts`) and no fetch: each checks exit code 1 and the literal message.
- Unpushed commit: the expected id comes from `git rev-parse --short HEAD`, which is also what the script uses. The id can't be a literal, because the test creates a new commit each run. The rest of the message is literal, and a full SHA would fail `toContain`. This test is not tautological.
- Staging from a branch: the test checks only that `deploy:staging` doesn't contain "guard". The ticket's note puts this criterion on the script line, so the test meets it. A literal match of the unchanged script line would also check "as today".

## Observation (not a spec finding)

`infra/CLAUDE.md` still says that the package runs only the CloudFront Function's test. The ticket doesn't ask for this file to change.
