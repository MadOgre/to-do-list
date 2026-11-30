# Spec: Cloud deployment

**Status:** ready-for-agent

Source: `INTENT.md`, `decisions.md` (rounds 1 to 6) and ADRs 0004, 0005 and 0006. Where this spec and `decisions.md` disagree, `decisions.md` wins: tell the developer.

## Problem Statement

The developer can run the app only on their own machine. The dev Environment in AWS has the API only: no frontend is online, so nobody can try the whole app in a browser. Nothing keeps random people out of an online copy, and no command deploys the frontend. The developer also has no quick way to put the Demo Todos into an online Environment.

## Solution

Staging is the one cloud Environment, and it replaces dev. The developer runs `pnpm deploy:staging`. The command builds both packages, applies the Terraform, uploads the frontend and clears CloudFront's saved copies. The whole app (the frontend and the API) then works at one CloudFront URL, behind the Staging Password.

- A private S3 bucket holds the built frontend. Only CloudFront can read the bucket.
- One CloudFront distribution sends `/api/*` to the HTTP API, and every other path to the bucket. The frontend keeps calling the relative path `/api`.
- One CloudFront Function runs on every path. The function checks the Staging Password from a CloudFront KeyValueStore. The function also sends page paths without a file extension to `index.html`.
- `pnpm seed:staging` (Seed Staging) replaces every Todo in the staging table with the six Demo Todos, after a warning and a `yes`.
- Locally, `DATABASE=staging` replaces `DATABASE=dev`.
- In the last step, dev's resources are destroyed in AWS, and `infra/envs/dev/` and `pnpm deploy:dev` go away.

## User Stories

### Deploying

1. As the developer, I want one command, `pnpm deploy:staging`, so that I can put the whole app online without separate steps.
2. As the developer, I want the deploy to build the API and the frontend first, so that a type error stops the deploy before anything changes in AWS.
3. As the developer, I want to see Terraform's plan and type `yes` myself, so that I see every change to the infrastructure before it happens.
4. As the developer, I want the deploy to stop and upload nothing when I type anything but `yes`, so that a cancelled plan changes nothing.
5. As the developer, I want the deploy to stop at Terraform's first step when my AWS session has expired, so that a missing login changes nothing.
6. As the developer, I want the deploy to upload only the changed files and remove the old ones, so that the bucket holds exactly the current build.
7. As the developer, I want the deploy to clear CloudFront's saved copies, so that every visitor gets the new version within a few minutes.
8. As the developer, I want the deploy to print the staging URL at the end, so that I can open the site at once.
9. As the developer, I want a rerun to finish a deploy that failed during the upload or the invalidation, so that the deploy is safe to repeat.
10. As the developer, I want a failed step to stop every later step, so that a broken build never reaches AWS.
11. As the developer, I want two deploys never to run at once, so that the Terraform state stays consistent.

### The Staging Password

12. As the developer, I want every path on the staging URL to ask for the Staging Password, so that random people see nothing of Staging.
13. As the developer, I want `/api/*` to ask for the Staging Password too, so that nobody reads or changes the Todos through CloudFront without the password.
14. As a visitor without the password, I want the browser's sign-in box, named "Staging", so that I know the site needs a password.
15. As a visitor who presses Cancel, I want the page to say "Staging needs a password.", so that I know why I see nothing.
16. As a script that calls `/api/todos` without a password, I want a 401 with the body "Staging needs a password.", so that no Todos come back.
17. As a visitor with a wrong password, I want the sign-in box again, so that I can try again.
18. As a visitor with the right password, I want any user name, or none, to work, so that I need to remember only the password.
19. As a visitor with the right password, I want the app to work as it does locally, with no second sign-in box, so that the password doesn't get in the way.
20. As the developer, I want to put the password in by hand with two AWS CLI commands, so that the password never appears in git, in the function code or in the Terraform state.
21. As the developer, I want an empty KeyValueStore to let nobody in, so that a missing password is a safe failure.
22. As the developer, I want a password change to take effect within seconds, with no deploy, so that I can change the password quickly.
23. As a visitor with an open tab, I want the sign-in box again after a password change, so that I can type the new password and continue.
24. As the developer, I want a module setting that turns the password check off, so that production can serve the app without a password later.

### Hosting

