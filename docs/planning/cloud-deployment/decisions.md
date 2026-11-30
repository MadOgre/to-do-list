# Decisions: cloud-deployment

## Scope

### Outcome

- **Question:** Is this the one sentence that says what is true for you when this feature ships?
- **Decision:** You run `pnpm deploy:staging`, and the whole app (the frontend and the API) works at a CloudFront URL, behind a basic-auth password.
- **Why:** The developer accepted the recommendation.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q1

### Smallest useful version

- **Question:** Is the list below the least that delivers the outcome?
- **Decision:** Six items:
  1. A new `infra/envs/staging/` uses `modules/app` with `environment = "staging"`. Staging replaces dev: `infra/envs/dev/` and `pnpm deploy:dev` go away, and `terraform destroy` removes dev's resources in AWS after the developer's yes.
  2. `modules/app` gets an S3 bucket for the built frontend and a CloudFront distribution. CloudFront sends `/api/*` to the HTTP API and every other path to the bucket.
  3. Staging asks for a basic-auth user name and password. The password lives in a CloudFront KeyValueStore (see The Staging Password lives in a CloudFront KeyValueStore). Other environments can turn the check off.
  4. `pnpm deploy:staging` builds the API and the frontend, runs `terraform apply`, uploads the frontend to the bucket, and tells CloudFront to drop its cached copies.
  5. `pnpm seed:staging` writes the Demo Todos to the staging table. The command shows a warning that it changes AWS, and waits for the developer to confirm.
  6. The docs (`infra/CLAUDE.md`, `docs/local-development.md`, `docs/structure.md`) describe staging.
- **Why:** The developer accepted the recommendation.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q2

### Out of scope

- **Question:** Should this feature leave out the items below, each for a later feature?
- **Decision:** Leave out these seven: production, a domain and a certificate, and deploys from CI. Also leave out logins for Users, real security for staging (such as AWS WAF or IP limits), a cloud dev environment, and separate AWS accounts for each environment.
- **Why:** The developer accepted the recommendation. Building staging first shows what production needs.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q3

### Extra rounds

- **Question:** Should these extra rounds run?
- **Decision:** Run the scenarios round and the prior art question.
- **Why:** The developer accepted the recommendation.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q5

### ADRs

- **Question:** Which decisions should get an ADR in `docs/adr/`? Should ADR-0002 get one added line about `DATABASE=staging`?
- **Decision:** Three ADRs, first numbered 0003 to 0005 and now 0004 to 0006 (see The ADRs get the numbers 0004 to 0006). ADR-0002 gets one update line at its end.
- **Why:** The developer accepted the recommendations. Each decision is hard to reverse, surprising without context, and the result of a real trade-off.
- **Rejected:** An ADR for the upload with the AWS CLI: the upload is easy to change, and it isn't surprising.
- **Source:** questions-round-06.md, Q2 and Q3. The developer confirmed the shared understanding in Q1 and Q4.

### The ADRs get the numbers 0004 to 0006

- **Question:** Should this feature's three ADRs get new numbers: 0004, 0005 and 0006?
- **Decision:** Yes. The files are `0004-staging-password-in-cloudfront-keyvaluestore.md`, `0005-private-bucket-behind-one-cloudfront-url.md` and `0006-staging-is-the-only-cloud-environment.md`. Every reference uses the new numbers.
- **Why:** The merge of `master` brought `0003-e2e-tests-against-the-real-api.md`, which `master` already cites as ADR 0003. This feature's ADRs existed only on this branch.
- **Rejected:** Renumber `master`'s ADR: its references are already merged. Keep two files numbered 0003: a number then names two ADRs.
- **Source:** Chat, after the merge of `master` (Q1).

## Invariants

- **Question:** Must this feature keep each behavior below unchanged?
- **Decision:** All eight:
  1. `pnpm dev` serves the frontend on port 9000 with the `/api` proxy, and the API on port 3000 against DynamoDB Local (`frontend/vite.config.ts`, `api/package.json`).
  2. `pnpm db:reset` never reaches AWS (`resetTodosTable` in `api/dev/reset-local-db.ts`). The staging seed is a separate command.
  3. The frontend calls the API at the relative path `/api` (`VITE_API_BASE_URL` in `frontend/.env`). No build for staging puts a full API URL into the frontend.
  4. Each entry in `api/routes.json` makes one API Gateway route, with the throttling of 10 requests a second and a burst of 20 (`infra/modules/app/main.tf`).
  5. The Lambda function keeps its runtime, memory, timeout, env vars and JSON logs, and both log groups keep 14 days (`infra/modules/app/main.tf`, `docs/logging.md`).
  6. The state stays in the bucket `to-do-list-tfstate-d9a7bc3a`, with one key for each configuration (`infra/bootstrap/main.tf`).
  7. The monthly budget of 10 USD stays the same (`infra/account/main.tf`).
  8. The API's responses and outcome codes stay the same (`api/src/route-handler-tools/outcome-codes.ts`).
