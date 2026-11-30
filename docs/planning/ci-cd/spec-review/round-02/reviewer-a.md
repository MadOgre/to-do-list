# Spec review: reviewer a

## Paraphrase

I would build three workflows. `pr-checks.yml` runs six parallel jobs (lint, typecheck, build, unit-tests, terraform, e2e) on each PR into `master`. A new push cancels the old runs. A JSON ruleset file, with a doc giving the `gh api` command, requires a PR, the six checks, an up-to-date branch and merge commits only, with no bypass.

`deploy-staging.yml` runs on each push to `master`. It runs `pnpm deploy:staging` with `-auto-approve` and `TF_INPUT=0`. One deploy runs at a time, and a waiting one is replaced by a newer one. If the job's commit is not the tip of `origin/master`, it deploys nothing and passes.

`promote.yml` is a manual workflow with a choice ("Staging's commit", "One release back", "The tag below") and a text field. A decision module (seam 1) resolves a commit and a tag, or refuses. The job builds, creates the next `prod-<UTC date>-<n>` tag locally for a new-commit Promote, runs `pnpm deploy:prod`, then pushes the tag. `pnpm deploy:prod` gets a guard (seam 2): clean tree with no untracked, non-ignored files, the commit is in `origin/master`, and `git fetch origin master` succeeds. `infra/account/` gets an OIDC provider and two roles. A `docs/ci-cd.md` holds the setup.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-3 | All green | The PR can merge, with a merge commit. |
| 1-3 | One red check | The merge is blocked. |
| 1-3 | A check still runs | The merge is blocked until `e2e` finishes and passes. |
| 1-3 | A new push while the checks run | The runs for `b2b2b2b` are cancelled, six new checks start for `c3c3c3c`, and merge needs those six to pass. |
| 1-3 | Behind `master` | The merge is blocked until the branch is updated. The six checks then run again. |
| 1-3 | Admin, red check | The merge is blocked, because there is no bypass. |
| 1-3 | Direct push | GitHub rejects the push (a PR is required). |
| 4-7 | No infra change | `terraform` passes and prints "No changes in infra/: the Terraform checks are skipped." |
| 4-7 | Badly formatted infra | `terraform` fails (fmt -check exits 1). |
| 4-7 | A failing unit test | A failing `unit-tests` check, with an annotation on the test (see F3). |
| 4-7 | A failing e2e test | A failing `e2e` check, an annotation, and the artifact `e2e-report` kept 14 days. |
| 4-7 | All e2e tests pass | A green `e2e`, with no artifact. |
| 4-7 | No AWS in e2e | No AWS login step. DynamoDB Local and `tdl-e2e-todos` only. |
| 8-10 | A merge | One Staging deploy for `c3c3c3c`, with no prompt. |
| 8-10 | Two merges close together | `c3c3c3c` waits, then deploys after `b2b2b2b` ends. |
| 8-10 | Three merges close together | `c3c3c3c` is cancelled, and `d4d4d4d` waits and deploys after `b2b2b2b`. |
| 8-10 | `terraform apply` fails | The run is red, and GitHub emails. No upload and no rollback. |
| 8-10 | The upload fails | The run is red. Infra is applied, and the site has old files. |
| 8-10 | Fix after a failure | The re-run uses the old commit. If `c3c3c3c` is still the tip, it deploys. Otherwise rule 21 applies. |
| 11 | The normal case | Deploy `c3c3c3c` and create `prod-<today UTC>-<n>`. |
| 11 | A newer Staging deploy still runs | Deploy `c3c3c3c`. |
| 11 | The newest Staging deploy failed | Refused before AWS. The spec doesn't say the text (F1). |
| 11 | No Staging deploy ever passed | Refused before AWS. The spec doesn't say the text (F1). |
| 11 | Production already runs that commit | Refused before AWS. The spec doesn't say the text (F1). |
| 11 | Promote after a Rollback | Deploy `d4d4d4d`, with no new tag. `prod-2026-12-03-2` stays. |
| 12/20 | One back | Deploy the commit of the tag before `prod-2026-12-03-1` (`prod-2026-12-02-1`), with no tag. |
| 12/20 | Two back | Deploy `prod-2026-12-01-1`'s commit. |
| 12/20 | No earlier tag | Refused. The text is missing (F1). |
| 12/20 | Production runs an untagged commit | Refused. The text is missing (F1). |
| 12/20 | `/version.json` can't be read | "One release back" is refused. The text is missing (F1). |
| 12/20 | A tag in the field | Deploy that tag's commit, with no new tag. |
| 12/20 | An unknown tag | Refused. The text is missing (F1). |
| 12/20 | An empty field | Refused. The text is missing (F1). |
| 12/20 | Text with another choice | Refused. The text is missing (F1). |
| 13-16 | A successful Promote | Tag `prod-2026-12-03-1`, pushed after the deploy passes. |
| 13-16 | The second Promote of a day | Tag `prod-2026-12-03-2`. |
| 13-16 | The day changes | Tag `prod-2026-12-04-1` (UTC date). |
| 13-16 | A failed Promote | A red run, and no tag is pushed. |
| 13-16 | The tag push fails | A red run. The summary says Production runs the commit with no pushed tag, and gives the `git tag` and `git push` commands. |
| 13-16 | A Rollback | Deploy that tag's commit, with no new tag. |
| 13-16 | A second click while a deploy runs | The Rollback waits until the Promote ends. |
| 13-16 | A third click while one waits | The waiting Rollback is cancelled, and the new Promote waits. |
| 17-19 | The button from a branch | The run fails before AWS, at the `production` environment's branch rule. |
| 17-19 | A clean laptop deploy | The guard passes, and the deploy goes on. |
| 17-19 | Uncommitted changes | The guard refuses and names the reason. The text is missing (F1). |
| 17-19 | An untracked file | Refused, same as above. |
| 17-19 | An unpushed commit | Refused, because the commit is not in `origin/master`. |
| 17-19 | A Production Tag on the laptop | The guard passes, if the tag's commit is in `origin/master`. |
| 17-19 | No network | Refused, because the fetch failed. |
| 17-19 | Staging from a branch | It deploys, with no guard. |
| 21 | Re-run of an old run | Deploys nothing and passes. The summary names `d4d4d4d`. |
| 21 | Re-run of the newest run | Deploys `c3c3c3c` as normal. |

