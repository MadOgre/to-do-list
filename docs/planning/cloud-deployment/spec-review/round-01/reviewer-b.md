# Spec review: reviewer b

## Paraphrase

I would build a staging Terraform config and an app-module addition: private S3 bucket with OAC, one CloudFront distribution (default behavior to the bucket, `/api/*` to the HTTP API, no caching), one CloudFront Function on viewer-request that checks Basic auth against a KeyValueStore key `password` and rewrites extension-less non-API paths to `/index.html`. `pnpm deploy:staging` runs build, terraform apply with prompt, then a Bash script that syncs, invalidates and prints the URL. `pnpm seed:staging` warns, reads `yes`, wipes the staging table and writes six Demo Todos. The dev server's `DATABASE` accepts `local` or `staging` through a new exported function. Dev is destroyed last.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| Rules 1-3 | No password, a page | 401, sign-in box "Staging" |
| Rules 1-3 | No password, the API | 401, body "Staging needs a password." |
| Rules 1-3 | Wrong password | 401, sign-in box again |
| Rules 1-3 | Cancel | page shows "Staging needs a password." |
| Rules 1-3 | No password set yet | 401 |
| Rules 1-3 | The right password | Home Page shows |
| Rules 1-3 | Normal use | each change works, no second prompt |
| Rule 4 | A change while a tab is open | the spec doesn't say exactly: 401 and sign-in box (see F3) |
| Rules 5-8 | The home path | index.html, Home Page |
| Rules 5-8 | An unknown page | index.html, NotFound Page |
| Rules 5-8 | A reload | Home Page |
| Rules 5-8 | `/api` with no slash | the spec doesn't say (see F1) |
| Rules 5-8 | A query string | API 200 (Clear Completed) |
| Rules 5-8 | No query string | 400 invalid_query |
| Rules 5-8 | An unknown ID | 404 from the API |
| Rules 5-8 | An unknown route | 404 `{"message":"Not Found"}` |
| Rules 5-8 | A missing file | 403 from bucket |
| Rules 5-8 | A page path with a dot | the spec doesn't say the status (403 by inference) |
| Rules 5-8 | The bucket's own URL | 403 Access Denied |
| Rules 9-13 | all | the spec doesn't say per scenario beyond the rules (see F6) |
| Rules 14-17 | all | mostly derivable; "failure part-way" is not (see F5) |
| Rule 18 | Staging | dev server uses staging table |
| Rule 18 | Staging, no login | startup warning, server runs |
| Rule 18 | The old value | throws "DATABASE must be local or staging (see .env.example)" |
| Rule 18 | No value | same throw |
| Rules 19-20 | The check turned off | `/anything` serves index.html, no 401 |
| Rules 19-20 | Dev is gone | pnpm says the script doesn't exist |

## Findings

### F1 - Major - `/api` without a trailing slash is undefined

- **Where:** Rules 5 to 8, scenario "`/api` with no slash"; function step 2.
- **Problem:** The function passes on only paths that start with `/api/`. `/api` has no dot, so step 3 rewrites it to `/index.html`. The Then is empty and no rule says what the visitor sees. Also, no `/api` route exists in `/api/*`.
- **Why it matters:** One builder returns index.html (the Home Page), another returns the API's 404. The test of the function cannot be written without this answer.

### F2 - Major - Path-rewrite rule versus a dot in an earlier segment, and the query/"last segment" edge

- **Where:** Function step 3; Rule 5 and 7; scenario "A page path with a dot".
- **Problem:** The spec says "last path segment has no dot". `/my.page` has a dot, so it goes to the bucket and gets 403. The spec gives no Then, and it also doesn't say what `/foo.bar/baz` or a trailing slash `/anything/` do.
- **Why it matters:** Two builders could ship a different rewrite for these paths, and a deep link with a dot (a user ID, a version) fails.

### F3 - Major - "Sign-in box again" on a fetch 401 is not a testable or guaranteed behavior

- **Where:** Rule 4, Rule 3, user story 23.
- **Problem:** Rule 3 says the browser sends the password with the app's own `/api` requests. A browser reuses the cached Basic credentials for same-origin fetch only. It shows the sign-in box on a fetch 401 only when the response has `WWW-Authenticate: Basic`. The spec doesn't say whether the app's fetch client sets `credentials`, or whether this holds. It also doesn't say what the app shows if the user presses Cancel on an API 401 mid-session. The frontend "doesn't change" per the spec, so the claim rests on browser behavior alone.
- **Why it matters:** If the browser doesn't prompt, a builder has to add frontend code. Only the manual check covers this.

### F4 - Major - Order of the password check versus the 401 for `/api/*` OPTIONS and the KeyValueStore read failure

- **Where:** Function step 1.
- **Problem:** The spec doesn't say what happens when the KeyValueStore read throws (not just a missing key), or for a malformed `Authorization` header (not Basic, bad base64, a password containing `:`). It also doesn't say how the comparison works with a password that contains a colon.
- **Why it matters:** Builders could ship a different result (500 or 401 or pass) in each of these cases.

### F5 - Major - Seed Staging failure and edge behavior

