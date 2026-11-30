# Spec review: reviewer b

## Paraphrase

I add `infra/envs/prod/` (same module, password check off, domain `todos.msemko.com`, own state key). The module gets two table variables (deletion protection, PITR) and a counted KeyValueStore with a `moved` block. One upload script, `bin/upload-frontend.sh staging|prod`, replaces the Staging script and also writes `/version.json`. `pnpm deploy:prod` builds, applies and uploads. `DATABASE` gains `prod`: region `us-east-1`, table `tdl-prod-todos`, and a startup warning. For AWS values, `DATABASE` picks the table and `TODOS_TABLE` is ignored. `pnpm invoke` accepts only `DATABASE=local`. The docs and ADRs are updated.

## Findings

### F1 - Major - Rule 17 has no observable seam

- **Where:** Behavior rule 17; Testing Decisions, Seam 1.
- **Problem:** Seam 1 says unit tests cover rule 17 through "exported functions". `api/dev/invoke.ts` is a top-level script with no exports. It reads `process.argv` and runs at import. The spec doesn't say whether the builder must extract a function (and what it is called), or whether the check is manual only. Seam 2's manual list doesn't mention it either.
- **Why it matters:** One builder extracts a tested function. Another leaves an untested inline check. The "no value" and "other value" behaviors may be checked differently, and the error text is not given.

### F2 - Major - Rule 17 error message and where the check runs are open

- **Where:** Rule 17.
- **Problem:** The rule says "stops with an error before it runs the function", with no message text. Rules 7, 11 and 13 give literal texts. Also unclear: whether the error comes before the sample-event file is read, and whether a missing `TODOS_TABLE` with `DATABASE=local` keeps today's error.
- **Why it matters:** Builders ship different messages and different ordering when both the event file and `DATABASE` are bad. Tests can't check a literal.

### F3 - Major - Rule 12 vs. the shared repository module

- **Where:** Rules 12 and 13; Implementation Decisions, "The AWS table from `DATABASE`".
- **Problem:** `todos-repository.ts` is shared by the Lambda and the dev server. It throws at module load when `TODOS_TABLE` is unset, and it reads both `DATABASE` and `TODOS_TABLE` there. The spec says which behavior to get but not which function owns the table choice. It also doesn't say what the Lambda does when it sees `DATABASE=staging` or `prod`, which is impossible in practice but is the same code path. Rule 13 says a missing `TODOS_TABLE` stops the API "with no DATABASE or `local`". It is silent for any other `DATABASE` value in the repository, such as `DATABASE=foo`, which the repository's client config treats as "SDK defaults".
- **Why it matters:** Builders may place the check differently. One may keep the "unknown value falls back to `TODOS_TABLE`" path and another may not. The Seam 1 tests then need an exported function name that the spec says "the builder names", so two builders ship different test seams.

### F4 - Major - Rule 10 warning has no stated output channel or timing relative to the login warning

- **Where:** Rules 9 and 10.
- **Problem:** Rule 10 gives the text but not the stream (stderr or stdout) or whether it shows before or after the login warning. Seam 2 step 7 checks only that the line "prints". The spec also doesn't say whether the warning is printed when the developer is signed out. Rule 9 says the login warning shows then.
- **Why it matters:** Minor behavior difference. A builder may combine the two lines, or print the warning only after a login check passes.

### F5 - Major - `/version.json` behavior is left open in places

- **Where:** Rule 8; Implementation Decisions, "The upload script".
- **Problem:** The rule doesn't say when `git describe` runs relative to the argument check, or relative to the Terraform outputs reading. It also doesn't say the file's content type. It also doesn't say how the Staging password rule treats `/version.json`. Invariant 3 says "every path" is protected in Staging, but Production's file is public. A builder could assume a CloudFront behavior must serve it unprotected on Staging.
- **Why it matters:** Builders may ship a different content type (S3 would otherwise guess `application/json` or not) and a different failure order. A rollback check that reads the file could break.

### F6 - Major - Rule 16 docs: which variable and where

- **Where:** Rule 16.
- **Problem:** The steps say "set `deletion_protection_enabled = false`" without saying whether that is in `infra/envs/prod/main.tf` (the module call). Also unclear whether the point-in-time recovery needs to change. After the destroy, the developer must revert the file. The spec doesn't say whether the docs mention that.
- **Why it matters:** Docs differ between builders. The steps are a procedure the developer follows on a real incident.
