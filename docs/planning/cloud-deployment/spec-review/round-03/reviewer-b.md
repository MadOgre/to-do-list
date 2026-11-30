# Spec review: reviewer b

I could not write the report file with my tools, so the full report is below. The path you gave is /mnt/c/Users/msemko/agentic-playground/to-do-list/docs/planning/cloud-deployment/spec-review/round-03/reviewer-b.md.

## Paraphrase

I would build seven pieces.

- **Terraform:** a new `infra/envs/staging` configuration. It calls the app module with `environment = "staging"` and `basic_auth_enabled = true`.
- **Module additions:** a private S3 bucket behind Origin Access Control, one CloudFront distribution and an empty KeyValueStore.
  - The distribution has a default behavior to the bucket, and an `/api/*` behavior to the HTTP API with no caching.
  - Both behaviors redirect HTTP to HTTPS.
  - The distribution has no custom error responses.
- **The CloudFront Function:** one function on every viewer request.
  - It checks Basic auth against the KeyValueStore key `password` and ignores the user name.
  - On failure it returns 401 with `WWW-Authenticate: Basic realm="Staging"` and the body "Staging needs a password."
  - It passes `/api/` paths through.
  - It rewrites paths whose last segment has no dot to `/index.html`.
- **`pnpm deploy:staging`:** `pnpm build && terraform apply && bin/<script>`. The script runs `aws s3 sync --delete`, with cache headers, then one `/*` invalidation, then prints `Staging: <url>`.
- **`pnpm seed:staging`:**
  - It checks the AWS login, then checks that the table exists.
  - It prints the warning and reads one line. Only an exact `yes` continues.
  - It deletes every Todo, rewrites the six Demo Todos, then prints the counts.
  - It has an exported confirmation function.
- **`DATABASE`:** an exported function accepts `local` or `staging`, and throws for anything else. The dev server uses it, and the login warnings apply to `staging`.
- **Cleanup:** docs, then destroy dev and remove `deploy:dev`.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-3 | No password, a page | 401, the "Staging" sign-in box, and nothing from the bucket |
| 1-3 | No password, the API | 401, `WWW-Authenticate: Basic realm="Staging"`, body "Staging needs a password." |
| 1-3 | Wrong password | 401 again, and the box shows again |
| 1-3 | Cancel | The page shows "Staging needs a password." |
| 1-3 | Plain HTTP | A redirect to `https://<site>/`. The spec doesn't give the status code. CloudFront uses 301. |
| 1-3 | No password set yet | 401 |
| 1-3 | The right password | The Home Page shows |
| 1-3 | Normal use | The Todo is added, completed and cleared, with no second box |
| 4 | A change while a tab is open | The request gets 401 and the box shows. After `green-cat` is typed, the change goes through. |
| 5-8 | The home path | `index.html`, so the Home Page shows |
| 5-8 | An unknown page | `index.html`, so the NotFound Page shows and the URL stays |
| 5-8 | A reload | The Home Page shows |
| 5-8 | `/api` with no slash | `index.html`, so the NotFound Page shows |
| 5-8 | A query string | 204 with no body |
| 5-8 | No query string | 400 `invalid_query` |
| 5-8 | An unknown ID | The spec doesn't say. See F1: the handler checks the body before the lookup, so a PATCH with no body gets 400, not 404. |
| 5-8 | An unknown route | API Gateway's 404 `{"message":"Not Found"}` |
| 5-8 | A missing file | 403 from the bucket |
| 5-8 | A page path with a dot | 403 from the bucket |
| 5-8 | The bucket's own URL | 403 "Access Denied" |
| 9-13 | Everything works | Build, apply, upload, one invalidation, then `Staging: <url>` |
| 9-13 | A type error | The build fails and nothing runs after it |
| 9-13 | No at the prompt | Terraform exits 1, the chain stops and nothing is uploaded |
| 9-13 | No AWS login | Terraform fails at its first step and AWS is unchanged |
| 9-13 | A failed invalidation | The rerun shows "No changes" with exit 0, then syncs and invalidates again |
| 9-13 | A removed file | `--delete` removes it from the bucket |
| 9-13 | A new version | The new title shows |
| 14-17 | The warning | The exact warning text, then it waits for input |
| 14-17 | Not quite yes | "Stopped. Nothing changed." |
| 14-17 | A space after yes | "Stopped. Nothing changed." |
| 14-17 | Test Todos in staging | "Deleted 9 Todos. Wrote 6 Todos." |
| 14-17 | An empty table | "Deleted 0 Todos. Wrote 6 Todos." |
| 14-17 | Two runs | The same six Todos with the same IDs |
| 14-17 | No AWS login | The "Not logged in" message and exit 1 |
| 14-17 | Not deployed | The "table doesn't exist" message and exit 1 |
| 14-17 | A failure part-way | The SDK's error message, exit 1 and no counts |
| 18 | Staging | The server starts and uses the staging table, with no warning |
| 18 | Staging, no login | `NOT_LOGGED_IN_MESSAGE` at startup, and the server keeps running |
| 18 | The old value | It throws "DATABASE must be local or staging (see .env.example)" |
| 18 | No value | The same throw |
| 19-20 | The check turned off | `/anything` is rewritten to `/index.html` with no 401 |
| 19-20 | Dev is gone | pnpm says the script doesn't exist |