- **Source:** questions-round-01.md, Q4
- **Added after the merge of `master`:** 9. `pnpm test:e2e` keeps passing, with no change to the end-to-end tests. The tests run with `DATABASE=local` against their own table, `tdl-e2e-todos` (`e2e/playwright.config.ts`). Source: chat, after the merge of `master` (Q2).

## Frontend hosting

### A private bucket that only CloudFront reads

- **Question:** A public bucket has its own S3 URL, and that URL skips CloudFront's password. Should the bucket be public, or private so that only CloudFront can read it? (A note under round 1, Q2.)
- **Decision:** A private bucket that only CloudFront can read. The bucket isn't public.
- **Why:** The developer said "When I said public bucket, I didn't think all the way through. Yes, I want it to be an actual private bucket that only CloudFront can read."
- **Rejected:** A public bucket with S3 website hosting: its S3 URL skips the password.
- **Source:** questions-round-01.md, Q2 (the developer's note)

### Deep links load `index.html` through the CloudFront Function

- **Question:** Should the CloudFront Function also send every page path without a file extension, such as `/anything`, to `index.html`?
- **Decision:** Yes. The function rewrites the path only on the bucket's paths, never on `/api/*`. A path with a file extension, such as `/assets/app.js`, stays as it is.
- **Why:** The developer accepted the recommendation. The router in `frontend/src/routes.tsx` needs `index.html` to show a Page or the NotFound Page.
- **Rejected:** A custom error response for the whole distribution: it also turns the API's own 404 into `index.html`. That breaks the invariant "The API's responses and outcome codes stay the same".
- **Source:** questions-round-02.md, Q5

### CloudFront redirects HTTP to HTTPS

- **Question:** Should CloudFront redirect every `http://` request on the staging URL to `https://`?
- **Decision:** Yes. Both behaviors use the viewer protocol policy `redirect-to-https`. A visitor who types `http://<site>` lands on `https://<site>`, and the browser sends the Staging Password only over HTTPS.
- **Why:** The developer accepted the recommendation. Over plain HTTP, anyone on the same network can read the `Authorization` header. The CloudFront URL already has a certificate, so HTTPS needs no domain and no extra cost.
- **Rejected:** HTTPS only (`https-only`): a typed `http://` URL gets 403, with no redirect. Allow both (`allow-all`): the password can travel over plain HTTP.
- **Source:** spec-review round-02, Q1

## The Staging Password

### The Staging Password lives in Parameter Store

Superseded by The Staging Password lives in a CloudFront KeyValueStore.

- **Question:** Is Secrets Manager the best place for the Staging Password? (The developer asked in chat, after reading round 2.)
- **Decision:** A standard `SecureString` parameter in AWS Systems Manager Parameter Store holds the Staging Password. This replaces the Secrets Manager item of the smallest useful version.
- **Why:** One secret in Secrets Manager costs 0.40 USD a month. The developer said that Secrets Manager seems like overkill for "a very simple password, preventing outside use". A standard parameter is free, and the password still lives in AWS, so any machine with `aws login` can deploy.
- **Rejected:** Secrets Manager: it costs 0.40 USD a month, for rotation and replication that staging doesn't need. A gitignored `terraform.tfvars`: the password then lives only on one machine. The password in the repo: the repo is public.
- **Source:** Chat, during round 2.

### The Staging Password lives in a CloudFront KeyValueStore

- **Question:** Should the Staging Password live in a CloudFront KeyValueStore, in place of Parameter Store? (The developer asked in chat what the KeyValueStore is, and whether to use it instead.)
- **Decision:** A CloudFront KeyValueStore holds the Staging Password. The CloudFront Function reads the password from the store on each request. No Parameter Store and no Secrets Manager. Round 2, Q1 and Q2, settle how the check and the first password work.
- **Why:** The developer accepted the recommendation. The password then lives in one place only: not in git, not in the function code and not in the Terraform state. A password change takes effect within seconds, with no deploy. The cost is close to zero.
- **Rejected:** Parameter Store, copied into the function at deploy: the password then lives in three places, and a change waits for a deploy. Secrets Manager: see The Staging Password lives in Parameter Store.
- **Source:** Chat, during round 2. Q1 and Q2 of round 2 then got new wording for the KeyValueStore.

### A CloudFront Function checks the password from the KeyValueStore

- **Question:** Should a CloudFront Function check the Staging Password, and read the password from a CloudFront KeyValueStore on each request?
- **Decision:** Yes. The password lives only in the KeyValueStore: not in git, not in the function code and not in the Terraform state. A password change takes effect within seconds.
- **Why:** The developer accepted the recommendation.
- **Rejected:** A CloudFront Function filled by Terraform from Parameter Store: the password lands in the state, and a change waits for a deploy. Lambda@Edge: slower, costs a little per request, and logs in many regions.
- **Source:** questions-round-02.md, Q1

### The developer puts the password in by hand

- **Question:** Should Terraform create the KeyValueStore empty, and should the developer put the password in by hand, with two AWS CLI commands?
- **Decision:** Yes. Terraform creates the store and connects the store to the function, but never writes or reads the password. Until the developer puts the password in, the function answers every request with 401. The staging docs (`infra/CLAUDE.md` and `docs/local-development.md`) give both commands.
- **Why:** The developer accepted the recommendation. The password stays out of git, out of Terraform files and out of the state.
- **Rejected:** Terraform writes the password from a gitignored `terraform.tfvars`: the password then sits on one machine and in the state. Terraform writes a random password: a new provider, `hashicorp/random`, and the password lands in the state.
- **Source:** questions-round-02.md, Q2

### `/api/*` asks for the password too

- **Question:** Should the `/api/*` paths on CloudFront ask for the Staging Password too, the same as the pages?
- **Decision:** Yes. The same function runs on the `/api/*` behavior. The browser sends the remembered password with the app's own `/api` requests, so the app needs no change.
- **Why:** The developer accepted the recommendation. Nobody gets the Todos through CloudFront without the password.
- **Rejected:** Only the pages ask: anyone who guesses the CloudFront URL can read and change the Todos through `/api`.
- **Source:** questions-round-02.md, Q3

### `basic_auth_enabled` defaults to `true`

- **Question:** Should the module's new `basic_auth_enabled` variable default to `true`?
- **Decision:** Yes. Any Environment that doesn't say otherwise asks for the Staging Password. Dev's configuration stays as it is, and the final `terraform destroy` in `infra/envs/dev/` works without an edit.
- **Why:** The developer accepted the recommendation. A forgotten setting then fails safe, as Rule 2 does for a missing password.
- **Rejected:** No default: the last ticket must first add `basic_auth_enabled = true` to dev's configuration, or the destroy fails. A default of `false`: a forgotten setting serves the app without a password.
- **Source:** spec-review round-01, Q3

## Deploy

### The AWS CLI uploads the frontend after Terraform

- **Question:** Should `pnpm deploy:staging` upload the built frontend with `aws s3 sync --delete`, after `terraform apply`, and then make one CloudFront invalidation of `/*`?
- **Decision:** Yes. Terraform manages the bucket, but not the files in it. `aws s3 sync --delete` uploads the changed files and removes the old ones. One invalidation of `/*` follows.
- **Why:** The developer accepted the recommendation. The first 1,000 invalidation paths each month are free, and `/*` counts as one path.
- **Rejected:** Terraform uploads each file as an `aws_s3_object`: each new build makes a long plan, and Terraform has to guess each file's content type.
- **Source:** questions-round-02.md, Q6

### Staging first, dev last

- **Question:** Should dev's resources stay in AWS until staging works, and be destroyed in the last step of the feature?
- **Decision:** Yes. The last step runs `terraform destroy` in `infra/envs/dev/` after the developer's yes, then removes the folder and `pnpm deploy:dev`.
- **Why:** The developer accepted the recommendation. A working environment exists the whole time.
- **Rejected:** Dev first: for a while, nothing runs in AWS. Rename dev to staging in place with `terraform state mv`: most resources get new names anyway, so AWS replaces them. The state work brings risk for little gain.
- **Source:** questions-round-02.md, Q8

### Only the build checks before a deploy

- **Question:** Should `pnpm deploy:staging` run only the build (which checks types), and leave lint and unit tests to the developer?
- **Decision:** Yes, only the build, as `deploy:dev` does today. A type error stops the deploy before anything changes in AWS.
- **Why:** The developer accepted the recommendation. A deploy stays fast.
- **Rejected:** Lint, unit tests, then the build: a deploy takes longer.
- **Source:** questions-round-03.md, Q3

### Terraform's prompt stays in the deploy

- **Question:** Should `pnpm deploy:staging` keep Terraform's own prompt, so that the developer sees the plan and types `yes` before AWS changes?
- **Decision:** Yes. If the developer types anything but `yes`, the deploy stops, and the deploy uploads nothing.
- **Why:** The developer accepted the recommendation. The developer sees every change to the infrastructure before it happens.
- **Rejected:** `-auto-approve`: the developer doesn't see the plan first.
- **Source:** questions-round-03.md, Q4

### Destroying dev deletes dev's Todos

- **Question:** Is it okay that the Todos in the dev table are deleted for good when dev is destroyed?
- **Decision:** Yes. `terraform destroy` in `infra/envs/dev/` deletes `tdl-dev-todos` and every Todo in it. Nothing copies them to staging.
- **Why:** The developer accepted the recommendation. The dev Todos are test data.
- **Rejected:** Copy them to staging first with a one-time script: a script that runs once, for test data.
- **Source:** questions-round-04.md, Q3

## Local development

### `DATABASE=staging` replaces `DATABASE=dev`

- **Question:** What replaces `DATABASE=dev`, once dev goes away?
- **Decision:** `DATABASE=staging` replaces `DATABASE=dev`:
  - `DATABASE` takes `local` or `staging`. The dev server refuses `dev` and any other value.
  - With `DATABASE=staging`, the local dev server uses the real staging table, after `aws login`. `.env.example` says that the server then changes staging's real data.
  - `TODOS_TABLE` stays a separate setting. `.env.example` names `tdl-staging-todos` as the table for `DATABASE=staging`.
- **Why:** The developer's note under round 1, Q2. The developer then accepted the details.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q2 (the developer's note), and questions-round-02.md, Q7