25. As a visitor, I want `<site>/` to show the Home Page, so that the site opens normally.
26. As a visitor, I want a deep link, such as `<site>/anything`, to load the app, so that the router shows the Page or the NotFound Page.
27. As a visitor, I want a reload on any page path to work, so that F5 doesn't break the app.
28. As the developer, I want a missing file, such as `/assets/missing.js`, to get an error from the bucket and not `index.html`, so that a missing script fails visibly.
29. As the developer, I want `/api/` paths to reach the API unchanged, with their query strings, so that Clear Completed and every other route work as they do from the API Gateway URL.
30. As the developer, I want the API's errors to come back through CloudFront unchanged, so that the API's responses and outcome codes stay the same.
31. As the developer, I want an unknown `/api/` route to get API Gateway's own 404, not `index.html`, so that the API's 404 stays visible.
32. As the developer, I want the bucket's own S3 URL to answer "Access Denied", so that nobody gets around the Staging Password.
33. As a visitor, I want `index.html` never to be stale, and the fingerprinted files to stay cached for a year, so that pages load fast and show the new version after a deploy.

### Seed Staging

34. As the developer, I want `pnpm seed:staging` to be a separate command from `pnpm db:reset`, so that the local reset never reaches AWS.
35. As the developer, I want Seed Staging to warn me that it deletes every Todo in `tdl-staging-todos`, so that I know it changes real data in AWS.
36. As the developer, I want Seed Staging to continue only when I type exactly `yes`, so that `y`, `YES` or Enter change nothing.
37. As the developer, I want Seed Staging to leave exactly the six Demo Todos, so that Staging always looks the same as the design after a run.
38. As the developer, I want Seed Staging to print how many Todos it deleted and wrote, so that I see what changed.
39. As the developer, I want two runs to leave the same six Todos with the same IDs, so that Seed Staging is safe to repeat.
40. As the developer, I want Seed Staging to stop before the warning when I'm not logged in to AWS, so that I know to run `aws login`.
41. As the developer, I want Seed Staging to stop before the warning when the staging table doesn't exist, so that I know to run `pnpm deploy:staging` first.
42. As the developer, I want a rerun after a failure part-way to give the six Demo Todos, so that a network drop isn't a lasting problem.

### Local development

43. As the developer, I want `DATABASE=staging` to make the local dev server use the real staging table, so that I can test locally against Staging's data.
44. As the developer, I want the dev server to warn at startup when I'm not logged in to AWS with `DATABASE=staging`, so that I know why the todos routes fail.
45. As the developer, I want the dev server to refuse `DATABASE=dev`, any other value and a missing value, so that nobody reaches AWS without meaning to.
46. As the developer, I want `.env.example` to say that `DATABASE=staging` changes Staging's real data, and to name `tdl-staging-todos`, so that I choose the setting knowingly.
47. As the developer, I want `pnpm dev` and `pnpm db:reset` to work as they do today, so that local work never needs AWS.

### Replacing dev and the docs

48. As the developer, I want dev to keep running until Staging works, so that a working Environment exists the whole time.
49. As the developer, I want dev's resources destroyed in AWS after my yes, and `infra/envs/dev/` and `pnpm deploy:dev` removed, so that only one cloud Environment exists.
50. As the developer, I want the docs to describe Staging, the deploy, the password commands and Seed Staging, so that I can do each task without reading the code.
51. As an agent that reads the code map, I want `infra/CLAUDE.md` and `docs/structure.md` to name the new resources and files, so that I find them quickly.

## Behavior

The developer accepted these 20 rules and their scenarios (`decisions.md`, Rules and Scenarios). In the tables, the Staging Password is `orange-cat`, and `<site>` stands for the staging CloudFront URL.

### Rules 1 to 3: the Staging Password

1. Every path on the staging CloudFront URL asks for the Staging Password, the pages and `/api/*` alike. Without the right password, the answer is 401, and the browser shows its sign-in box. Nothing from the bucket or the API comes back.
2. While the KeyValueStore holds no password, every request gets 401.
3. With the right password, the app works as it does locally. The browser sends the password with the app's own `/api` requests, so no second prompt shows.

| Scenario | Given | Then |
| --- | --- | --- |
| No password, a page | a fresh browser opens `<site>/` | 401, and the browser shows its sign-in box, named "Staging" |
| No password, the API | `curl <site>/api/todos`, with no password | 401, with the body "Staging needs a password." No Todos come back |
| Wrong password | the password `orange-dog` | 401, and the sign-in box shows again |
| Cancel | you press Cancel in the sign-in box | the page shows "Staging needs a password." |
| Plain HTTP | a fresh browser opens `http://<site>/` | CloudFront redirects to `https://<site>/`, and the browser then shows its sign-in box, named "Staging" |
| No password set yet | the KeyValueStore has no `password` key, and you type `orange-cat` | 401 |
| The right password | you type any user name, such as `me`, or none, and `orange-cat` | the Home Page shows the Todos from the staging table |
| Normal use | after you sign in, you add the Todo "Buy milk", complete it, then press "Clear Completed" | each change works, and no second sign-in box shows |

