# Spec review: reviewer b

## Paraphrase

I would add `infra/envs/prod/` (same module, password check off, domain `todos.msemko.com`, state key `envs/prod/terraform.tfstate`, table with deletion protection and PITR). The module gets two bool variables (default false) and creates the KeyValueStore only when `basic_auth_enabled` is true (`count` plus a `moved` block). I would replace `bin/upload-staging-site.sh` with `bin/upload-frontend.sh staging|prod`, which also writes `version.json` from `git describe` with `no-cache`. I would add `pnpm deploy:prod`. In the dev tools, `DATABASE` accepts `local|staging|prod`. For AWS it picks the table (`tdl-staging-todos` or `tdl-prod-todos`) and ignores `TODOS_TABLE`. `prod` prints a warning at startup. `pnpm invoke` accepts only `local`. I would update the docs and ADRs as listed.

## Findings

### F1 - Major - The `moved` block makes Staging's plan not "No changes" until Staging is applied

- **Where:** Behavior, Invariant 1; Implementation Decisions, "The KeyValueStore with `count`".
- **Problem:** Adding `count` changes the store's address from `x` to `x[0]`. A `moved` block makes the plan show a "has moved" action, not "No changes", until someone runs `terraform apply` in `infra/envs/staging/` to write the new address to state. The spec says Staging's plan "must show No changes" and says Staging doesn't change. It doesn't say whether the builder applies Staging, when, or what the manual check accepts.
- **Why it matters:** One builder skips the Staging apply and fails check 6. Another applies Staging, which is an AWS state change that needs the developer's yes. Or a builder reads "No changes" as "no resource changes" and accepts the moved note.

### F2 - Major - The error for `pnpm invoke` is unspecified, and no seam observes it

- **Where:** Behavior rule 17; Testing Decisions, Seam 1.
- **Problem:** Rule 17 says `pnpm invoke` "stops with an error", but gives no message. Other rules have literal messages, and "Good tests" requires a literal error check. `dev/invoke.ts` is a top-level script with no exported function, and today it never reads `DATABASE`. Seam 1 claims to cover rule 17 through "exported functions". The script runs with `--env-file=../.env`, so a missing value is the common case, but the spec doesn't say which function does the check. The existing `devDatabase` throws on a missing value, so a builder may reuse it with different wording.
- **Why it matters:** Builders ship different messages and different test seams. They could also disagree on whether `DATABASE=staging` and an unset value give the same error.

### F3 - Major - The startup warning's trigger and wording can differ

- **Where:** Behavior rule 10; Testing Decisions.
- **Problem:** The dev server restarts through nodemon on every change to `src`, `dev` or `.env`. "At each startup" is unclear: does it include each restart? The warning is not in Seam 1's list of unit-testable rules (only manual check 7 covers it). The spec doesn't say whether it goes to stdout or stderr, or how it orders with the AWS login warning. The `usesAws` constant in `server.ts` is not exported, so rule 9's unit coverage needs a new exported function that the spec doesn't name.
- **Why it matters:** The warning could be untested, and builders could ship different output behavior.

### F4 - Major - Rule 12 and the `TODOS_TABLE` check in the repository

- **Where:** Behavior rule 12; `api/src/resources/todos/todos-repository.ts`.
- **Problem:** The repository throws at load when `TODOS_TABLE` is unset. Rule 12 says a missing `TODOS_TABLE` causes no error for staging or prod. The spec doesn't say where the table-name choice lives: the repository, the client config, or a new function. The Lambda has no `DATABASE` and still needs `TODOS_TABLE`, so an unset `TODOS_TABLE` with no `DATABASE` must still fail. Rule 13 only says "as today".
- **Why it matters:** The unset-`TODOS_TABLE` cases (local, Lambda with no `DATABASE`, staging, prod) are not each stated as a scenario. Builders could break the Lambda's fail-fast or leave the staging case broken.

### F5 - Major - Failure behavior of the upload script's version step

- **Where:** Behavior rule 8, Implementation Decisions "The upload script".
- **Problem:** `git describe` runs in which folder? The script can run "from any folder". The version is written to `frontend/dist/version.json`, which pollutes the build output and can differ from a build made earlier. The spec doesn't say whether the check of the argument happens before `git describe` and the Terraform outputs. For a wrong argument, "uploads nothing" is stated, but not "before reading Terraform outputs".
- **Why it matters:** The usage check could run after the terraform calls, so a wrong argument could fail with a Terraform error instead of the usage line. Check 4 would then fail.