### `staging` always uses the region `us-east-1`

- **Question:** Should Seed Staging and the dev server with `DATABASE=staging` always use the region `us-east-1`?
- **Decision:** Yes, both. `dynamoDbClientConfig("staging")` returns `{ region: "us-east-1" }`, and Seed Staging makes its client with the same function. The deployed Lambda gets no `DATABASE`, so it keeps the SDK's defaults, and Lambda sets the region itself.
- **Why:** The developer accepted the recommendation. Both commands then reach the staging table on any machine, whatever region the AWS profile names. The region lives in one place in the code.
- **Rejected:** Only Seed Staging sets the region: the dev server fails with a profile in another region. Neither sets it: the docs must ask for a profile with `us-east-1`.
- **Source:** spec-review round-03, Q1

## Seed Staging

### Seed Staging is its own term

- **Question:** Should the glossary get a new term, Seed Staging, and keep Seed as the local word only?
- **Decision:** Yes. **Seed Staging** is a new term in `GLOSSARY.md`. **Seed** keeps its local meaning.
- **Why:** The developer accepted the recommendation. "The Seed" never means AWS.
- **Rejected:** Widen Seed to cover any todos table: a reader must check which table each time.
- **Source:** questions-round-02.md, Q9

### Seed Staging replaces every Todo in staging