### Rule 4: a password change takes effect within seconds

4. A password change takes effect within seconds, with no deploy. A tab that is already open gets 401 on its next request, and the browser shows the sign-in box again. The browser shows the box for the app's own `/api` requests too, because each 401 carries `WWW-Authenticate: Basic realm="Staging"`. The frontend doesn't change. Step 12 of the closing manual check confirms this browser behavior.

| Scenario | Given | Then |
| --- | --- | --- |
| A change while a tab is open | the password changes from `orange-cat` to `green-cat`, and you then complete a Todo in an open tab | the browser shows the sign-in box. After you type `green-cat`, the change goes through |

### Rules 5 to 8: the paths

5. A page path without a file extension, such as `/` or `/anything`, loads `index.html`. The rewrite changes only the file that CloudFront fetches from the bucket. The browser keeps its URL, so the app's router reads the original path and shows the Page, or the NotFound Page. `/api` with no slash is a page path, because only paths that start with `/api/` go to the API. So `<site>/api` loads `index.html`, and the app shows its NotFound Page, as for any unknown page.
6. A path under `/api/` goes to the API unchanged, with its query string. The API's answers, its errors among them, come back as they do from the API Gateway URL. For example, Clear Completed Todos answers 204 with no body (`noContent` in the API's response helpers). A Todo ID that doesn't exist gets the API's 404, with the outcome `not_found`, if the rest of the request is valid. The API checks the body before it looks up the Todo, so a PATCH with no body gets 400 `invalid_body` first.
7. A path with a file extension but no such file gets 403 from the bucket, not `index.html`. The bucket answers 403, not 404, because the bucket policy lets CloudFront read objects (`s3:GetObject`) but not list them.
8. The bucket's own S3 URL answers "Access Denied".

| Scenario | Given | Then |
| --- | --- | --- |
| The home path | `<site>/` | the Home Page |
| An unknown page | `<site>/anything` | the app's NotFound Page |
| A reload | you press F5 on `<site>/` | the Home Page again |
| `/api` with no slash | `<site>/api` | the app's NotFound Page, because `/api` with no slash isn't under `/api/` |
| A query string | `DELETE <site>/api/todos?completed=true` | 204, and the Completed Todos are gone |
| No query string | `DELETE <site>/api/todos` | 400, with the outcome `invalid_query`, the same as from the API Gateway URL |
| An unknown ID | `PATCH <site>/api/todos/019ac000-9999-7000-8000-000000000000`, with the body `{"completed":true,"version":1}` | 404, with the outcome `not_found` |
| An unknown route | `GET <site>/api/nope` | 404, with API Gateway's own body `{"message":"Not Found"}`, not `index.html` |
| A missing file | `<site>/assets/missing.js` | 403 from the bucket, not `index.html` |
| A page path with a dot | `<site>/my.page` | 403, because a dot looks like a file extension. The app has no such Page today |
| The bucket's own URL | `https://<bucket>.s3.amazonaws.com/index.html` | 403, "Access Denied" |

### Rules 9 to 13: the deploy

9. `pnpm deploy:staging` builds the API and the frontend, runs `terraform apply` with its prompt, runs `aws s3 sync --delete`, makes one invalidation of `/*`, then prints the staging URL. A failed step stops every later step.
10. If the developer types anything but `yes` at Terraform's prompt, the deploy stops, and the deploy uploads nothing.
11. If the developer isn't logged in to AWS, the deploy stops at Terraform's first step, and nothing changes in AWS.
12. A rerun after a failed upload or invalidation finishes the job.
13. Within a few minutes of a deploy, every visitor gets the new version.

| Scenario | Given | Then |
| --- | --- | --- |
| Everything works | you run `pnpm deploy:staging`, and type `yes` | the deploy ends with the line `Staging: <site>` |
| A type error | the frontend has a type error | the build fails with `tsc`'s message. Terraform doesn't start, and nothing changes in AWS |
| No at the prompt | you type `no` at Terraform's prompt | Terraform prints "Apply cancelled.", and the deploy stops. Nothing is uploaded |
| No AWS login | your AWS session has expired | Terraform fails before the prompt, with AWS's credential error. Nothing changes in AWS |
| A failed invalidation | the invalidation fails, then you run `pnpm deploy:staging` again | Terraform shows "No changes", the upload copies no changed file, and the invalidation runs |
| A removed file | the new build no longer has `assets/old-a1b2.js` | the upload deletes `assets/old-a1b2.js` from the bucket |
| A new version | you deploy a change to the page title, then wait 5 minutes | a reload at `<site>/` shows the new title |

