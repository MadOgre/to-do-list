# Spec review: reviewer A

## Paraphrase

I would build Staging as the one cloud Environment. A Terraform configuration in `infra/envs/staging/` calls the app module with `environment = "staging"` and `basic_auth_enabled = true`. The module adds:

- A private S3 bucket that only CloudFront can read, through Origin Access Control.
- One CloudFront distribution. The default behavior reads the bucket. The `/api/*` behavior goes to the HTTP API with no caching. There is no custom error response.
- One viewer-request CloudFront Function on both behaviors. It does three things in order:
  1. If the password check is on, it reads `password` from a KeyValueStore. It compares the password in the Basic header and ignores the user name. On any failure it returns 401 with `WWW-Authenticate: Basic realm="Staging"` and the body "Staging needs a password.".
  2. For paths that start with `/api/`, it passes the request on.
  3. For a last path segment with no dot, it rewrites the URI to `/index.html`.
- An empty KeyValueStore, which the developer fills by hand with two AWS CLI commands.

`pnpm deploy:staging` runs `pnpm build`, then `terraform apply` with its own prompt, then a new `bin/` script. The script runs `aws s3 sync --delete` with cache headers, then one `/*` invalidation, then prints `Staging: <site_url>`.

`pnpm seed:staging` is a new API script. It does these steps:
1. It checks the AWS login.
2. It checks that `tdl-staging-todos` exists.
3. It prints a warning and reads a line.
4. If the line is exactly `yes`, it deletes every Todo and writes the six Demo Todos. It then prints the counts.

It exports a confirmation function and the warning text.

Locally, `DATABASE` takes `local` or `staging`. An exported function validates the value, and the dev server uses it. The docs and `.env.example` change. At the end, dev is destroyed after the developer's yes, and `infra/envs/dev/` and `deploy:dev` are removed.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| Rules 1 to 3 | No password, a page | 401, the browser's sign-in box named "Staging", no bucket content |
| Rules 1 to 3 | No password, the API | 401, body "Staging needs a password.", no Todos |
| Rules 1 to 3 | Wrong password | 401, and the sign-in box shows again |
| Rules 1 to 3 | Cancel | The page shows the text "Staging needs a password." |
| Rules 1 to 3 | No password set yet | 401 again, even with `orange-cat` |
| Rules 1 to 3 | The right password | 200, the Home Page (`index.html`) |
| Rules 1 to 3 | Normal use | Each call works, with no second sign-in box |
| Rule 4 | A change while a tab is open | The next request gets 401, the sign-in box shows, and `green-cat` lets the change through. The "within seconds" is a KeyValueStore propagation delay that the spec can't guarantee. |
| Rules 5 to 8 | The home path | Rewritten to `/index.html`, Home Page |
| Rules 5 to 8 | An unknown page | `/index.html`, then the router shows the NotFound Page |
| Rules 5 to 8 | A reload | Home Page again |
| Rules 5 to 8 | `/api` with no slash | The spec doesn't say. By the function's text, `/api` doesn't start with `/api/`, so it rewrites to `index.html` and shows the Home Page. The `/api/*` behavior doesn't match `/api` either. The spec never states this. |
| Rules 5 to 8 | A query string | The API gets `completed=true` and answers as from the API Gateway URL (204 or 200; the spec doesn't give the API's value) |
| Rules 5 to 8 | No query string | 400 `invalid_query` (from manual step 10) |
| Rules 5 to 8 | An unknown ID | The API's own error for an unknown ID (404, from the API's rules), unchanged |
| Rules 5 to 8 | An unknown route | 404 `{"message":"Not Found"}` from API Gateway |
| Rules 5 to 8 | A missing file | 403 from S3 (the manual check says 403) |
| Rules 5 to 8 | A page path with a dot | `/my.page` passes unchanged, so the bucket answers 403 |
| Rules 5 to 8 | The bucket's own URL | 403 "Access Denied" |
| Rules 9 to 13 | Everything works | The build passes, the plan shows, `yes` applies it, the sync and invalidation run, and it prints `Staging: <site_url>` |
| Rules 9 to 13 | A type error | The build fails, and nothing runs after it |
| Rules 9 to 13 | No at the prompt | "Apply cancelled." and nothing uploads |
| Rules 9 to 13 | No AWS login | Terraform fails at its first step and nothing changes |
| Rules 9 to 13 | A failed invalidation | The first run exits non-zero. The rerun syncs (a no-op), invalidates, and prints the URL. |
| Rules 9 to 13 | A removed file | `--delete` removes it from the bucket |
| Rules 9 to 13 | A new version | The new title shows |
| Rules 14 to 17 | The warning | The text names `tdl-staging-todos` and says it deletes every Todo, then waits for input. The exact words aren't given. |
| Rules 14 to 17 | Not quite yes | "Stopped. Nothing changed.", nothing deleted |
| Rules 14 to 17 | Test Todos in staging | "Deleted 9 Todos. Wrote 6 Todos." |
| Rules 14 to 17 | An empty table | "Deleted 0 Todos. Wrote 6 Todos." |
| Rules 14 to 17 | Two runs | The same six Todos with the same IDs |
| Rules 14 to 17 | No AWS login | A message, exit code 1, nothing deleted. The text isn't given. |
| Rules 14 to 17 | Not deployed | A message, exit code 1. The text isn't given. |
| Rules 14 to 17 | A failure part-way | AWS's message, exit code 1. A rerun gives six Todos. |
| Rule 18 | Staging | The server starts, uses the real table, and prints no warning |
| Rule 18 | Staging, no login | The server starts and prints a warning. The wording isn't given. |
| Rule 18 | The old value | Throws "DATABASE must be local or staging (see .env.example)" |
| Rule 18 | No value | Throws the same message |
| Rules 19 and 20 | The check turned off | `/anything` returns 200 with `index.html`, with no password |
| Rules 19 and 20 | Dev is gone | pnpm says the script doesn't exist |

