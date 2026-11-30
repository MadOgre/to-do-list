# Spec review: prod-environment

## Round 1

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 64,152 tokens (a 35,873, b 28,279)
- **Q1:** the developer confirmed reviewer A's paraphrase.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| a-F1, b-F1: where `DATABASE` becomes a table name, and whether `TODOS_TABLE` must still be set | Blocker | Fix | Rule 12 says a missing `TODOS_TABLE` causes no error with `staging` or `prod`. Source: `decisions.md`, "The AWS table comes from `DATABASE`" ("ignore `TODOS_TABLE`"). Seam 1 says the builder names the exported functions. The place of the mapping is builder's discretion. |
| a-F6, b-F1: rule 13 has no test at seam 1 | Major | Fix | Rule 13 says that with no `DATABASE`, the table is `TODOS_TABLE`. Seam 1 tests a case with no `DATABASE`. Source: `decisions.md`, "The AWS table comes from `DATABASE`" ("The deployed Lambda doesn't change"). |
| a-F3, b-F7: the CloudFront Function's store association when the store doesn't exist | Major | Fix | Implementation Decisions say the function has no store association then, and its code needs no change. Source: `decisions.md`, "The KeyValueStore only where the password check is on" ("One switch controls the check and the store together"), and `api/cloudfront-function/viewer-request.js`, which reads the store only inside `hasStagingPassword`. |
| a-F3, b-F7: the value of `password_store_arn` for Production (`null` or empty), and the `moved` block's address | Major | Contest, as builder's discretion | `decisions.md` says only "with no value for Production". No consumer reads the output in Production. "Everything else, the builder decides alone." |
| a-F2, b-F2, Open Question 2: `pnpm invoke` with `DATABASE` | Major | Ask | Q3: `pnpm invoke` accepts only `DATABASE=local`. New rule 17, recorded in `decisions.md`. |
| a-F4, b-F3, Open Question 1: invariant 2 contradicts rule 6 | Major | Ask | Q2: answer A. Invariant 2 rewritten in the spec and in `decisions.md`. |
| b-F4, Open Question 3: the glossary term Version and `/version.json` | Major | Ask | Q4: answer A. One line under **Version**, in the spec and in `decisions.md`. Open Question 3 removed. |
| a-F5, b-F5: the upload script with no argument or extra arguments, and a failed `git describe` | Major | Ask | Q5: answer A. Rules 7 and 8 extended, recorded in `decisions.md`. |
| a-F5: the content type of `/version.json` | Major | Contest, as builder's discretion | No rule in the spec. "Everything else, the builder decides alone." |
| a-F5: the order of the `/version.json` upload and the invalidation | Major | Contest | Builder's Discretion, "Where `/version.json` comes from": the script writes the file before the sync, so the file goes up with `index.html`, before the invalidation. |
| a-F5: a `-dirty` deploy has no guard | Major | Contest | Rule 8 shows `-dirty` as a valid value, and rule 2 and Deferred say `pnpm deploy:prod` has no guard. |
| a-F6, b-F6: the stream and the order of the startup warnings | Major | Contest, as builder's discretion | The look of the output has no rule in the spec. "Everything else, the builder decides alone." |
| b-F6: the Production warning when the developer isn't signed in | Major | Contest | Rule 10 says the dev server prints the line "at each startup", with no condition on the login. |
| a-F6: the startup warning can't be tested at seam 1 | Major | Contest | Testing Decisions put rule 10 at seam 2, manual check step 7. Seam 1 lists rules 9, 11, 12 and 13 only. |
| a-F7: the steps to delete Production (revert afterward, point-in-time recovery, partial state) | Major | Contest, as builder's discretion | Rule 16 gives the steps from `decisions.md`. The rest of the docs' wording has no rule. "Everything else, the builder decides alone." |

## Round 2

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 65,574 tokens (a 31,340, b 34,234)

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| a-F1, b-F4: a missing `TODOS_TABLE` with no `DATABASE` or with `local` (a round 1 fix, raised again, so reopened) | Blocker | Fix | Rule 13 says that a missing `TODOS_TABLE` still stops the API with `TODOS_TABLE environment variable must be set`. Source: `api/src/resources/todos/todos-repository.ts`, and `decisions.md`, "The AWS table comes from `DATABASE`" ("`TODOS_TABLE` applies only to `DATABASE=local`, as today"). |
| a-F1, b-F4: where the table choice lives | Blocker | Contest, as builder's discretion | Testing Decisions, seam 1: "exported functions that the builder names". "Everything else, the builder decides alone." |
| b-F1: the `moved` block makes Staging's plan list a move, not "No changes" | Major | Ask | Q1: answer A. Invariant 1 accepts the store's move as the only entry in Staging's plan. Recorded in the spec, in `decisions.md` and in manual check step 6. |
| a-F8: the steps to delete Production fail at the non-empty site bucket | Major | Ask | Q2: answer A. Rule 16 adds a step that empties the site bucket before `terraform destroy`. Recorded in the spec and in `decisions.md`. |
| a-F6: `pnpm deploy:prod` when the apply fails or the developer declines | Major | Fix | Rule 1 says each step runs only when the step before it succeeds. Source: `deploy:staging` in the root `package.json`, which chains the steps with `&&`. |
| a-F3: `pnpm db:reset` and `pnpm seed:staging` with the new `TODOS_TABLE` rules | Major | Fix | Invariant 4 says `pnpm db:reset` always uses DynamoDB Local and `TODOS_TABLE`. Source: `api/dev/reset-local-db.ts` ("whatever DATABASE says"). |
| a-F2, b-F2: the error text of `pnpm invoke` | Major | Contest, as builder's discretion | Rule 17 says only "stops with an error". "Everything else, the builder decides alone." |
| a-F2, b-F2: `invoke.ts` has no exported function for seam 1 | Major | Contest | Testing Decisions, seam 1: "exported functions that the builder names". |
| a-F2: `pnpm invoke` with `DATABASE=local` still needs `TODOS_TABLE` | Major | Contest | Rule 12: "`TODOS_TABLE` applies only to `DATABASE=local`, as today", and rule 13. |
| a-F4, b-F3: the stream, the order and the seam of the startup warning | Major | Contest | On the settled list since round 1. |
| a-F4, b-F3: "at each startup" and nodemon's restarts | Major | Contest | A restart starts the dev server again, so rule 10's "at each startup" covers it. |
| b-F3: `usesAws` isn't exported | Major | Contest | Testing Decisions, seam 1: "exported functions that the builder names". |
| a-F5: the content type of `/version.json` | Major | Contest | On the settled list since round 1. |
| a-F5: when the `git describe` check runs, and `--dirty` with untracked files | Major | Contest | Rule 8: the script stops "before it uploads anything". Reading the Terraform outputs isn't an upload. `--dirty` is Git's own definition. |
| b-F5: the argument check before the Terraform outputs | Major | Contest | Rule 7: with a wrong argument, the script prints the usage line and exits with code 1. A Terraform error first would break rule 7. |
| b-F5: the folder of `git describe`, and the file in `frontend/dist` | Major | Contest, as builder's discretion | Builder's Discretion, "Where `/version.json` comes from". "Everything else, the builder decides alone." |
| a-F7: the output's value and the `moved` address | Major | Contest | On the settled list since round 1. |
| a-F8: where to set the variable, and whether to revert it | Major | Contest | On the settled list since round 1 (a-F7). |