### Rules 14 to 17: Seed Staging

14. `pnpm seed:staging` first shows this warning: "This deletes every Todo in the AWS table tdl-staging-todos, then writes the 6 Demo Todos. Type yes to continue:". Then it waits for the developer to type `yes`. Anything else stops it with "Stopped. Nothing changed.", and nothing changes.
15. After `yes`, Seed Staging deletes every Todo in the staging table, writes the six Demo Todos and prints "Deleted N Todos. Wrote 6 Todos.", where N is the number of Todos that it deleted.
16. Two runs in a row leave the same six Demo Todos. The Demo Todos come from the Seed (`TODOS_SEED`, which Reset Local Database also uses), and each one has a fixed ID there.
17. If the developer isn't logged in to AWS, or Staging isn't deployed yet, Seed Staging stops before the warning, and deletes nothing. With no login, it prints "Not logged in to AWS. Run aws login, then run pnpm seed:staging again.". With no table, it prints "The table tdl-staging-todos doesn't exist. Run pnpm deploy:staging first.". On any other error, before or after `yes`, it prints the error's own message and exits with code 1. The error's message comes from the AWS SDK, which also reports network errors. Seed Staging then prints no counts. An error before `yes` deletes nothing. After an error that comes after `yes`, Staging can hold fewer Todos, and a rerun gives the six Demo Todos.

| Scenario | Given | Then |
| --- | --- | --- |
| The warning | you run `pnpm seed:staging` | the warning: "This deletes every Todo in the AWS table tdl-staging-todos, then writes the 6 Demo Todos. Type yes to continue:" |
| Not quite yes | you type `y`, or `YES`, or press Enter | "Stopped. Nothing changed.", and the table stays as it was |
| A space after yes | you type `yes ` (with a space), or the input closes with no line | "Stopped. Nothing changed.", and the table stays as it was |
| Test Todos in staging | staging has the 6 Demo Todos and 3 test Todos, and you type `yes` | "Deleted 9 Todos. Wrote 6 Todos.", and staging has the 6 Demo Todos only |
| An empty table | staging has no Todos, and you type `yes` | "Deleted 0 Todos. Wrote 6 Todos." |
| Two runs | you run Seed Staging twice | after each run, the same 6 Todos, with the same IDs from the Seed |
| No AWS login | your AWS session has expired | "Not logged in to AWS. Run aws login, then run pnpm seed:staging again." No warning, nothing deleted |
| Not deployed | the table `tdl-staging-todos` doesn't exist | "The table tdl-staging-todos doesn't exist. Run pnpm deploy:staging first." No warning, nothing deleted |
| A failure part-way | the network drops after 3 of 9 deletes | AWS's error message, and the exit code 1. Staging can then hold fewer Todos. A rerun gives the 6 Demo Todos |

### Rule 18: `DATABASE=staging`

18. With `DATABASE=staging`, the local dev server uses the real staging table, and warns at startup if the developer isn't logged in to AWS. The warning is the dev server's existing `NOT_LOGGED_IN_MESSAGE`: "Not logged in to AWS. Run `aws login` in another terminal, then try your request again. If it still fails, restart the server.". The server keeps running after the warning. The dev server refuses `dev`, any other value and a missing value, with "DATABASE must be local or staging (see .env.example)".

| Scenario | Given | Then |
| --- | --- | --- |
| Staging | `DATABASE=staging`, `TODOS_TABLE=tdl-staging-todos`, logged in | `pnpm dev` starts, and the app on port 9000 shows staging's Todos |
| Staging, no login | `DATABASE=staging`, your AWS session has expired | the server starts and prints the not-logged-in warning. The todos routes fail until you log in |
| The old value | `DATABASE=dev` | the server stops with "DATABASE must be local or staging (see .env.example)" |
| No value | `DATABASE` is missing | the same message as for `dev` |

### Rules 19 and 20: the check can be turned off, and dev is gone

19. An Environment with the password check turned off serves the app without a password. Only Staging exists today, and Staging turns the check on.
20. After the last step of the feature, dev's resources are gone from AWS, and `pnpm deploy:dev` and `infra/envs/dev/` no longer exist.

| Scenario | Given | Then |
| --- | --- | --- |
| The check turned off | `basic_auth_enabled = false`, no password, `<site>/anything` | the app's NotFound Page with no sign-in box. The function still rewrites the path, and only skips the password |
| Dev is gone | you run `pnpm deploy:dev` after the last step | pnpm says that the script `deploy:dev` doesn't exist |

