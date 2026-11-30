# Spec review: reviewer A

## Paraphrase

I would build Staging as the one cloud Environment. It has a private S3 bucket and one CloudFront distribution. A default behavior serves the bucket. A `/api/*` behavior proxies to the HTTP API with no caching. One CloudFront Function runs on every viewer request. When `basic_auth_enabled` is true, it reads `password` from a KeyValueStore. It answers 401 with `WWW-Authenticate: Basic realm="Staging"` and the body "Staging needs a password." unless the Basic header matches. Then it rewrites extension-less non-`/api/` paths to `/index.html`. `pnpm deploy:staging` chains build, `terraform apply` (with its prompt), and a Bash script. The script runs `s3 sync --delete` with cache headers, then one `/*` invalidation, then prints the URL. `pnpm seed:staging` checks the login and the table, asks for `yes`, deletes every Todo, writes the six Seed Todos and prints the counts. The dev server takes `DATABASE=local|staging` through a new exported check function. Last, dev is destroyed and removed.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-3 | No password, a page | 401 with `WWW-Authenticate`, so the sign-in box "Staging" shows |
| 1-3 | No password, the API | 401, body "Staging needs a password." |
| 1-3 | Wrong password | 401, and the sign-in box again |
| 1-3 | Cancel | The page shows "Staging needs a password." |
| 1-3 | Plain HTTP | A redirect to `https://<site>/`. The spec doesn't say the status code. |
| 1-3 | No password set yet | 401, and the sign-in box again |
| 1-3 | The right password | The Home Page shows |
| 1-3 | Normal use | Each change works, with no second sign-in box |
| 4 | A change while a tab is open | The request gets 401 and the sign-in box shows. After `green-cat`, the completion goes through. |
| 5-8 | The home path | `index.html`, the Home Page |
| 5-8 | An unknown page | `index.html`, the NotFound Page, and the URL stays |
| 5-8 | A reload | The Home Page again |
| 5-8 | `/api` with no slash | `index.html`, the NotFound Page |
| 5-8 | A query string | 204 with no body |
| 5-8 | No query string | 400 `invalid_query` |
| 5-8 | An unknown ID | 404 `not_found`. The spec doesn't say what body the PATCH sends. |
| 5-8 | An unknown route | 404 `{"message":"Not Found"}` from API Gateway |
| 5-8 | A missing file | 403 from the bucket |
| 5-8 | A page path with a dot | 403 from the bucket |
| 5-8 | The bucket's own URL | 403 "Access Denied" |
| 9-13 | Everything works | The build, the apply, the sync, the invalidation, then `Staging: <site_url>` |
| 9-13 | A type error | The build fails, and nothing runs in AWS |
| 9-13 | No at the prompt | Terraform exits 1, and nothing is uploaded |
| 9-13 | No AWS login | Terraform fails at its first step, and nothing changes |
| 9-13 | A failed invalidation | The rerun applies with "No changes", syncs, and invalidates |
| 9-13 | A removed file | The sync deletes `assets/old-a1b2.js` from the bucket |
| 9-13 | A new version | The new title shows |
| 14-17 | The warning | The warning text, then the script waits for a line |
| 14-17 | Not quite yes | "Stopped. Nothing changed." The spec doesn't say the exit code. |
| 14-17 | A space after yes | "Stopped. Nothing changed." |
| 14-17 | Test Todos in staging | "Deleted 9 Todos. Wrote 6 Todos." |
| 14-17 | An empty table | "Deleted 0 Todos. Wrote 6 Todos." |
| 14-17 | Two runs | The same six Todos with the same IDs |
| 14-17 | No AWS login | "Not logged in to AWS. Run aws login, then run pnpm seed:staging again." and exit 1 |
| 14-17 | Not deployed | "The table tdl-staging-todos doesn't exist. Run pnpm deploy:staging first." and exit 1 |
| 14-17 | A failure part-way | The SDK's error message, exit 1, no counts. The six Todos come back on a rerun. |
| 18 | Staging | The server uses the real table, with no warning |
| 18 | Staging, no login | `NOT_LOGGED_IN_MESSAGE` at startup, and the server keeps running |
| 18 | The old value | Throws "DATABASE must be local or staging (see .env.example)" |
| 18 | No value | The same throw |
| 19-20 | The check turned off | `index.html` with no password |
| 19-20 | Dev is gone | pnpm says that the script doesn't exist |

## Findings

### F1 - Major - Some rules have no seam that observes them

- **Where:** Testing Decisions, seams 1 to 4, and the closing manual check.
- **Problem:** No seam or manual step observes these behaviors:
  - The plain-HTTP redirect (Rule 1 scenario "Plain HTTP"). The manual check has no step for it.
  - Cancel's page text.
  - The `DATABASE=staging` startup warning and the later credentials-error warning (Rule 18). Seam 4 covers only the refusals.
  - Rule 16's "same IDs". Step 15 runs the seed once with `yes`.
  - The deploy rules that stop a later step after an earlier one fails (rules 9 to 11), apart from step 14.
- **Why it matters:** Two builders could ship different behavior, and no test would show it. The spec says the rules are accepted, yet no check observes them.

### F2 - Major - The exit code after "Stopped. Nothing changed." is not specified

- **Where:** Rule 14, and Seed Staging step 4.
- **Problem:** The spec gives exit code 1 for errors, but not for a declined confirmation. "Exits" could mean 0 or 1.
- **Why it matters:** Two builders ship different exit codes. A script that chains `pnpm seed:staging &&` behaves differently.

### F3 - Major - The PATCH scenario for an unknown ID gives no body

- **Where:** Rule 6, scenario "An unknown ID".
- **Problem:** The given is `PATCH <site>/api/todos/<id>` with no body. The API may check the body (400) before it looks up the Todo (404). The spec doesn't say which comes first, and the Then is `not_found`.
- **Why it matters:** The scenario's result depends on the API's check order, and a builder can't reproduce the 404 without a valid body.

### F4 - Major - The deploy script's two cache-control uploads are not defined

- **Where:** The deploy, script step 1.
- **Problem:** Different `Cache-Control` values for `/assets/` and `index.html` need more than one `s3 sync` or extra flags. The spec doesn't say how the second pass avoids `--delete` removing the first pass's files. It doesn't say which file types besides `index.html` and `/assets/` (such as the favicon) get a header.
- **Why it matters:** Builders could ship a bucket that loses files, or files with different headers. Rule 13 and user story 33 depend on this.

### F5 - Major - The plain-HTTP redirect status and the AWS region are not specified

- **Where:** The distribution; Seed Staging; `DATABASE=staging`.
- **Problem:** "A redirect" has no status code. Seed Staging and the dev server say they use the real DynamoDB, but neither names the region (`us-east-1`), so they use the SDK default. A developer whose AWS profile has another region gets "table doesn't exist".
- **Why it matters:** Two builders could ship different behavior for developers with a different default region.
