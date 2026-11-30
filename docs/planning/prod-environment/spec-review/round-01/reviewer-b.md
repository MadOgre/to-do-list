# Spec review: reviewer b

## Paraphrase

I add `infra/envs/prod/` (same module, password check off, domain `todos.msemko.com`, own state key, both table protections on). I add `pnpm deploy:prod` (build, apply, `bin/upload-frontend.sh prod`) and replace the staging upload script with one script that takes `staging|prod`, writes `/version.json` from `git describe`, and prints `<Label>: <url>`. The module creates the KeyValueStore only when the password check is on (`count` plus a `moved` block). The local tools accept `DATABASE=prod` (region us-east-1, AWS login checks, startup warning in the dev server), and for AWS the `DATABASE` value picks the table, so `TODOS_TABLE` is ignored. I update the docs and ADRs.

## Findings

### F1 - Major - Where `DATABASE` becomes a table name is not defined
- **Where:** Behavior rule 12, rule 13, Implementation Decisions "The AWS table from DATABASE", Testing seam 1.
- **Problem:** `todos-repository.ts` reads `TODOS_TABLE` from the environment at import and throws if it is unset. The spec doesn't name the function that maps `DATABASE` to `tdl-staging-todos` or `tdl-prod-todos`. It doesn't say whether the repository, `dev-database.ts` or the dev entry points do it. It doesn't say whether `TODOS_TABLE` must still be set when `DATABASE` is `staging` or `prod`. Seam 1 says tests check "the table" through exported functions, but none is named. Rule 13 ("the Lambda doesn't change") has no observable test at that seam.
- **Why it matters:** Builders will put the mapping in different places, with different exports. Hidden tests can't call it. One builder keeps the "TODOS_TABLE is required" throw, and another drops it.

### F2 - Major - `pnpm invoke` behavior with `DATABASE` is left open
- **Where:** Open Question 2, rules 10, 11, 12.
- **Problem:** Rule 12 says `pnpm invoke` ignores `TODOS_TABLE` and reaches Production. Rules 10 and 11 cover only the dev server. Open Question 2 asks whether invoke warns and refuses unknown values, and nobody has answered it. It also doesn't say what invoke does when `DATABASE` is unset.
- **Why it matters:** Invoke may silently write to Production with no warning, or it may warn and validate. The two outcomes differ in safety and in behavior.

### F3 - Major - Invariant 2 contradicts rule 6
- **Where:** Invariants 2, rule 6, Open Question 1.
- **Problem:** Invariant 2 requires `bin/upload-staging-site.sh` to work as today. Rule 6 deletes it. The question is flagged but unresolved. Rule 8 also adds a `version.json` upload to the Staging deploy, so "same output" is not literally true.
- **Why it matters:** The builder doesn't know what to keep or to check. A wrapper script or an alias may or may not be expected.

### F4 - Major - Glossary and the word "version" are unresolved
- **Where:** Open Question 3, rule 8, the glossary.
- **Problem:** The glossary term Version means a Todo's counter. `/version.json` reuses the word, and no term or clarification is decided.
- **Why it matters:** The builders write different glossary text, and the docs and code names may clash with Version.

### F5 - Major - Upload script argument edge cases and `git describe` failure
- **Where:** Rules 7 and 8.
- **Problem:** Rule 7 says the script refuses "any argument other than" `staging` or `prod`. It doesn't say what happens with no argument or with extra arguments. It also doesn't say what the script does if `git describe` fails, for example in a CI checkout with no tags or no git directory.
- **Why it matters:** The script may print usage, crash on the unset variable (`set -u`), or deploy a bad `version.json`.

### F6 - Major - Dev server warnings when `DATABASE=prod` and the AWS login is missing
- **Where:** Rules 9 and 10.
- **Problem:** The spec doesn't say whether the Production warning line comes before, after, or in place of the login warning. It doesn't say what happens to the Production warning when the developer isn't signed in.
- **Why it matters:** The startup output and its order differ, and the manual check in step 7 can't distinguish them.

### F7 - Major - Behavior of the Production CloudFront Function with the store absent
- **Where:** Rule 15, rule 3, the Implementation Decisions on the KeyValueStore.
- **Problem:** The spec says that Production has no store, and that the function's existing test covers `basic_auth_enabled = false`. It doesn't say what the function's association with the store does when `count = 0`. It also doesn't say whether the output's "no value" is `null` or an empty string, which the existing `outputs.tf` consumers may expect.
- **Why it matters:** The module can fail to plan for Production, or Staging's plan can show changes, which would break invariant 1.