### Rule 21: Staging answers at its own domain

21. Staging answers at `https://todos-staging.msemko.com`, with a valid certificate. The CloudFront URL keeps working. The console name `staging.msemko.com` is gone after the deploy (ruling 09).

| Scenario | Given | Then |
| --- | --- | --- |
| The custom domain | a fresh browser opens `https://todos-staging.msemko.com/` | the browser shows no certificate warning, and shows the sign-in box, named "Staging" |
| Plain HTTP on the domain | `http://todos-staging.msemko.com/` | a 301 redirect to `https://todos-staging.msemko.com/` |
| The deploy's URL | `pnpm deploy:staging` ends | the line `Staging: https://todos-staging.msemko.com` |
| The CloudFront URL | `https://d214kmg6sg3gm9.cloudfront.net/` | the sign-in box, named "Staging", as before |
| The old name | `staging.msemko.com`, after the deploy | the name doesn't resolve |

### Guarantees

- **Two deploys never run at once.** Terraform's state lock (`use_lockfile = true`) ensures this. No handling.
- **Every Todo has the Demo Owner.** The app has no logins, and the Repository writes the Demo Owner's ID. If this breaks, nothing changes: Seed Staging deletes every Todo anyway.

## Invariants

This feature keeps each of these behaviors unchanged:

1. `pnpm dev` serves the frontend on port 9000 with the `/api` proxy, and the API on port 3000 against DynamoDB Local.
2. `pnpm db:reset` never reaches AWS. Seed Staging is a separate command.
3. The frontend calls the API at the relative path `/api` (`VITE_API_BASE_URL`). No build for Staging puts a full API URL into the frontend.
4. Each entry in `api/routes.json` makes one API Gateway route, with throttling of 10 requests a second and a burst of 20.
5. The Lambda function keeps its runtime, memory, timeout, env vars and JSON logs. Both log groups keep 14 days.
6. The state stays in the bucket `to-do-list-tfstate-d9a7bc3a`, with one key for each configuration.
7. The monthly budget of 10 USD stays the same.
8. The API's responses and outcome codes stay the same.
9. `pnpm test:e2e` keeps passing, with no change to the end-to-end tests. The tests run with `DATABASE=local` against their own table, `tdl-e2e-todos`, and this feature keeps `local`.

## Implementation Decisions

### The staging configuration

- A new staging configuration copies the dev configuration: the same `backend "s3"` block with the key `envs/staging/terraform.tfstate`, the same provider versions and region (`us-east-1`), and `default_tags` with `environment = "staging"`. It calls the app module once, with `environment = "staging"` and `basic_auth_enabled = true`.
- The configuration outputs `site_url` (the CloudFront URL) and keeps `api_url`.
- The name `dev` appears nowhere in the staging configuration.
- The resource names use the module's existing prefix, `tdl-staging`, such as `tdl-staging-site-` for the bucket.

### The app module

- A new variable, `basic_auth_enabled` (a boolean), turns the password check on or off. It doesn't turn off the path rewrite. The variable defaults to `true`, so an Environment that doesn't set it asks for the Staging Password. Dev's configuration doesn't set it, and the final `terraform destroy` in `infra/envs/dev/` still works without an edit.
- **The bucket.** A private S3 bucket holds the built frontend. Every public access is blocked. AWS adds a random suffix after `tdl-staging-site-`. The bucket policy lets only this CloudFront distribution read the bucket's objects (`s3:GetObject`), through Origin Access Control. The policy doesn't grant `s3:ListBucket`, so a missing file gets 403 (rule 7). No S3 website hosting.
- **The distribution.** One CloudFront distribution with two behaviors:
  - The default behavior reads from the bucket, with `index.html` as the default root object.
  - The `/api/*` behavior sends requests to the HTTP API, with every method and no caching. The origin is the API's own domain, with no origin path, because the API uses the `$default` stage (`aws_apigatewayv2_stage.default`). The behavior forwards the query string and every viewer header except `Host`, so that API Gateway gets its own host name. AWS's managed policies `CachingDisabled` and `AllViewerExceptHostHeader` do this. The API has no authorizer, so it needs no `Authorization` header.
  - Both behaviors use the viewer protocol policy `redirect-to-https`. CloudFront answers an `http://` request with a 301 redirect to the same path on `https://`, before the CloudFront Function runs. So the browser sends the Staging Password only over HTTPS.
  - Price class `PriceClass_100`. The custom domain `todos-staging.msemko.com`, with an ACM certificate (ruling 05 and ruling 09; ticket 09 adds it).
  - No custom error response for the distribution. A custom error response would turn the API's own 404 into `index.html`.