- **Question:** Should Seed Staging delete every Todo in the staging table first, and then write the six Demo Todos?
- **Decision:** Yes. Seed Staging deletes every Todo in the staging table, then writes the six Demo Todos. The warning says that Seed Staging deletes every Todo in staging.
- **Why:** The developer accepted the recommendation. Staging then always looks the same as the design after a run.
- **Rejected:** Add the six and keep the rest: test Todos stay. Only into an empty table: the developer must clear staging some other way first.
- **Source:** questions-round-03.md, Q2

### Seed Staging continues only on exactly `yes`

- **Question:** Should Seed Staging continue only when the typed line is exactly `yes`, after Node removes the line ending?
- **Decision:** Yes. Node's `readline` removes the line ending (`\n` or `\r\n`). Seed Staging then compares the line with `yes`, and removes no spaces. A line with spaces, such as `yes `, stops Seed Staging. Closed input with no line also stops Seed Staging, with "Stopped. Nothing changed.".
- **Why:** The developer accepted the recommendation. The choice matches "exactly `yes`" in Rule 14, and it is the safest choice for a command that deletes data in AWS.
- **Rejected:** Remove the spaces around the line first, so that ` yes ` continues.
- **Source:** spec-review round-01, Q2

## Deferred

### Blocking the API Gateway URL

