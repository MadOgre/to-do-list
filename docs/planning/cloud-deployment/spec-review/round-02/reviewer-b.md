# Spec review: reviewer B

## Paraphrase

I would build Staging as the one cloud Environment. It has a private S3 bucket and one CloudFront distribution with two behaviors: the default behavior reads the bucket, and `/api/*` goes to the HTTP API origin. One CloudFront Function (`cloudfront-js-2.0`) runs on the viewer request of both behaviors. When `basic_auth_enabled` is true, it checks the Basic auth password against the KeyValueStore key `password`. Any failure returns 401 with `WWW-Authenticate: Basic realm="Staging"` and the body "Staging needs a password.". Then `/api/` paths pass unchanged. Paths whose last segment has no dot are rewritten to `/index.html`.

`pnpm deploy:staging` runs the build, then `terraform apply` with its prompt, then a Bash script. The script runs `aws s3 sync --delete` with Cache-Control headers, then one `/*` invalidation, then prints `Staging: <url>`.

`pnpm seed:staging` runs a Node script. It checks the login, then checks that the table exists. It then prints the warning and reads one line. If the line is exactly `yes`, it deletes every Todo, writes `TODOS_SEED`, and prints the counts.

The dev server accepts `DATABASE` as `local` or `staging`, through a new exported function. `.env.example` and the docs change. At the end I destroy dev and remove `infra/envs/dev/` and `deploy:dev`.

The Then columns in the scenario tables are all empty, so I predicted each one below.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-3 | No password, a page | 401 with `WWW-Authenticate: Basic realm="Staging"`. The browser shows the sign-in box. |
| 1-3 | No password, the API | 401, body "Staging needs a password." |
| 1-3 | Wrong password | 401, and the sign-in box shows again. |
| 1-3 | Cancel | The page shows "Staging needs a password." |
| 1-3 | No password set yet | 401 again. |
| 1-3 | The right password | The Home Page loads. |
| 1-3 | Normal use | Each change works, and no second sign-in box shows. |
| 4 | A change while a tab is open | The request gets 401, and the sign-in box shows. After `green-cat`, the completion goes through. |
| 5-8 | The home path | `index.html` loads, and the Home Page shows. |
| 5-8 | An unknown page | `index.html` loads, the URL stays, and the NotFound Page shows. |
| 5-8 | A reload | The Home Page shows again. |
| 5-8 | `/api` with no slash | The spec doesn't say what the user sees. It is a page path, so `index.html` loads, and the router shows the NotFound Page. |
| 5-8 | A query string | 204 with no body. |
| 5-8 | No query string | 400 `invalid_query`. |
| 5-8 | An unknown ID | The API's 404 for an unknown ID. The spec doesn't give the exact body or code. |
| 5-8 | An unknown route | 404 `{"message":"Not Found"}` from API Gateway. |
| 5-8 | A missing file | 403 from the bucket. |
| 5-8 | A page path with a dot | The path passes unchanged, and the bucket answers 403. |
| 5-8 | The bucket's own URL | 403 "Access Denied". |
| 9-13 | Everything works | Build, apply, sync, invalidation, then `Staging: <url>`. |
| 9-13 | A type error | The build fails, and nothing runs in AWS. |
| 9-13 | No at the prompt | "Apply cancelled." and no upload. |
| 9-13 | No AWS login | Terraform fails at its first step, and nothing changes. |
| 9-13 | A failed invalidation | The rerun syncs (a no-op) and invalidates, and it finishes. |
| 9-13 | A removed file | `sync --delete` removes it from the bucket. |
| 9-13 | A new version | The new title shows. |
| 14-17 | The warning | The exact warning text, then it waits for input. |
| 14-17 | Not quite yes | "Stopped. Nothing changed." The exit code is unspecified. |
| 14-17 | A space after yes | "Stopped. Nothing changed." |
| 14-17 | Test Todos in staging | "Deleted 9 Todos. Wrote 6 Todos." |
| 14-17 | An empty table | "Deleted 0 Todos. Wrote 6 Todos." |
| 14-17 | Two runs | The same 6 Todos with the same IDs. |
| 14-17 | No AWS login | The not-logged-in message, exit code 1, and no warning shown. |
| 14-17 | Not deployed | The table-missing message, exit code 1. |
| 14-17 | A failure part-way | AWS's error message and exit code 1. A rerun gives the 6 Todos. |
| 18 | Staging | The server runs against `tdl-staging-todos`, with no warning. |
| 18 | Staging, no login | `NOT_LOGGED_IN_MESSAGE` is printed, and the server keeps running. |
| 18 | The old value | The server stops with "DATABASE must be local or staging (see .env.example)". |
| 18 | No value | The same error. |
| 19-20 | The check turned off | `index.html` is served with no password. |
| 19-20 | Dev is gone | pnpm says that the script doesn't exist. |