## Round 3

- **Clean:** yes
- **Reviewers:** a ran, b ran. Reviewer a couldn't write its file, so the author saved its report unchanged.
- **Cost:** 65,068 tokens (a 32,054, b 33,014)

The two paraphrases agree. Every finding is on the settled list, or the spec already answers the finding.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| a-F1, b-F3: where the table choice lives | Major | Contest | On the settled list since round 2. |
| a-F1, b-F3: the API code with `DATABASE=staging`, `prod` or an unknown value in the Lambda | Major | Contest | Rule 13: the Lambda gets no `DATABASE`. Rules 11 and 17: the local tools refuse an unknown value. Rule 12 applies to the same code wherever `DATABASE` is `staging` or `prod`. |
| a-F2, b-F1: rule 17 has no exported function for seam 1 | Major | Contest | On the settled list since round 2. |
| a-F2, b-F2: the error text of `pnpm invoke` | Major | Contest | On the settled list since round 2. |
| a-F2: how `pnpm invoke` reads `.env`, and the check before the bundle import | Major | Contest | `invoke` in `api/package.json` runs `node --env-file=../.env`. Rule 17: the check stops `pnpm invoke` "before it runs the function". The bundle's import sends no request to AWS. |
| b-F2: the check before the sample event is read, and `TODOS_TABLE` with `local` | Major | Contest, as builder's discretion | The order has no rule: "Everything else, the builder decides alone." Rule 13 covers a missing `TODOS_TABLE` with `local`. |
| b-F4: the stream, the order and the signed-out case of the startup warning | Major | Contest | On the settled list since rounds 1 and 2. |
| b-F5: the content type, and the order of `git describe` | Major | Contest | On the settled list since rounds 1 and 2. |
| b-F5: the Staging Password and `/version.json` | Major | Contest | Invariant 3: Staging asks for the Staging Password on every path. Rule 8 makes no exception for `/version.json`. |
| b-F6: where to set the variable, and whether to revert it | Major | Contest | On the settled list since round 1 (a-F7). |

## Settled list

- a-F3, b-F7, the output's value and the `moved` address: contested, builder's discretion.
- a-F5, the content type of `/version.json`: contested, builder's discretion.
- a-F5, the order of the upload and the invalidation: contested, settled by Builder's Discretion, "Where `/version.json` comes from".
- a-F5, a `-dirty` deploy: contested, settled by rules 2 and 8 and Deferred.
- a-F6, b-F6, the stream and the order of the warnings: contested, builder's discretion.
- b-F6, the warning without a login: contested, settled by rule 10 ("at each startup").
- a-F6, the warning at seam 1: contested, Testing Decisions put rule 10 at seam 2.
- a-F7, the details of the steps to delete Production: contested, builder's discretion.
- a-F1, b-F4 (round 2), where the table choice lives: contested, builder's discretion.
- a-F2, b-F2 (round 2), the error text and the seam of `pnpm invoke`: contested, builder's discretion and seam 1.
- a-F4, b-F3 (round 2), "at each startup" with nodemon: contested, a restart is a startup.
- b-F3 (round 2), `usesAws` isn't exported: contested, seam 1.
- a-F5 (round 2), the timing of the `git describe` check and `--dirty`: contested, rule 8.
- b-F5 (round 2), the argument check before the Terraform outputs: contested, rule 7.
- b-F5 (round 2), the folder of `git describe` and the file in `frontend/dist`: contested, builder's discretion.
- a-F1, b-F3 (round 3), the API code with an AWS or unknown `DATABASE` in the Lambda: contested, rules 11, 12, 13 and 17.
- a-F2 (round 3), reading `.env` and the check before the bundle import: contested, `api/package.json` and rule 17.
- b-F2 (round 3), the order of the checks in `pnpm invoke`: contested, builder's discretion.
- b-F5 (round 3), the Staging Password and `/version.json`: contested, invariant 3.