## Findings

### F1 - Blocker - Refusal messages are "the literal text in a Then cell", but the Then cells are empty

- **Where:** Refusals, first bullet. All scenario tables of rules 11, 12/20 and 17 to 19.
- **Problem:** The spec says each refusal message is the literal text in a scenario table's Then cell. Every Then cell is empty. No refusal text is defined anywhere: not for the five rule 11 and rule 20 refusals, not for the "One release back" refusals, and not for the guard's reasons in rule 18. The same is true of the skip summary (rule 21) and the "check skipped" note in the summary.
- **Why it matters:** Seams 1 and 2 check "literal values" (the message text and the exit code). Two builders will write different texts, and no test can pin them. Also, if the cells were filled in later, the spec could not be checked now.

### F2 - Major - "Last successful Staging deploy" is not defined for skipped, re-run and out-of-order runs

- **Where:** Rule 11, Rule 21, Refusals.
- **Problem:** A rule 21 skip ends as a green run, but rule 11 says it must not count. The spec doesn't say how Promote tells a skip from a real deploy through the API (summary text, a step outcome or a marker). "Last" is not defined: by commit order, by run start time or by the time of the last attempt. A re-run of an old failed run that later passes (or skips) can be newer in time than a run for a newer commit. "The newest finished Staging deploy" has the same ambiguity. The spec also doesn't say if a re-run attempt counts as the run's result.
- **Why it matters:** Builders will pick different orderings and different skip detection. Promote then picks different commits in the re-run cases.

### F3 - Major - `unit-tests` command and reporters contradict, and annotations may not appear

- **Where:** Implementation Decisions, The PR Checks. Rule 5.
- **Problem:** The spec says `unit-tests` runs `pnpm test`, and also that it uses Vitest's `verbose` reporter. In the root `package.json`, `pnpm test` is `pnpm -r test`, and the verbose run is the separate `test:verbose`. No package config sets a reporter. The spec doesn't say which script the job runs. It says Vitest adds `github-actions` by itself, but a reporter chosen on the command line (as `test:verbose` does) normally replaces the default reporter list. The annotations of rule 5 may then be missing.
- **Why it matters:** One builder runs `pnpm test` and has annotations but no per-test log. Another runs `pnpm test:verbose` and may lose the annotations. A check that rule 5 holds is not assigned to any seam.

### F4 - Major - How "Production already runs that commit" and "untagged commit" are read from `/version.json`

- **Where:** Rules 11, 12 and 20. Table of rules 12 and 20.
- **Problem:** The spec doesn't give the grammar of `/version.json` values: Production Tag, tag with distance and short SHA, bare SHA, and any `-dirty` suffix from a laptop deploy. For rule 11, the module must compare Staging's commit with what Production runs. If the value is a tag, the module must turn it into a commit. If the value is `tag-N-gSHA` or a bare SHA, it must compare an abbreviated SHA with a full one. The spec doesn't say how. It also doesn't say whether the value has the wrong form (for example, `prod-...-dirty`) for "Staging's commit" and "The tag below".
- **Why it matters:** Builders will decide differently whether a laptop-deployed commit blocks Promote as "already runs". The fake facts of seam 1 also have no stated shape.

### F5 - Major - Tag numbering and the tag race are not defined

- **Where:** Rule 15, "The Production Tag".
- **Problem:** "The number counts the Promotes of that day" doesn't say what is counted: pushed tags with that UTC date, or successful runs. A failed Promote pushes no tag, and a failed tag push leaves Production on a local-only tag. The spec doesn't say which number the next Promote uses in that case. If the earlier local tag was never pushed, the next one may repeat the same name for a different commit, and `/version.json` of that failed push may show a tag that doesn't exist on GitHub. The run must also fetch the existing tags before it counts, and the spec says only `fetch-depth: 0`.
- **Why it matters:** Builders will number differently after a failed run. The same name could then point to two commits.

### F6 - Major - What a Promote of an already-tagged commit does when the tag is not the same Promote's

- **Where:** Rule 11 (last sentence), Rule 15, Rule 16.
- **Problem:** The spec says that Promote of a commit that has a Production Tag creates no new tag. It doesn't say what `/version.json` shows. The build has no new tag to describe, so the value is the existing tag. It doesn't say whether the summary shows that tag. It also doesn't say what "Production already runs that commit" compares when the tag is on the commit but `/version.json` shows a different tag.
- **Why it matters:** Two builders will decide differently on the summary content and the comparison. This matters for the Rollback and Promote cases listed in the table (round 6).

## Notes

I checked `scripts/check-infra.js`. It prints the rule 4 text, and its `init` uses `-backend=false`, so it needs no AWS login. Those statements hold.
