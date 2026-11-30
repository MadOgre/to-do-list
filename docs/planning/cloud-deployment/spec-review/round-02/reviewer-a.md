# Spec review: reviewer A

## Paraphrase

I would build a Staging Environment that replaces dev.

- **Terraform.** A new `infra/envs/staging/` configuration calls the app module with `environment = "staging"` and `basic_auth_enabled = true`. The module gains a private S3 bucket (OAC, no ListBucket), one CloudFront distribution and one CloudFront Function. The distribution has a default behavior to the bucket and a `/api/*` behavior to the HTTP API. The function runs on viewer-request for both behaviors. A KeyValueStore holds the key `password`, and Terraform leaves it empty.
- **The function.** When the check is on, it reads `password` and checks the Basic header, ignoring the user name. Any failure, an empty or missing key included, gives 401 with `WWW-Authenticate: Basic realm="Staging"` and the body "Staging needs a password.". Then `/api/` paths pass unchanged. A path with no dot in its last segment is rewritten to `/index.html`.
- **The deploy.** `pnpm deploy:staging` runs `pnpm build`, then `terraform apply` with its prompt, then a new `bin/` script. The script runs `aws s3 sync --delete` with cache headers, then one `/*` invalidation, then prints `Staging: <url>`.
- **Seed Staging.** `pnpm seed:staging` checks the AWS login, then checks the table, then shows the warning. It continues only on exactly `yes`. It then deletes all Todos, writes `TODOS_SEED`, and prints the counts.
- **`DATABASE`.** An exported function validates `DATABASE` (`local` or `staging`) and throws otherwise. The dev server uses it.
- **Dev removal and docs.** Dev is destroyed last, with its folder and `deploy:dev` removed. The docs are updated.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-3 | No password, a page | 401, `WWW-Authenticate: Basic realm="Staging"`, body "Staging needs a password."; the browser shows the "Staging" sign-in box |
| 1-3 | No password, the API | 401 with body "Staging needs a password."; no Todos |
| 1-3 | Wrong password | 401 with the same header, so the sign-in box shows again |
| 1-3 | Cancel | The page shows "Staging needs a password." |
| 1-3 | No password set yet | 401 again (empty store) |
| 1-3 | The right password | The request passes; the Home Page shows |
| 1-3 | Normal use | Every call works; no second sign-in box |
| 4 | A change while a tab is open | 401 on the next request; the sign-in box shows; after `green-cat` the change goes through |
| 5-8 | The home path | `index.html` (Home Page), URL unchanged |
| 5-8 | An unknown page | `index.html`; the router shows the NotFound Page |
| 5-8 | A reload | The Home Page again |
| 5-8 | `/api` with no slash | A page path: `index.html` loads and the router shows the NotFound Page |
| 5-8 | A query string | 204 with no body; completed Todos deleted |
| 5-8 | No query string | 400 with `invalid_query` |
| 5-8 | An unknown ID | The API's 404 for the Todo, through CloudFront unchanged |
| 5-8 | An unknown route | 404 `{"message":"Not Found"}` from API Gateway |
| 5-8 | A missing file | 403 from the bucket |
| 5-8 | A page path with a dot | 403 from the bucket (no rewrite) |
| 5-8 | The bucket's own URL | 403 "Access Denied" |
| 9-13 | Everything works | Build, plan, `yes`, upload, invalidation, then `Staging: <url>` |
| 9-13 | A type error | The build fails and nothing else runs; no AWS change |
| 9-13 | No at the prompt | "Apply cancelled."; nothing is uploaded |
| 9-13 | No AWS login | Terraform fails at its first step; nothing changes |
| 9-13 | A failed invalidation | The first run exits non-zero; the rerun finishes the invalidation |
| 9-13 | A removed file | The file is gone from the bucket (`--delete`) |
| 9-13 | A new version | The new title shows |
| 14-17 | The warning | The exact warning, then it waits for a line |
| 14-17 | Not quite yes | "Stopped. Nothing changed."; nothing changes |
| 14-17 | A space after yes | "Stopped. Nothing changed." |
| 14-17 | Test Todos in staging | "Deleted 9 Todos. Wrote 6 Todos." |
| 14-17 | An empty table | "Deleted 0 Todos. Wrote 6 Todos." |
| 14-17 | Two runs | The same six Todos with the same IDs |
| 14-17 | No AWS login | The "Not logged in to AWS..." message, exit 1, no warning |
| 14-17 | Not deployed | The "The table ... doesn't exist..." message, exit 1, no warning |
| 14-17 | A failure part-way | The spec doesn't say: the output when the network drops is not a value. Rule 17 says "AWS's error message", exit 1. A network error may have no AWS message. |
| 18 | Staging | The server starts on the staging table with no warning |
| 18 | Staging, no login | The `NOT_LOGGED_IN_MESSAGE` is printed at startup and the server keeps running |
| 18 | The old value | Throws "DATABASE must be local or staging (see .env.example)" |
| 18 | No value | The same throw |
| 19-20 | The check turned off | `index.html` is served with no password |
| 19-20 | Dev is gone | pnpm says the script doesn't exist |

## Findings

### F1 - Major - Viewer protocol policy is not set

- **Where:** Implementation Decisions, The distribution.
- **Problem:** The spec doesn't say what happens to `http://<site>` requests. A builder can redirect to HTTPS, allow HTTP, or serve HTTPS only.
- **Why it matters:** The Staging Password travels in a Basic header. With HTTP allowed, it travels in clear text. Two builders ship different behavior for the same URL.

### F2 - Major - The default behavior's caching and methods are not set

- **Where:** Implementation Decisions (the default behavior). Also story 33 and rule 13.
- **Problem:** Only the `/api/*` behavior names its cache and request policies. The default behavior names none, and it names no allowed methods. Whether `Cache-Control: no-cache` on `index.html` and one year on `/assets/` take effect depends on the caching policy. The same applies to whether the S3 `Cache-Control` headers are honored, and to whether CloudFront compresses.
- **Why it matters:** One builder picks `CachingDisabled` or a short default TTL, and the other picks `CachingOptimized`. "Fast pages" and "never stale" then differ. Methods on page paths (a `POST /`) differ too.

### F3 - Major - The Seed Staging partial-failure Then is not a value

- **Where:** Rule 17, scenario "A failure part-way", and the Seed Staging step "On any AWS error after `yes`".
- **Problem:** A network drop is often an SDK or Node error with no AWS message. The spec says "prints AWS's error message". The "Then" says only "can hold fewer Todos". It doesn't say whether the script prints partial counts, or whether it wraps non-AWS errors.
- **Why it matters:** Two builders print different text for the same failure. No test can observe the scenario, because no seam covers it.

### F4 - Major - Some stated behaviors have no seam and no manual step

- **Where:** Testing Decisions, seams 1 to 4 and the closing check. Rules 9 (type error), 12 (failed invalidation), 17 (the AWS-error exit) and 18 (the startup warning, "Staging, no login").
- **Problem:** The "Staging, no login" scenario needs the dev server to print the warning and keep running. No seam observes this (seam 4 covers only refusals). Step 16 of the closing check runs logged in. The type-error and failed-invalidation scenarios are not in the closing check either. The spec admits it can't force the expired-session rules (11 and 17), but it gives no check for the others.
- **Why it matters:** A builder could ship these behaviors untested, or ship them wrong, with the checks all green.