## Findings

### F1 - Major - Seed Staging's rule 17 messages are referred to but never written

- **Where:** Seed Staging, steps 1 and 2 ("the no-login message from rule 17", "the not-deployed message from rule 17"). Rule 17. Scenarios "No AWS login" and "Not deployed".
- **Problem:** Rule 17 only says "a message that says which one". The steps refer to messages in rule 17 that don't exist as text. Stories 40 and 41 hint at "run `aws login`" and "run `pnpm deploy:staging` first". Rule 17 doesn't say the message contains them. The spec also doesn't say how "AWS rejects them" is detected, or what an unexpected error before `yes` does (for example a network error while checking the table).
- **Why it matters:** The messages, and whether they name the fix, differ between builders. A fixed-text Then can't be checked. The table check might also treat any error as "not deployed".

### F2 - Major - `/api` with no slash has no stated behavior

- **Where:** Rules 5 and 6, scenario "`/api` with no slash".
- **Problem:** The function sends only `/api/` paths on unchanged. `/api` has no dot and no trailing slash, and the `/api/*` behavior doesn't match it. By the written rules it is a page path, so it shows the Home Page after sign-in. The scenario's Then is empty, and no rule says that this is wanted.
- **Why it matters:** One builder rewrites `/api` to `index.html`. Another treats it as an API path and sends it to the API for a 404. The two ship different responses.

### F3 - Major - The Basic header parsing has open cases

- **Where:** CloudFront Function, step 1. Rules 1 and 3.
- **Problem:** The spec says to "check the password in the header" and "ignore the user name". It doesn't say what to do with a password that contains `:` (split on the first colon or the last?). It doesn't say what a malformed header does (a scheme other than Basic, bad base64, no colon). It doesn't say whether an empty password matches an empty or missing store value. The function runs on the viewer request, so there is nowhere else to handle these cases.
- **Why it matters:** Builders ship different accept and reject results for edge headers. A password that contains `:` could work in one build and always fail in another. An empty stored password could let everyone in, and that conflicts with rule 2's "empty store lets nobody in".

### F4 - Major - Cache headers cover only `/assets/` and `index.html`

