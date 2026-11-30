# Round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

What I worked from: `INTENT.md`, `GLOSSARY.md`, `docs/adr/`, `CLAUDE.md`, `infra/CLAUDE.md`, `infra/envs/dev/main.tf`, `infra/modules/app/*.tf`, `infra/bootstrap/main.tf`, `infra/account/main.tf`, the root `package.json`, `.env.example`, `frontend/.env`, `frontend/vite.config.ts`, `frontend/src/routes.tsx`, `api/dev/server.ts` and `api/dev/reset-local-db.ts`.

Facts that the questions use:

- An environment already exists in the code: `infra/envs/dev/main.tf` uses `modules/app` once, with `environment = "dev"`. The resources get the prefix `tdl-dev-`, for example the table `tdl-dev-todos`.
- `modules/app` holds the Lambda function, its role and logs, the HTTP API and the todos table. It has no S3 bucket and no CloudFront yet.
- `pnpm deploy:dev` (root `package.json`) builds the API, then runs `terraform apply` in `infra/envs/dev`. Nothing builds or uploads the frontend.
- `DATABASE=dev` in the root `.env` makes the local dev server use the real `tdl-dev-todos` table (`api/dev/server.ts`, `.env.example`).
- The frontend calls the API on its own origin, at `/api` (`VITE_API_BASE_URL` in `frontend/.env`). Locally, the Vite proxy sends `/api` to port 3000 (`vite.config.ts`). A CloudFront path rule for `/api/*` keeps the same shape in AWS.
- The frontend uses `createBrowserRouter` (`frontend/src/routes.tsx`), so a path such as `/anything` must still load `index.html`.
- `infra/account/main.tf` holds a monthly budget of 10 USD.
- I couldn't check whether the dev environment exists in AWS today: the AWS session has expired. If you want me to check, run `! aws login`.

---

❓ **Q1** - **Outcome**: Is this the one sentence that says what is true for you when this feature ships?

You run `pnpm deploy:staging`, and the whole app (the frontend and the API) works at a CloudFront URL, behind a basic-auth password.

➡️ Yes.

**Answer:**
yes

---

❓ **Q2** - **Smallest useful version**: Is the list below the least that delivers the outcome?

1. A new `infra/envs/staging/` uses `modules/app` with `environment = "staging"`. Staging replaces dev: `infra/envs/dev/` and `pnpm deploy:dev` go away, and dev's resources in AWS are destroyed (after your yes).
2. `modules/app` gets an S3 bucket for the built frontend and a CloudFront distribution. CloudFront sends `/api/*` to the HTTP API and every other path to the bucket.
3. Staging asks for a basic-auth user name and password. The password lives in AWS Secrets Manager. Other environments can turn the check off.
4. `pnpm deploy:staging` builds the API and the frontend, runs `terraform apply`, uploads the frontend to the bucket, and tells CloudFront to drop its cached copies.
5. `pnpm seed:staging` writes the Demo Todos to the staging table. The command shows a warning that it changes AWS, and waits for you to confirm.
6. The docs (`infra/CLAUDE.md`, `docs/local-development.md`, `docs/structure.md`) describe staging.

Two notes on item 1 and item 2:

- **Dev's role:** the dev table is also what `DATABASE=dev` selects locally. A later round asks what replaces `DATABASE=dev`.
- **A public bucket:** you asked for a bucket that is fully public. A public bucket has its own S3 URL, and that URL skips CloudFront's password. A later round asks you to choose between a public bucket and a private bucket that only CloudFront can read.

➡️ Yes, the six items above.

**Answer:**
yes
 Preliminary answers to the two notes to be revisited later are as follows: `database = dev` should be replaced with `database = staging`. When I said public bucket, I didn't think all the way through. Yes, I want it to be an actual private bucket that only CloudFront can read. There's no need to make it fully public. 

---

❓ **Q3** - **Out of scope**: Should this feature leave out the items below, each for a later feature?

- **Production.** A production environment is a second `infra/envs/production/`, mostly a copy of staging without the password. Building staging first shows what production needs. The cost to add later is small, because `modules/app` holds the shared parts.
- **A domain and a certificate.** Staging uses the `*.cloudfront.net` URL.
- **Deploys from CI**, such as GitHub Actions. You deploy from your own machine.
- **Logins for Users.** The basic-auth password is one shared password for the whole site, not a User login.
- **Real security for staging**, such as AWS WAF or IP limits. The password only keeps random people out.
- **A cloud dev environment.** Staging is the only cloud environment.
- **Separate AWS accounts** for each environment. Staging lives in the one account that you use today.

➡️ Yes, leave out all seven.

**Answer:**
yes

---

❓ **Q4** - **Invariants**: Must this feature keep each behavior below unchanged? Add or remove items.

1. `pnpm dev` serves the frontend on port 9000 with the `/api` proxy, and the API on port 3000 against DynamoDB Local (`frontend/vite.config.ts`, `api/package.json`).
2. `pnpm db:reset` never reaches AWS (`resetTodosTable` in `api/dev/reset-local-db.ts`). The staging seed is a separate command.
3. The frontend calls the API at the relative path `/api` (`VITE_API_BASE_URL` in `frontend/.env`). No build for staging puts a full API URL into the frontend.
4. Each entry in `api/routes.json` makes one API Gateway route, with the throttling of 10 requests a second and a burst of 20 (`aws_apigatewayv2_route.api`, `aws_apigatewayv2_stage.default` in `infra/modules/app/main.tf`).
5. The Lambda function keeps its runtime, memory, timeout, env vars and JSON logs, and both log groups keep 14 days (`infra/modules/app/main.tf`, `docs/logging.md`).
6. The state stays in the bucket `to-do-list-tfstate-d9a7bc3a`, with one key for each configuration (`infra/bootstrap/main.tf`).
7. The monthly budget of 10 USD stays the same (`infra/account/main.tf`).
8. The API's responses and outcome codes stay the same (`api/src/route-handler-tools/outcome-codes.ts`).

➡️ Yes, all eight.

**Answer:**
Yes

---

❓ **Q5** - **Extra rounds**: Should these extra rounds run?

- **Scenarios round: yes.** The feature has behavior that you will likely care about, and a builder would otherwise decide alone. Examples: what the seed does to Todos that are already in the staging table, what a wrong password shows, whether the `/api` paths also ask for the password, what a deep link such as `/anything` shows, and what a failed deploy leaves behind.
- **Prior art question: yes.** The project already has code of the same kind: `infra/envs/dev/` for an environment, `pnpm deploy:dev` for a deploy command, and `api/dev/reset-local-db.ts` for a script that writes the Demo Todos.

➡️ Yes, run both.

**Answer:**
Yes

---
