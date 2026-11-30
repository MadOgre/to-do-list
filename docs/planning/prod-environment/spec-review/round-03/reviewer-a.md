# Spec review: reviewer a

(The reviewer couldn't write this file, so the reviewer sent the report in its final message. The author saved it here, unchanged.)

## Paraphrase
- **Prod folder:** `infra/envs/prod/` calls the shared app module once, with the password check off, the domain `todos.msemko.com`, and the state key `envs/prod/terraform.tfstate`. Both new table variables are on, so the table has deletion protection and point-in-time recovery.
- **KeyValueStore:** the module creates the store only when `basic_auth_enabled` is true. A `moved` block keeps Staging's store.
- **Upload script:** `bin/upload-frontend.sh staging|prod` replaces `upload-staging-site.sh`. It writes `dist/version.json` from `git describe`, and uploads it with `no-cache`. With a bad argument it prints the usage line and exits 1.
- **Deploy command:** `pnpm deploy:prod` builds, runs terraform apply, then runs the upload script. It ends with `Production: https://todos.msemko.com`.
- **Dev tools:** `DATABASE=prod` selects `tdl-prod-todos` in us-east-1. The dev server prints a warning at startup, and the AWS login check covers `prod`. Any other `DATABASE` value is refused with the new message. `pnpm invoke` accepts only `local`.
- **Docs:** I would update the docs and the ADRs.

## Findings

### F1 - Major - Where the table name is chosen from DATABASE is not defined
- **Where:** Behavior rules 12 and 13, Implementation Decisions "The AWS table from DATABASE", and Testing seam 1.
- **Problem:**
  - `api/src/resources/todos/todos-repository.ts` reads `TODOS_TABLE` once, when the module loads, and throws if it is missing. The deployed Lambda uses the same file.
  - Rule 12 says that with `DATABASE=staging` or `prod`, `pnpm dev` ignores `TODOS_TABLE`, and a missing value is no error.
  - The spec doesn't say which code does this. The repository could pick the name from `DATABASE`. The dev server could set `process.env.TODOS_TABLE` before it loads the router. A new exported function could do it.
  - The spec also doesn't say what the Lambda does if it ever receives `DATABASE=staging`. Rule 13 covers only no `DATABASE` and `local`.
- **Why it matters:** Builders would put the logic in different places. They would also name the exported functions differently, so "the exported functions that the builder names" gives no shared seam. Behavior could differ for a Lambda that has `DATABASE` set.

### F2 - Major - How `pnpm invoke` reads DATABASE, and what "no value" means
- **Where:** Behavior rule 17.
- **Problem:**
  - `api/dev/invoke.ts` today never reads `DATABASE`. It only imports the bundle, which reads `process.env`.
  - The spec doesn't say whether `invoke` loads the root `.env`, or how it detects "no value".
  - The error message isn't given. The spec also doesn't say whether the check runs before the bundle import. That order matters, because the bundle creates the client at import time.
  - Rule 17 is listed under seam 1, but no exported function is named for it, and `invoke.ts` runs at the top level when imported.
- **Why it matters:** Builders would ship different errors and different timing. Some would be hard to test. A builder who guards too late could let `invoke` reach AWS.