## Findings

### F1 - Major - Exit code when Seed Staging is stopped

- **Where:** Rule 14, Seed Staging step 4, and the scenarios "Not quite yes" and "A space after yes".
- **Problem:** The spec says the script "prints 'Stopped. Nothing changed.' and exits". It gives no exit code for this case. It gives code 1 for every other stop (the login, the table and AWS errors).
- **Why it matters:** One builder exits with 0 and another with 1. A script or a test that checks the exit code sees a different result.

### F2 - Major - Errors from the pre-warning checks other than "not logged in" and "no table"

- **Where:** Rule 17, Seed Staging steps 1 and 2.
- **Problem:** Step 1 says "if the credentials can't load, or AWS rejects them". Step 2 says "if not (the table exists)". The spec doesn't say which AWS call detects each case. It also doesn't say what happens when the table check fails for another reason, such as AccessDenied or a network error. "On any AWS error after `yes`" covers only the errors after the confirmation.
- **Why it matters:** One builder reports a network error as "table doesn't exist". Another prints the AWS message. Another reports it as "not logged in".

### F3 - Major - Cache-Control for files other than `/assets/*` and `index.html`

- **Where:** The deploy, script step 1, and user story 33.
- **Problem:** Only the fingerprinted files in `/assets/` (one year) and `index.html` (`no-cache`) are specified. Other files in `frontend/dist` (a favicon, `robots.txt`, other public files) get no rule. It is also unclear whether "fingerprinted" means "everything under `assets/`".
- **Why it matters:** Builders could ship no header for these files, `no-cache`, or a year. A stale favicon or a long-cached unhashed file would then show up differently after a deploy.

### F4 - Major - Edge cases of the function's auth parsing and path rule

- **Where:** The CloudFront Function, steps 1 and 3.
- **Problem:** "Scheme isn't `Basic`" doesn't say whether the match is case-sensitive, although RFC 7617 makes the scheme case-insensitive. It doesn't say how the function treats a decoded value that is not valid UTF-8. It also doesn't say which path counts as "the last segment" in two cases: a trailing slash (`/foo/`) and a leading-dot name (`/.well-known`).
- **Why it matters:** `basic` versus `Basic` gives 401 in one build and 200 in another. A path such as `/foo/` or `/.well-known` goes to `index.html` or to the bucket's 403, depending on the builder.

### F5 - Major - The `/api` scenario has no observable result in the closing check

- **Where:** Rule 5, the scenario "`/api` with no slash", Testing Decisions, and the closing manual check.
- **Problem:** Rule 5 says `/api` is a page path. The function test covers the rewrite, but the closing check has no step that opens `<site>/api`. The spec doesn't say what the user sees, so I inferred that the app loads and shows the NotFound Page.
- **Why it matters:** The Then isn't a stated value. Someone could build `/api` to reach the API or to return 404.

### F6 - Major - A rerun after a failed deploy when `apply` has no changes

- **Where:** Rules 9 and 12, and user story 9.
- **Problem:** The spec doesn't say what happens if `terraform apply` exits successfully with "No changes". It also doesn't say what happens if the bucket or the distribution IDs are not in the outputs yet. Rule 10 says a "no" stops the deploy, but the spec doesn't say whether Terraform's non-zero exit is what stops it.
- **Why it matters:** The chain (`&&` or not) and the script's reads of the outputs decide whether the rerun of rule 12 finishes. The spec doesn't define this behavior.

### F7 - Major - Dev server startup warning mentions the startup check only

- **Where:** Rule 18 and `api/dev/server.ts`.
- **Problem:** The spec says the dev server "warns at startup" and reuses `NOT_LOGGED_IN_MESSAGE`. The existing code checks `usesAws` both at startup and while handling a request (`isCredentialsError`). The spec says `usesAws` applies to `staging` "as it applies to `dev` today". It doesn't say that the per-request message also changes to `staging`. It doesn't say whether the "no value" refusal fires at import time, before the server starts.
- **Why it matters:** A builder who changes only the startup check leaves the later per-request message broken for `staging`.