- **Question:** Should the API Gateway URL stay open, without a password, in this feature?
- **Decision:** Defer to a follow-up. The API Gateway URL stays open, as dev's is today.
- **Why:** The developer accepted the recommendation. The URL is random and unlinked. The decision fits the production feature. The out-of-scope item "Real security for staging, such as AWS WAF or IP limits" covers it.
- **Rejected:** Block the URL now with a secret header from CloudFront: the API's code changes. Every local request then needs the header or a way around it.
- **Cost to add later:** A header that CloudFront adds, and a check in the API. The same cost as now.
- **Source:** questions-round-02.md, Q4. In chat, the developer asked whether a JWT should protect the API now. A JWT needs logins, and logins are out of scope.

### The Staging Password on `/api` clashes with logins

- **Question:** Should `decisions.md` record, under Deferred, that the Staging Password on `/api` will clash with logins?
- **Decision:** Yes, record the note. Nothing changes in this feature.
- **Why:** Basic auth and a JWT both use the `Authorization` header: basic auth sends `Basic …`, and a JWT sends `Bearer …`. Once logins exist, the `/api` paths can't carry both. The login feature then has to change how the Staging Password covers `/api` (see `/api/*` asks for the password too). For example, `/api` could use the JWT only, and the pages keep the password.
- **Rejected:** None.
- **Cost to add later:** The login feature changes which CloudFront behaviors run the password function.
- **Source:** questions-round-03.md, Q5 (the developer answered "A", read as yes)

## Prior Art

- **Source:** questions-round-03.md, Q1. The developer accepted the table.

| New part | Closest existing code | What to copy | What not to copy |
| --- | --- | --- | --- |
| `infra/envs/staging/main.tf` | `infra/envs/dev/main.tf` | the `backend "s3"` block with a new key, `envs/staging/terraform.tfstate`; the provider versions; `default_tags` with `environment = "staging"`; one `module "app"` call; the outputs | the name `dev` anywhere |
| The bucket, CloudFront, the function and the KeyValueStore in `modules/app` | `infra/modules/app/main.tf` (the first CloudFront code in the project) | the `local.prefix` names, such as `tdl-staging-site`; one comment above each resource that isn't obvious | nothing to leave out |
| `pnpm deploy:staging` | `deploy:dev` in the root `package.json`, and `bin/setup-local-db.sh` | the build first, then `terraform -chdir=… apply` with Terraform's own `yes` prompt. The upload and the invalidation go into `bin/deploy-staging.sh`, in the style of `bin/setup-local-deps.sh` (named `bin/setup-local-db.sh` before `master` renamed it): `set -euo pipefail`, a usage comment at the top | the API-only build of `deploy:dev` |
| `pnpm seed:staging` | `api/dev/reset-local-db.ts`, with `TODOS_SEED` from `api/dev/seeds/todos.ts` | the `TODOS_SEED` loop with `PutCommand`; the run with `node --env-file=../.env`; the usage comment at the top; the final count line, such as "6 Todos written" | starting and stopping DynamoDB Local; deleting and creating the table; `dynamoDbClientConfig("local")` |
| `DATABASE=staging` | `api/dev/server.ts` (`usesAws`, `NOT_LOGGED_IN_MESSAGE`) and `.env.example` | the check of the allowed values; the startup warning when the developer isn't logged in to AWS | the value `dev` |

## Rules and Scenarios

The developer accepted these rules in questions-round-04.md, Q1, and every scenario in questions-round-05.md, Q1 to Q5. In the tables, the Staging Password is `orange-cat`, and `<site>` stands for the staging CloudFront URL.

### Rule 1: Every path asks for the Staging Password

Every path on the staging CloudFront URL asks for the Staging Password, the pages and `/api/*` alike. Without the right password, the answer is 401, and the browser shows its sign-in box. Nothing from the bucket or the API comes back. Why: random people see nothing of staging.

| Scenario | Given | Then |
| --- | --- | --- |
| No password, a page | a fresh browser opens `<site>/` | 401, and the browser shows its sign-in box, named "Staging" |
| No password, the API | `curl <site>/api/todos`, with no password | 401, with the body "Staging needs a password." No Todos come back |
| Wrong password | the password `orange-dog` | 401, and the sign-in box shows again |
| Cancel | you press Cancel in the sign-in box | the page shows "Staging needs a password." |

### Rule 2: An empty KeyValueStore lets nobody in

While the KeyValueStore holds no password, every request gets 401. Why: a missing password is a safe failure.

| Scenario | Given | Then |
| --- | --- | --- |
| No password set yet | the KeyValueStore has no `password` key, and you type `orange-cat` | 401 |