- **Where:** The deploy, script step 1. Story 33.
- **Problem:** Other files in `frontend/dist/` (a favicon, `robots.txt`, other root files) get no stated `Cache-Control`. The spec doesn't say how CloudFront caches the default behavior (which cache policy, which TTLs). It doesn't say whether `/assets/` files are always fingerprinted, so a one-year cache might be wrong. Story 33 says "index.html never stale", but the CloudFront edge TTL isn't specified. `no-cache` on the origin response and the distribution's cache policy together decide this.
- **Why it matters:** Builders pick different cache policies and different headers for the other files. After a deploy, some visitors see old files, and builders can't tell whether that is a bug.

### F5 - Major - Rules without any seam that can observe them

- **Where:** Testing Decisions, seams 1 to 4 and the closing check. Rules 11, 12 and 17. Rule 18, scenario "Staging, no login". Rule 16. The scenarios "A type error", "A failed invalidation", "A removed file", "Test Todos in staging", "An empty table" and "A failure part-way".
- **Problem:** The spec says rules 11 and 17 are "checked only if the session expires" and aren't forced. No seam observes the dev server's startup warning for a missing login (seam 4 covers only the value check). No manual step forces a failed invalidation or checks that a removed file leaves the bucket. No manual step checks the sync order (a type error stops the deploy). Step 15 doesn't check that the IDs stay the same across two runs. Seed Staging's delete and write, its counts, and its error path have no automated seam, because only the confirmation step is testable.
- **Why it matters:** Each rule is listed as covered but can't be observed. A builder can't tell whether the missing check is intended. Two builders may ship the warning, the exit codes and the counts differently, and no test finds it.

### F6 - Major - The login warning for `DATABASE=staging` has no defined detection or wording

- **Where:** Rule 18, story 44, "The dev server's AWS login warning applies to `staging`, as it applies to `dev` today".
- **Problem:** The spec points to existing behavior and doesn't describe it. A builder must read `api/dev/server.ts` to learn what "login warning" means. The spec also doesn't say what happens when `DATABASE=staging` but `TODOS_TABLE` is not `tdl-staging-todos` (the local table, or the deleted `tdl-dev-todos`). The `.env.example` text says "names `tdl-staging-todos` as the table", and the spec leaves the table as a separate setting. A mismatch is a real case, because a developer's existing `.env` has `TODOS_TABLE=tdl-dev-todos` or the local name.
- **Why it matters:** Builders differ on whether to warn, refuse or silently use another table after Staging is up. With `tdl-dev-todos` gone, the server then fails on every todos route.

### F7 - Major - What counts as "exactly `yes`" is not defined

- **Where:** Rule 14, story 36, seam 3.
- **Problem:** The function takes "the typed line". It isn't clear whether the newline or trailing spaces are stripped before the comparison (`yes `, `yes\r` on Windows or WSL). The spec doesn't say what happens at end of input with no line (a closed stdin, a piped run). The run goes through `pnpm seed:staging`, so stdin handling matters.
- **Why it matters:** One builder trims the line and accepts `yes `. Another doesn't, and rejects `yes\r`. A test of `"yes\n"` passes in one build and fails in the other.

### F8 - Major - The module setting's effect on the KeyValueStore and the function is incomplete

- **Where:** App module, `basic_auth_enabled`. Rule 19.
- **Problem:** The spec says the variable turns the check off and doesn't turn off the rewrite. It doesn't say whether the KeyValueStore and its association with the function still exist when the check is off. The scenario "The check turned off" says "no password", but the store still exists. The Then isn't stated, and the Then of the test with the store missing a password isn't separated from a store that has one.
- **Why it matters:** Builders either keep or drop the store when the check is off. That changes `terraform plan` and the outputs (the store's ARN) for a future production Environment.

### F9 - Major - "Within seconds" for a password change isn't something the spec can promise

- **Where:** Rule 4, story 22, manual step 12.
- **Problem:** CloudFront KeyValueStore changes are eventually consistent. The spec states "within seconds" as a rule. It doesn't say how long the manual check waits, or what is accepted if the first request after a change still gets the old password. It doesn't say if the function caches the stored value. The function runs on every request, so each request reads the store.
- **Why it matters:** A builder can't know if a slow change is a bug or a limit of the service. The pass/fail of step 12 depends on timing that the spec doesn't set.