- **The CloudFront Function.** One function, on the viewer request of both behaviors. It uses the `cloudfront-js-2.0` runtime, which can read a KeyValueStore. In order, the function:
  1. If `basic_auth_enabled` is on, reads the key `password` from the KeyValueStore. It checks the password in the `Authorization: Basic …` header, and ignores the user name. The header's value is the scheme `Basic`, then base64 of `user:password`. The function splits at the first colon, because a user name can't hold a colon (RFC 7617), and a password can. The function returns 401 with `WWW-Authenticate: Basic realm="Staging"` and the plain-text body "Staging needs a password." in each of these cases:
     - The header is missing, or its scheme isn't `Basic`, or its value isn't valid base64, or the decoded value has no colon. The function compares the scheme without regard to case, so `basic` also counts as `Basic` (RFC 7617).
     - The password doesn't match the stored value exactly.
     - The key is missing, the stored value is empty, or the read from the store fails. Rule 2 treats a missing password as a safe failure, so these cases let nobody in.
  2. If the path starts with `/api/`, passes the request on unchanged.
  3. If the last path segment has no file extension (no dot), changes the URI to `/index.html`. Otherwise it passes the request on unchanged.
- The function source lives in its own file. Terraform sets the value of `basic_auth_enabled` into the code when it creates the function. The test sets the value the same way (see Testing Decisions).
- **The KeyValueStore.** Terraform creates the store empty, and connects the store to the function. Terraform never writes or reads the password. The staging docs give the two AWS CLI commands that put the password in: one gets the store's ETag, and one puts the key `password`.
- The module outputs what the deploy and the docs need: the site URL, the bucket name, the distribution ID and the store's ARN.
- One comment goes above each resource that isn't obvious. This is the project's first CloudFront code.

### The deploy

- The root `package.json` gets `deploy:staging`. It builds both packages (`pnpm build`, which checks the types), runs `terraform -chdir=infra/envs/staging apply` with Terraform's own prompt (no `-auto-approve`), then runs a new Bash script in `bin/`. The command chains the three steps with `&&`. Terraform exits with code 1 after `no` at its prompt, so the chain stops there (rule 10). After a plan with "No changes", Terraform shows no prompt and exits with code 0, so a rerun goes on to the upload (rule 12).
- The new script follows the style of `bin/setup-local-deps.sh` (named `bin/setup-local-db.sh` before `master` renamed it): `set -euo pipefail` and a usage comment at the top. It reads the bucket name, the distribution ID and `site_url` from the Terraform outputs. It then:
  1. Uploads `frontend/dist/` with `aws s3 sync --delete`. The fingerprinted files in `/assets/` get `Cache-Control` for one year. `index.html` gets `Cache-Control: no-cache`.
  2. Makes one CloudFront invalidation of `/*`.
  3. Prints `Staging: <site_url>`.
- Only the build checks before a deploy: no lint and no unit tests.

### Seed Staging

- A new script, next to the Reset Local Database script, and a root `seed:staging` command that runs it in the API package.
- The script names `tdl-staging-todos` itself, and never reads `TODOS_TABLE` from the root `.env`. It uses the real DynamoDB in `us-east-1`: it makes its client with `dynamoDbClientConfig("staging")`, never `dynamoDbClientConfig("local")`.
- In order, the script:
  1. Checks the AWS login. If the credentials can't load, or AWS rejects them, it prints "Not logged in to AWS. Run aws login, then run pnpm seed:staging again." and exits with code 1.
  2. Checks that the table exists. If not, it prints "The table tdl-staging-todos doesn't exist. Run pnpm deploy:staging first." and exits with code 1.
  3. Prints "This deletes every Todo in the AWS table tdl-staging-todos, then writes the 6 Demo Todos. Type yes to continue:" and reads one line.
  4. If the line isn't exactly `yes`, it prints "Stopped. Nothing changed." and exits. Node's `readline` removes the line ending (`\n` or `\r\n`), and Seed Staging removes no spaces, so `yes ` stops it. Closed input with no line also stops it, with the same message.
  5. Deletes every Todo in the table, reading every page of the scan.
  6. Writes the Seed's Todos (`TODOS_SEED`, with their fixed IDs) with the same loop as Reset Local Database.
  7. Prints "Deleted N Todos. Wrote 6 Todos.", with the counts it found.