## Findings

### F1 - Blocker - The "unknown ID" scenario can't give a 404
- **Where:** Rule 6 and the scenario "An unknown ID" (`PATCH <site>/api/todos/019ac000-9999-7000-8000-000000000000`).
- **Problem:** The scenario gives no request body. `api/src/resources/todos/route-handlers/set-todo-completed.ts` checks the ID, then calls `readJsonBody`, and only then looks up the Todo. A PATCH with no body therefore gets 400, not the 404 `not_found` that rule 6 promises.
- **Why it matters:** The builder can't reproduce the scenario as written. One builder sends a body such as `{completed:true, version:1}` and gets 404. Another sends nothing and gets 400.

### F2 - Major - No seam observes the HTTP-to-HTTPS redirect
- **Where:** Rule 1 ("Plain HTTP"), the CloudFront viewer protocol policy, and Testing Decisions.
- **Problem:** Neither the vm test nor the closing checklist runs an `http://` request. The redirect status (301 or 302) is not stated, and the manual check lacks a step for it.
- **Why it matters:** Builders can ship different behavior with no check to catch it. They might set `allow-all`, or rely on a Function-side redirect that the spec says never runs.

### F3 - Major - If the browser doesn't re-prompt for XHR, rule 4 has no fallback
- **Where:** Rules 3 and 4, and user story 23.
- **Problem:** The spec relies on the browser showing the Basic sign-in box for the app's own axios (XHR) `/api` requests. It defers confirmation to manual step 12 and gives no behavior to build if the browser doesn't show the box.
- **Why it matters:** If step 12 fails, the builder must guess a frontend change. The spec says the frontend doesn't change.

### F4 - Major - The Seed Staging AWS region and profile are unspecified
- **Where:** Seed Staging, step 1 and the rule "It uses the real DynamoDB".
- **Problem:** The script reads no `.env` for the table. The spec doesn't say which region it uses (`us-east-1`, or the SDK default from the environment), and it doesn't say how it checks the login. It says only that the credentials "can't load, or AWS rejects them". It doesn't name the call that detects a rejection, or the error names. The dev server's `CREDENTIALS_ERROR_NAMES` could serve, but the spec doesn't point to it.
- **Why it matters:** If the developer's default region differs, the script reports "table doesn't exist". An expired session shows as an unhandled SDK message in one build and as the "Not logged in" message in another.

### F5 - Major - Cache-Control for files other than `/assets/` and `index.html`
- **Where:** The deploy script, step 1, and user story 33.
- **Problem:** Only `/assets/` files (one year) and `index.html` (`no-cache`) are specified. Other files in `frontend/dist/`, such as a favicon or other `public/` files, get no rule.
- **Why it matters:** Builders will ship different headers. Some files could stay stale for a long time after a deploy, or have no header at all.

### F6 - Major - Auth edge cases the vm test must check are open
- **Where:** The CloudFront Function, step 1.
- **Problem:** The spec doesn't say how to decode a base64 value that holds non-ASCII or UTF-8 characters, or how to treat an `Authorization` header that is present twice or has extra whitespace after `Basic`.
- **Why it matters:** The vm test's Thens depend on these choices. Two builders could accept or reject the same header.
