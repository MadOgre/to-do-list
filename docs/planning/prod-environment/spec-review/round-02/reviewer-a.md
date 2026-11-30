# Spec review: reviewer A

## Paraphrase

I add `infra/envs/prod/` (same module, password check off, domain `todos.msemko.com`, own state key). The module gets two table variables (deletion protection, point-in-time recovery) and creates the KeyValueStore only when the password check is on, with a `moved` block for Staging. `bin/upload-frontend.sh staging|prod` replaces the Staging script. It writes `version.json` and prints `Staging: <url>` or `Production: <url>`. `pnpm deploy:prod` runs build, apply, upload. For the dev tools, `DATABASE=prod` uses `tdl-prod-todos` in us-east-1 with a startup warning. `DATABASE` chooses the AWS table, and `TODOS_TABLE` is ignored unless `local`. `pnpm invoke` accepts only `local`. I also update the docs and ADRs.

## Findings

### F1 - Blocker - Where the table name comes from, and the missing-TODOS_TABLE check

- **Where:** Behavior rules 12 and 13; Implementation Decisions "The AWS table from DATABASE"; Seam 1.
- **Problem:** `api/src/resources/todos/todos-repository.ts` reads `TODOS_TABLE` at module load and throws if it is unset. Rule 12 says `DATABASE=staging|prod` ignores `TODOS_TABLE` and a missing one "causes no error". The spec doesn't say which exported function maps `DATABASE` to a table name, or where. It doesn't say whether the repository's module-load check changes. Rule 13 also needs the deployed Lambda (no `DATABASE`) to keep throwing on a missing `TODOS_TABLE`. Seam 1 says the builder names the functions, but the repository's load-time side effect makes it hard to test.
- **Why it matters:** Builders will put the table choice in different places (repository, client config or dev server). Some will keep the throw, so the "no error" rule fails.

### F2 - Major - `pnpm invoke` and how it gets `DATABASE`

- **Where:** Rule 17; Implementation Decisions.
- **Problem:** `dev/invoke.ts` does not validate `DATABASE` today. It runs the bundle, which reads `TODOS_TABLE` and `DATABASE` from the environment. The spec doesn't say what the error message is, or where the check runs. It doesn't say whether `DATABASE=local` still needs `TODOS_TABLE` for invoke (it does, via the repository). "No value" is an error, but today's `.env` flow may set it. Seam 1 claims rule 17 is unit-testable, but `invoke.ts` is a top-level script and not an exported function.
- **Why it matters:** The error text and the seam differ between builders. The rule can't be observed by a test as written.

### F3 - Major - `reset-local-db` and `seed-staging` with the new `TODOS_TABLE` semantics

- **Where:** Rule 12; Invariant 4.
- **Problem:** `dev/reset-local-db.ts` requires `TODOS_TABLE`. Rule 12 says a missing `TODOS_TABLE` causes no error only for `pnpm dev`. The spec doesn't say what `db:reset` does with `DATABASE=prod` in `.env`. Today it ignores `DATABASE` and always uses local. The spec also doesn't say whether `DATABASE=prod` plus the local `TODOS_TABLE` name matters to it.
- **Why it matters:** A builder may add `prod` handling or guards in the reset tool, or leave it alone.

### F4 - Major - Startup warning and login warning order and trigger

- **Where:** Rules 9 and 10.
- **Problem:** The "one warning line at each startup" has no stated stream (stdout or stderr) or format. It also isn't stated whether it prints before or after the AWS login warning, or when the login check fails. "Each startup" includes restarts under a watcher, which is unclear. Seam 1 lists rule 10 as covered by tests, but the check at Seam 2 is manual. Rule 10 isn't in Seam 1's list of covered rules (9, 11, 12, 13, 17), and the warning logic has no named exported function.
- **Why it matters:** The warning is untested or tested differently by each builder.

### F5 - Major - `version.json` upload details

- **Where:** Rule 8; Implementation Decisions "The upload script".
- **Problem:** The spec doesn't give the content type for `version.json`. The existing second sync uses `--delete --exclude "assets/*"` with `no-cache`, so `version.json` gets the header automatically, but a content type is not stated. It doesn't say what happens if `frontend/dist` has a `version.json` from the frontend build, or whether the script removes the file afterward (leaving a dirty-looking tree is irrelevant, but a later rerun reads a stale file). "Dirty" is also unclear when `bin/upload-frontend.sh` writes into the ignored `dist/`, which is fine, but untracked files in the tree are counted by `--dirty`? No, `--dirty` ignores untracked files. Say so, since the spec promises "uncommitted changes".
- **Why it matters:** Rare, but builders may differ on `Content-Type` and on when the `git describe` failure check runs. The rule says "before it uploads anything", but `terraform output` calls come first, which is unspecified.

### F6 - Major - Rule 2 versus Behavior 1 when Terraform apply is interrupted or declined

- **Where:** Rule 1.
- **Problem:** The spec doesn't say what `pnpm deploy:prod` does when the developer answers no at the `terraform apply` prompt. Presumably the chain stops (the `&&` chain), but it isn't stated, and the upload must not run. Staging's behavior is unstated in the spec.
- **Why it matters:** A builder using `;` instead of `&&` would upload without applying.

### F7 - Major - Module output `password_store_arn` with `count`

- **Where:** Implementation Decisions "The KeyValueStore with count".
- **Problem:** "The output stays in the module, with no value for Production" is ambiguous: null, empty string or a `one()` expression. The CloudFront Function's association is also stated only as "no store association" with no mechanism. A Staging plan must still show "No changes", but the `moved` block target (`[0]`) is not given.
- **Why it matters:** Builders could pick an output type that breaks Staging's plan, or leave a dangling reference.

### F8 - Major - Rule 16 docs claim about parallel deletion

- **Where:** Rule 16.
- **Problem:** The steps say set `deletion_protection_enabled = false`, apply, destroy. They don't say where it is set (the `infra/envs/prod/main.tf` module call) or that the developer must revert it. Point-in-time recovery's state on destroy and the S3 bucket's non-empty state are not covered (can the bucket be destroyed with objects in it?). The destroy may fail again for a different reason.
- **Why it matters:** The doc could promise a path that doesn't work. The spec claims there is a working path but gives no check for it.