- On any other error, before or after `yes`, the script prints the error's own message and exits with code 1. The message comes from the AWS SDK, which also reports network errors. The script then prints no counts.
- The confirmation step is an exported function: it takes the typed line and says whether to continue. The warning text is exported with it. The script runs its steps only when it is run as a script, so a test can import the confirmation step without an AWS call.
- `GLOSSARY.md` already defines Seed Staging. Seed keeps its local meaning only.

### `DATABASE=staging`

- `DATABASE` takes `local` or `staging`. A new exported function takes the `DATABASE` value and returns `local` or `staging`. For any other value, or no value, it throws "DATABASE must be local or staging (see .env.example)". The dev server calls this function in place of its own check.
- The dev server's AWS login warning applies to `staging`, as it applies to `dev` today. Today the dev server prints `NOT_LOGGED_IN_MESSAGE` in two places: at startup, and when a request fails with a credentials error (`isCredentialsError`). Both places then apply to `staging`.
- `dynamoDbClientConfig` gets one new case: `staging` returns `{ region: "us-east-1" }`, the region of the staging table. So the dev server and Seed Staging reach the staging table whatever region the developer's AWS profile names. `local` keeps its settings. Any other value, and no value, still returns no settings: the deployed Lambda gets no `DATABASE`, and Lambda sets the region itself.
- `.env.example` describes `staging`, says that the server then changes Staging's real data, and names `tdl-staging-todos` as the table for `DATABASE=staging`. `TODOS_TABLE` stays a separate setting. The dev server doesn't check that `TODOS_TABLE` fits `DATABASE`: the developer sets both.

### Replacing dev

- Staging comes first. Dev keeps running until Staging works.
- The last step runs `terraform destroy` in `infra/envs/dev/`, after the developer's yes. The destroy deletes `tdl-dev-todos` and every Todo in it. Nothing copies the dev Todos to Staging. The step then removes `infra/envs/dev/` and `deploy:dev`.

### The docs

- `infra/CLAUDE.md`: the staging folder in place of dev, the new resources in the "where to find" table, and `deploy:staging`.
- `docs/local-development.md`: `DATABASE=staging`, the deploy, the two password commands, and Seed Staging.
- `docs/structure.md`: every added, moved or removed file.
- `api/CLAUDE.md`: the `DATABASE` values, and Seed Staging in the "where to find" table.
- ADRs 0004, 0005 and 0006 and the update line on ADR-0002 already exist. No new ADR. ADR-0003 belongs to the end-to-end tests.

### AWS

- Every command that changes AWS waits for the developer's yes: `pnpm deploy:staging`, `terraform apply`, `terraform destroy`, the password commands and `pnpm seed:staging`. Read-only commands, such as `terraform plan -lock=false`, need no yes.
- Before the first apply, estimate the monthly cost of the new resources, and tell the developer.

## Testing Decisions

The developer approved four seams:

1. **One manual check on real AWS.** It covers rules 4, 6 (through CloudFront), 8 to 13, 15 to 17, 20 and 21. These rules need the real CloudFront, S3 and DynamoDB. The checklist below is the closing check.
2. **The CloudFront Function's handler, in an API Vitest test.** The test loads the function's source file into a Node `vm` sandbox, because a CloudFront Function can't use `export`, so a test can't import the file. A stand-in replaces the `cloudfront` module's KeyValueStore: with a password, or with no `password` key. The test sets `basic_auth_enabled` to true or false the same way that Terraform does. The test gives the handler a CloudFront viewer-request event, and checks the returned request (its URI) or the 401 response (its status, its `WWW-Authenticate` header and its body). It covers rules 1 to 3, 5, 7 and 19, and the `/api/` paths of rule 6.
3. **Seed Staging's confirmation step.** The exported function and the warning text. It covers rule 14: the warning's text, `yes` continues, and `y`, `YES`, `yes ` (with a space), an empty line and no line (closed input) stop. No AWS call.
4. **The `DATABASE` check, as the new exported function.** It covers the refusals of rule 18: `local` and `staging` pass, and `dev`, any other value and no value throw the message. The test of `dynamoDbClientConfig` changes its `dev` case to `staging`, which now expects `{ region: "us-east-1" }`. The test keeps its case for no value, which expects no settings.

How much testing:

- Each automated test checks external behavior only. The test drives a scenario's Given through the seam, and checks its Then as literal values.
- The tests run in the existing Vitest setup of `api/`. No test reaches AWS. No frontend test, because the frontend doesn't change.
- The end-to-end tests stay local. No Playwright test runs against the staging URL. The end-to-end fixture deletes every Todo through the API before each test, so a run against Staging would delete Staging's real Todos. Also, `docs/agents/verification.md` puts the end-to-end tests in CI, and deploys from CI are out of scope.