- **Where:** Rules 14 to 17, scenarios "A failure part-way", "An empty table".
- **Problem:** Both Thens are empty. The message texts for "no login" and "not deployed" are not given ("the no-login message from rule 17", but rule 17 only says "a message that says which one"). The output for an empty table ("Deleted 0 Todos. Wrote 6 Todos.") is inferred. What "exits" means after a non-yes line (exit 0 or 1) is not given. Whether the "failure part-way" run's partial state is left as is, and what the message is, isn't stated. How "AWS rejects the credentials" is detected (which call) isn't stated either. A table that exists but has a different shape or a table access denial is not covered.
- **Why it matters:** The messages are user-visible, and tests and docs depend on them. Exit codes differ between builders.

### F6 - Major - Deploy scenario Thens are not given and some steps are not observable

- **Where:** Rules 9 to 13.
- **Problem:** Rule 11 says "stops at Terraform's first step", yet `pnpm build` runs first, so a build can run before the login check. Rule 12 ("a rerun finishes the job") doesn't say whether Terraform's prompt shows again, and whether the second apply is a no-op. The deploy script in a `pnpm` chain: `pnpm build && terraform apply && bin/script` is implied, not stated. How the script is given the Terraform output when apply says "Apply cancelled" (exit 1 or 0?) is not stated: Terraform exits 0 after a cancelled apply, so the chain would continue and the script would upload. This contradicts Rule 10.
- **Why it matters:** A builder who chains with `&&` ships a deploy that uploads after a `no`, and the spec's own rule 10 breaks.

### F7 - Major - Cache-Control rule is incomplete

- **Where:** The deploy, step 1; user story 33.
- **Problem:** "Fingerprinted files in `/assets/`" get one year and `index.html` gets `no-cache`. Other files in `dist/` (favicon, robots, etc.) get no stated header. `aws s3 sync` with two different headers needs two passes, and `--delete` on a second pass with an `--exclude` could delete the files from the first. This isn't said.
- **Why it matters:** The builder can ship a deploy that deletes the assets or the index.

### F8 - Major - Invalidation rule versus sync of "changed files"

- **Where:** Rule 9, rule 12, rule 13.
- **Problem:** `aws s3 sync` compares size and time. A changed `index.html` with the same size is not guaranteed to upload, and the metadata change alone (Cache-Control) doesn't re-upload. This breaks story 6 and story 7.
- **Why it matters:** The new version may not appear. The spec doesn't say whether to use `--exact-timestamps` or another option.

### F9 - Major - `basic_auth_enabled` placement is not defined for the module's callers

- **Where:** The staging configuration, The app module, Rule 19.
- **Problem:** "A new variable `basic_auth_enabled`" has no default stated. The dev config is destroyed last but it calls the same module, so it would break (no value) or get a CloudFront distribution it doesn't need while dev still exists. The spec says dev keeps running, and the module changes. It doesn't say whether dev's config must keep working with the changed module (and the dev apply), or whether the module's change adds a CloudFront distribution to dev.
- **Why it matters:** The module change can alter dev's plan, or make the dev destroy fail.

### F10 - Major - `DATABASE` function for the Lambda and the repository

- **Where:** `DATABASE=staging`; `todos-repository.ts` passes `DATABASE` to `dynamoDbClientConfig` directly.
- **Problem:** The spec says the new function "returns local or staging" and the dev server calls it. It doesn't say whether the repository uses the returned value. Lambda has no `DATABASE`, so the function can't be used there. The function's file location isn't named. The "dev" case in the existing client-config test changes to "staging", but the code treats any non-`local` value as real AWS, so the test change is cosmetic. `api/CLAUDE.md` lists `dev`, which is a doc update the spec names.
- **Why it matters:** Minor for behavior, but the seam in Testing Decisions (item 4) needs a known module path to import.

### F11 - Major - Terms "Seed's Todos" and "six Demo Todos" and the dev server's startup warning text

- **Where:** Seed Staging steps 6; rule 18.
- **Problem:** "Same loop as Reset Local Database" is used, but the reset script's seed data and its IDs aren't named in the spec (only the user story "same IDs"). The text and the way of the startup warning (log line? exit?) aren't given. Staging scenario Thens are empty and "uses the real staging table" can't be observed at a seam in Testing Decisions (only manual step 16).
- **Why it matters:** Rule 18's "warns" and "uses" have no automated seam. Two builders would word and place the warning differently.

### F12 - Major - Rule 6 "unchanged" versus the CloudFront default behavior on headers

- **Where:** The distribution, `/api/*` behavior.
- **Problem:** "The headers the API needs" isn't defined. The `Authorization` header is not forwarded to the origin by default with some origin request policies, and the Host header must not be forwarded to API Gateway. The spec doesn't say which headers (for example `Content-Type`) go through, so POST bodies may break. HTTP API origin path/stage isn't stated either: the API's default stage `$default` or a named stage in the URL.
- **Why it matters:** Two builders could ship a working or a broken `/api` route.

### F13 - Major - Closing check step 8 and 11 and rule 7 differ from the scenario "A page path with a dot"

- **Where:** Testing Decisions manual check step 8; Rule 7.
- **Problem:** Step 8 says 403. With OAC and no `s3:ListBucket` permission, S3 returns 403 for a missing key. The spec doesn't say whether the bucket policy grants `ListBucket` (which would give 404). Rule 7 says only "an error". The test of the function checks only the pass-through.
- **Why it matters:** The expected status in the manual check depends on a policy choice the spec leaves open.