### Rule 3: The right password gives the normal app

With the right password, the app works as it does locally. The browser sends the password with the app's own `/api` requests, so no second prompt appears. Why: the password must not get in the way of normal use.

| Scenario | Given | Then |
| --- | --- | --- |
| The right password | you type any user name, such as `me`, or none, and `orange-cat` | the Home Page shows the Todos from the staging table |
| Normal use | after you sign in, you add the Todo "Buy milk", complete it, then press "Clear Completed" | each change works, and no second sign-in box shows |

### Rule 4: A password change takes effect within seconds

A password change takes effect within seconds, with no deploy. A tab that is already open gets 401 on its next request, and the browser shows the sign-in box again. Why: the KeyValueStore holds the password, not the function code.

| Scenario | Given | Then |
| --- | --- | --- |
| A change while a tab is open | the password changes from `orange-cat` to `green-cat`, and you then complete a Todo in an open tab | the browser shows the sign-in box. After you type `green-cat`, the change goes through |

### Rule 5: Page paths load `index.html`

A page path without a file extension, such as `/` or `/anything`, loads `index.html`. The app's router then shows the Page, or the NotFound Page. Why: deep links and a reload must work.

| Scenario | Given | Then |
| --- | --- | --- |
| The home path | `<site>/` | the Home Page |
| An unknown page | `<site>/anything` | the app's NotFound Page |
| A reload | you press F5 on `<site>/` | the Home Page again |
| `/api` with no slash | `<site>/api` | the app's NotFound Page, because `/api` with no slash isn't under `/api/` |

### Rule 6: `/api/` paths reach the API unchanged

A path under `/api/` goes to the API unchanged, with its query string. The API's answers, its errors among them, come back as they do from the API Gateway URL. Why: the invariant "The API's responses and outcome codes stay the same". Clear Completed Todos needs `?completed=true`.

| Scenario | Given | Then |
| --- | --- | --- |
| A query string | `DELETE <site>/api/todos?completed=true` | 204, and the Completed Todos are gone |
| No query string | `DELETE <site>/api/todos` | 400, with the outcome `invalid_query`, the same as from the API Gateway URL |
| An unknown ID | `PATCH <site>/api/todos/019ac000-9999-7000-8000-000000000000`, with the body `{"completed":true,"version":1}` | 404, with the outcome `not_found` |

The body of "An unknown ID" came from spec-review round-03: the API checks the body before it looks up the Todo, so a PATCH with no body gets 400 `invalid_body` (`setTodoCompleted`, `readJsonBody`).
| An unknown route | `GET <site>/api/nope` | 404, with API Gateway's own body `{"message":"Not Found"}`, not `index.html` |

### Rule 7: A missing file gets an error, not `index.html`

A path with a file extension but no such file, such as `/assets/missing.js`, gets an error from the bucket, not `index.html`. Why: a missing script must fail visibly.

| Scenario | Given | Then |
| --- | --- | --- |
| A missing file | `<site>/assets/missing.js` | 403 from the bucket, not `index.html` |
| A page path with a dot | `<site>/my.page` | 403, because a dot looks like a file extension. The app has no such Page today |

### Rule 8: The bucket's own URL answers "Access Denied"

The bucket's own S3 URL answers "Access Denied". Why: only CloudFront can read the bucket.

| Scenario | Given | Then |
| --- | --- | --- |
| The bucket's own URL | `https://<bucket>.s3.amazonaws.com/index.html` | 403, "Access Denied" |

### Rule 9: The deploy runs its steps in order and stops at a failure

`pnpm deploy:staging` builds the API and the frontend, runs `terraform apply` with its prompt, runs `aws s3 sync --delete`, makes one invalidation of `/*`, then prints the staging URL. A failed step stops every later step. Why: a broken build never reaches AWS.

| Scenario | Given | Then |
| --- | --- | --- |
| Everything works | you run `pnpm deploy:staging`, and type `yes` | the deploy ends with the line `Staging: <site>` |
| A type error | the frontend has a type error | the build fails with `tsc`'s message. Terraform doesn't start, and nothing changes in AWS |

### Rule 10: Anything but `yes` at Terraform's prompt stops the deploy

If the developer types anything but `yes` at Terraform's prompt, the deploy stops, and the deploy uploads nothing. Why: the developer sees every change to the infrastructure first.

| Scenario | Given | Then |
| --- | --- | --- |
| No at the prompt | you type `no` at Terraform's prompt | Terraform prints "Apply cancelled.", and the deploy stops. Nothing is uploaded |

