# Spec review: todos-table-module

## Round 1

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 67,468 tokens (a 32,834, b 34,634)

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| round-1 Q1: reviewer A's paraphrase | - | Ask | Confirmed. Recorded in `decisions.md`, "The spec's reading" |
| compare-1: both reviewers predict "the spec doesn't say" for the "Empty DATABASE" Then (a-F1, b-F1) | Blocker | Fix | The rules 1 to 7 intro now says that an empty `DATABASE` is unknown, not missing. Source: `decisions.md`, scenario "Empty DATABASE" |
| a-F2, b-F2: Open Question 1, how to check seven items that no seam reaches | Major | Ask | Q2: the code review and a manual check. Recorded in `decisions.md`, `## Verified Another Way`, and in the spec's "Verified another way" |
| a-F2, b-F2: Open Question 2, the stale comment in `pr-checks.yml` | Major | Ask | Q3: the builder fixes the comment. Recorded in `decisions.md`, "The CI workflow's comment", and in the spec's Scope and Implementation Decisions |
| a-F3, b-F3: rules 8 to 10 and rule 9's client have no seam, and the spec doesn't say where the old checks move | Major | Contest, as builder's discretion | How to check a rule, and the file of each check, are the builder's. Builder's Discretion: "Everything else, the builder decides alone." The checking gap itself is Q2 |
| a-F4, b-F6: the reset with no `DATABASE` but a `TODOS_TABLE` | Major | Fix | Rule 11 now says that a missing `DATABASE` stops the reset also when `TODOS_TABLE` is set. Source: `decisions.md`, "Reset Local Database takes its table from DATABASE" ("A missing or unknown `DATABASE` stops the reset") |
| a-F4, b-F4: `pnpm invoke` with no `DATABASE` | Major | Fix | Rules 8 to 10 now say that `pnpm invoke` refuses every value other than `local`, also a missing one, before it loads the built function. Source: `INTENT.md` Constraints, `api/dev/invoke.ts` (`checkInvokeDatabase` runs before the bundle's `import`), `docs/local-development.md` |
| a-F5: Seed Staging and the reset might import the Repository and fail first | Major | Contest | `api/dev/seed-staging.ts` and `api/dev/reset-local-db.ts` don't import the Repository today. Nothing in the spec adds that import |
| a-F6: the `SEED_OWNER_ID` message has no literal | Major | Fix | Rule 11 now gives `SEED_OWNER_ID must be set in the root .env (see .env.example)`. Source: `api/dev/seeds/seed-owner.ts`, `seedOwnerId` |
| b-F5: the deployed database's client and sign-in need can't be seen at seam 1 | Major | Contest, as builder's discretion | The "Deployed" Then gives "no region, no endpoint and no credentials set". No caller reads the sign-in need for the deployed database: the dev server refuses it, and the Repository ignores the sign-in need. Builder's Discretion: "Everything else, the builder decides alone." |

## Round 2

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 72,329 tokens (a 33,826, b 38,503)

Every prediction of both reviewers matched the real Then values. The two paraphrases don't contradict each other.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| a-F1, b-F1: the deployed database's sign-in need | Major | Contest (settled) | Same place and problem as round 1 b-F5, on the settled list. Not reopened |
| a-F2: `todosTable(database)` must read `TODOS_TABLE`, and the spec says that tests need no change to `process.env` | Major | Contest, as builder's discretion | The signature is a Builder's Discretion value ("Names"). The builder can give `todosTable` the environment as a parameter |
| a-F3, b-F2: an empty `TODOS_TABLE` for the deployed database | Major | Fix | The rules 1 to 7 intro now says that an empty `TODOS_TABLE` counts as missing, as today. Source: `api/src/database/todos-table-name.ts` (`!todosTable`), and `decisions.md`, "The table name checks the Resource's variable" ("What the developer sees doesn't change") |
| a-F4, b-F4: whether the e2e config's and `pnpm dev:offline`'s `DATABASE` win over `.env` | Major | Fix | The rules 12 to 14 intro now says that a variable that the process already has wins over `--env-file`. Source: `docs/local-development.md`, `## Settings`, and `api/package.json`, `dev:server` |
| b-F3: which function makes the reset refuse the deployed database | Major | Contest (settled) | Same problem as round 1 a-F3 and b-F3 (the file and the function of each check), on the settled list. Rule 11 already says that the reset stops |
| b-F5: a custom `TODOS_TABLE` with `DATABASE=local` is ignored with no warning | Major | Contest | Builder's Discretion, "A leftover `TODOS_TABLE` in an old `.env`": no warning in code, and `docs/local-development.md` says that the setting is no longer used |
| b-F6: the form of the dev server's stop when the Repository's import throws | Major | Fix | Invariants now say that the dev server doesn't catch the error, as today, and nodemon waits for a watched file to change. Source: `api/dev/server.ts` (no `catch` around `devDatabase` or the imports), `api/package.json`, `dev:server`, and `docs/local-development.md` ("waits until you save `.env`") |

## End

The developer stopped after round 2 and accepted the spec. No finding was open, so the spec's `## Open Questions` gains no known gap.

## Settled list

- a-F3, b-F3: contested, builder's discretion. The file that holds each check and the way to check a rule belong to the builder.
- a-F5: contested. Seed Staging and the reset don't import the Repository (`api/dev/seed-staging.ts`, `api/dev/reset-local-db.ts`).
- b-F5: contested, builder's discretion. No caller reads the deployed database's sign-in need.
- round 2 a-F2: contested, builder's discretion. The builder chooses `todosTable`'s signature.
- round 2 b-F5: contested. Builder's Discretion says no warning in code for a leftover `TODOS_TABLE`.