Similar existing tests:

- `api/tests/database/dynamodb-client-config.test.ts`, for a small exported function's test.
- The route handler tests in `api/tests/resources/todos/route-handlers/`, for the API's Vitest style.

### The closing manual check

The builder writes this checklist into the last ticket, with the real values from the project. Each step changes AWS only after the developer's yes.

1. Run `aws login`.
2. Run `pnpm deploy:staging`. Read the plan, then type `yes`. The deploy ends with `Staging: <site>`.
3. Open `<site>/` in a fresh browser window. The sign-in box, named "Staging", shows. Type `orange-cat`. You get 401 again, because the store is empty (rule 2).
4. Put the password `orange-cat` in the KeyValueStore with the two commands in `docs/local-development.md`.
5. Reload `<site>/`, and type `me` and `orange-cat`. The Home Page shows.
6. Add the Todo "Buy milk", complete it, then press "Clear Completed". Each change works, and no second sign-in box shows.
7. Open `<site>/anything`. The NotFound Page shows. Press F5 on `<site>/`. The Home Page shows again.
8. Open `<site>/assets/missing.js`. You get 403, not `index.html`.
9. Run `curl -i <site>/api/todos`. You get 401, with the body "Staging needs a password."
10. Run `curl -i -u me:orange-cat -X DELETE <site>/api/todos`. You get 400 with `invalid_query`. Run `curl -i -u me:orange-cat <site>/api/nope`. You get 404 with `{"message":"Not Found"}`.
11. Open the bucket's own URL, `https://<bucket>.s3.amazonaws.com/index.html`. You get 403, "Access Denied".
12. Change the password to `green-cat` with the same commands. In the open tab, complete a Todo. The sign-in box shows. Type `green-cat`, and the change goes through.
13. Change the page title in the frontend, and run `pnpm deploy:staging` again. Wait 5 minutes, then reload `<site>/`. The new title shows. Revert the title, and deploy again.
14. Run `pnpm deploy:staging`, and type `no`. Terraform prints "Apply cancelled.", and nothing is uploaded.
15. Run `pnpm seed:staging`, and type `y`. "Stopped. Nothing changed." shows. Run it again, and type `yes`. "Deleted N Todos. Wrote 6 Todos." shows. Reload `<site>/`. The six Demo Todos show.
16. Set `DATABASE=staging` and `TODOS_TABLE=tdl-staging-todos` in the root `.env`, and run `pnpm dev`. The app on `http://localhost:9000` shows Staging's Todos. Set `DATABASE=local` again.
17. After the developer's yes, run `terraform destroy` in `infra/envs/dev/`. Then remove the folder and `deploy:dev`. Run `pnpm deploy:dev`. pnpm says that the script doesn't exist.

The rules that need an expired AWS session (rules 11 and 17) are checked only if the session expires during the check. They aren't forced.

## Out of Scope

- Production. The `basic_auth_enabled` variable only keeps room for it.
- A domain and a certificate for any Environment other than Staging. Staging has `todos-staging.msemko.com` (rulings 05 and 09).
- Deploys from CI.
- Logins for Users.
- Real security for Staging, such as AWS WAF or IP limits.
- A password on the API Gateway URL. The URL stays open, as dev's is today (Deferred in `decisions.md`).
- A cloud dev Environment, and separate AWS accounts for each Environment.
- Copying the dev Todos to Staging.
- Lint and unit tests inside the deploy.
- Uploading the frontend with Terraform.

## Further Notes

- **The Staging Password on `/api` will clash with logins.** Basic auth and a JWT both use the `Authorization` header. The login feature must change how the Staging Password covers `/api`. Nothing changes in this feature.
- **`INTENT.md` asks for a public bucket and for Secrets Manager.** The developer replaced both: a private bucket (ADR-0005) and a CloudFront KeyValueStore (ADR-0004).
- **Builder's discretion (the developer kept these values):** the function checks only the password; the KeyValueStore key is `password`; the sign-in box says "Staging", and the body is "Staging needs a password."; `index.html` gets `no-cache`, and `/assets/` gets one year; `PriceClass_100`; AWS adds the bucket's suffix; the `basic_auth_enabled` variable; the outputs `site_url` and `api_url`; Seed Staging names its table itself; the script sits next to the Reset Local Database script. Everything else, the builder decides alone, such as where the function's source file lives and how the docs find the store's ARN.
- **Cost.** CloudFront's free tier covers staging's traffic. The first 1,000 invalidation paths each month are free, and `/*` counts as one path. The KeyValueStore and the function cost close to zero. The monthly budget of 10 USD stays.