### Rule 11: A deploy without an AWS login changes nothing

If the developer isn't logged in to AWS, the deploy stops at Terraform's first step, and nothing changes in AWS. Why: Terraform needs AWS to make its plan.

| Scenario | Given | Then |
| --- | --- | --- |
| No AWS login | your AWS session has expired | Terraform fails before the prompt, with AWS's credential error. Nothing changes in AWS |

### Rule 12: A rerun finishes a failed deploy

A rerun after a failed upload or invalidation finishes the job: Terraform shows no changes, and the upload and the invalidation run again. Why: the deploy is safe to repeat.

| Scenario | Given | Then |
| --- | --- | --- |
| A failed invalidation | the invalidation fails, then you run `pnpm deploy:staging` again | Terraform shows "No changes", the upload copies no changed file, and the invalidation runs |
| A removed file | the new build no longer has `assets/old-a1b2.js` | the upload deletes `assets/old-a1b2.js` from the bucket |

### Rule 13: Visitors get the new version within minutes

Within a few minutes of a deploy, every visitor gets the new version. Why: the invalidation clears CloudFront's saved copies.

| Scenario | Given | Then |
| --- | --- | --- |
| A new version | you deploy a change to the page title, then wait 5 minutes | a reload at `<site>/` shows the new title |

### Rule 14: Seed Staging warns and waits for `yes`

`pnpm seed:staging` first shows a warning: it names the staging table, `tdl-staging-todos`, and says that it deletes every Todo in it. Then it waits for the developer to type `yes`. Anything else stops it, with nothing changed. Why: Seed Staging changes real data in AWS.

| Scenario | Given | Then |
| --- | --- | --- |
| The warning | you run `pnpm seed:staging` | the warning: "This deletes every Todo in the AWS table tdl-staging-todos, then writes the 6 Demo Todos. Type yes to continue:" |
| Not quite yes | you type `y`, or `YES`, or press Enter | "Stopped. Nothing changed.", and the table stays as it was |

### Rule 15: Seed Staging leaves exactly the six Demo Todos

After `yes`, Seed Staging deletes every Todo in the staging table, writes the six Demo Todos and prints the count. Why: staging then looks the same as the design.

| Scenario | Given | Then |
| --- | --- | --- |
| Test Todos in staging | staging has the 6 Demo Todos and 3 test Todos, and you type `yes` | "Deleted 9 Todos. Wrote 6 Todos.", and staging has the 6 Demo Todos only |
| An empty table | staging has no Todos, and you type `yes` | "Deleted 0 Todos. Wrote 6 Todos." |

### Rule 16: Seed Staging is safe to repeat

Two runs in a row leave the same six Demo Todos. Why: the Demo Todos have fixed IDs.

| Scenario | Given | Then |
| --- | --- | --- |
| Two runs | you run Seed Staging twice | after each run, the same 6 Todos, with the same IDs from `TODOS_SEED` |

### Rule 17: Seed Staging stops without a login or a table

If the developer isn't logged in to AWS, or staging isn't deployed yet, Seed Staging stops with a message that says which one. It deletes nothing. Why: a half-run must not leave staging empty.

| Scenario | Given | Then |
| --- | --- | --- |
| No AWS login | your AWS session has expired | "Not logged in to AWS. Run aws login, then run pnpm seed:staging again." No warning, nothing deleted |
| Not deployed | the table `tdl-staging-todos` doesn't exist | "The table tdl-staging-todos doesn't exist. Run pnpm deploy:staging first." No warning, nothing deleted |
| A failure part-way | the network drops after 3 of 9 deletes | AWS's error message, and the exit code 1. Staging can then hold fewer Todos. A rerun gives the 6 Demo Todos |

### Rule 18: `DATABASE=staging` uses the staging table

With `DATABASE=staging`, the local dev server uses the real staging table, and warns at startup if the developer isn't logged in to AWS. The dev server refuses `dev`, any other value and a missing value. Why: `DATABASE=staging` replaces `DATABASE=dev`.

| Scenario | Given | Then |
| --- | --- | --- |
| Staging | `DATABASE=staging`, `TODOS_TABLE=tdl-staging-todos`, logged in | `pnpm dev` starts, and the app on port 9000 shows staging's Todos |
| Staging, no login | `DATABASE=staging`, your AWS session has expired | the server starts and prints the not-logged-in warning. The todos routes fail until you log in |
| The old value | `DATABASE=dev` | the server stops with "DATABASE must be local or staging (see .env.example)" |
| No value | `DATABASE` is missing | the same message as for `dev` |

### Rule 19: The password check can be turned off

An environment with the password check turned off serves the app without a password. Only staging exists today, and staging turns the check on. Why: production will need the check off.

| Scenario | Given | Then |
| --- | --- | --- |
| The check turned off | `basic_auth_enabled = false`, no password, `<site>/anything` | the app's NotFound Page with no sign-in box. The function still rewrites the path, and only skips the password |

### Rule 20: Dev is gone at the end

After the last step of the feature, dev's resources are gone from AWS, and `pnpm deploy:dev` and `infra/envs/dev/` no longer exist. Why: staging replaces dev.

| Scenario | Given | Then |
| --- | --- | --- |
| Dev is gone | you run `pnpm deploy:dev` after the last step | pnpm says that the script `deploy:dev` doesn't exist |

## Verified Another Way

- **Source:** questions-round-05.md, Q6
- **Unit tests:** the CloudFront Function's logic gets Vitest tests, with a stand-in for the KeyValueStore. The tests cover the password check (rules 1 to 3) and the path rewrite (rules 5, 7 and 19, and rule 6 for the paths under `/api/`). Seed Staging's warning and its stop on anything but `yes` (rule 14) get unit tests, with no AWS call. The `DATABASE` check (rule 18) gets a unit test.
- **A manual check:** rules 4, 6 (through CloudFront), 8 to 13, 15 to 17, and 20 need real AWS. The spec turns them into one numbered checklist for the first deploy.
- **No end-to-end test of Staging:** the end-to-end tests stay local, and the manual check stays the check for Staging. Why: the end-to-end fixture deletes every Todo through the API before each test, so a run against Staging deletes Staging's real Todos. Also, `docs/agents/verification.md` puts the end-to-end tests in CI, and deploys from CI are out of scope. Rejected: a small, read-only Playwright check of the staging URL, run by hand after a deploy. Source: chat, after the merge of `master` (Q3).

## Guarantees

- **Two deploys never run at once.** Ensured by: Terraform's state lock (`use_lockfile = true` in the `backend "s3"` block). If broken: trusted, no handling.
- **Every Todo has the Demo Owner.** Ensured by: the app has no logins, and the repository writes the Demo Owner's ID (`DEMO_OWNER_ID` in `api/src/resources/todos/todos-repository.ts`). If broken: Seed Staging deletes every Todo anyway, so nothing changes.

## Builder's Discretion

- **Source:** questions-round-04.md, Q2. The developer kept all ten values.
- **The user name:** the function checks only the password. Any user name works, also an empty one.
- **The password's characters:** the function decodes the Basic credentials as UTF-8, so a non-ASCII Staging Password works (ruling 02, during `/forge:implement`).
- **The site in dev:** the shared module adds the site to dev too. Nobody deploys dev before ticket 08 removes it (ruling 03, during `/forge:implement`).
- **The infra check:** `scripts/check-infra.js` runs `terraform init -backend=false` before `terraform validate` in each folder (ruling 03, during `/forge:implement`).
- **The rerun upload:** a rerun may upload `index.html` and the root files again with the same content. Only a changed file counts as new (ruling 03, during `/forge:implement`).
- **The custom domain:** ticket 09 imports the console resources for `staging.msemko.com` into the staging Terraform, and renames them to `todos-staging.msemko.com`. Terraform owns its own records in the `msemko.com` zone, and never the zone (rulings 05 and 09, during `/forge:implement` and `/forge:to-tickets`).
- **The KeyValueStore key:** `password`.
- **The 401 page:** the sign-in box says "Staging". After Cancel, the page shows the plain text "Staging needs a password."
- **Caching of the frontend:** the deploy uploads `index.html` with `Cache-Control: no-cache`. Browsers and CloudFront keep the fingerprinted files in `/assets/` for one year.
- **CloudFront's reach:** price class `PriceClass_100` (North America and Europe).
- **The bucket name:** AWS adds a random suffix after `tdl-staging-site-`.
- **The module setting for the password:** a `basic_auth_enabled` variable in `modules/app`, set to `true` in `infra/envs/staging/main.tf`.
- **The outputs:** `infra/envs/staging/` outputs `site_url` (the CloudFront URL) and keeps `api_url`. The deploy prints `site_url` at the end.
- **Seed Staging's table:** the script names `tdl-staging-todos` itself, and never reads `TODOS_TABLE` from the root `.env`.
- **The script's location:** `api/dev/seed-staging.ts`, next to `api/dev/reset-local-db.ts`.

Everything else, the builder decides alone.
