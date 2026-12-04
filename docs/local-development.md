# Local Development

How to run the app on your machine, and what that does and doesn't imitate.

## Supported systems

macOS, Linux, Windows with WSL 1 or WSL 2, and Windows itself. The same commands work on all of them.

**One OS per checkout.** `node_modules` holds binaries built for one OS. If you run `pnpm install` in the same folder from Windows and from WSL (or any second OS), each install replaces the other's. Pick one OS for each checkout.

## First-time setup

1. **Node 26.** The version is pinned in `.nvmrc` and in `engines` in the root `package.json`. Use a version manager that reads `.nvmrc`, such as [fnm](https://github.com/Schniz/fnm) (every OS), [nvm](https://github.com/nvm-sh/nvm) (macOS, Linux) or [nvm-windows](https://github.com/coreybutler/nvm-windows). Check with `node --version`: it should print a `v26`.
2. **pnpm, at the pinned version.** `packageManager` in the root `package.json` pins pnpm. Corepack, which ships with Node, runs exactly that version, but only once it's enabled. A globally installed pnpm ignores the pin and installs with its own version.
   - **Windows:** if pnpm is installed globally, remove it with `npm rm -g pnpm`. Then run `corepack enable` in a cmd opened as administrator, because Node's install folder needs admin rights.
   - **macOS and Linux:** run `corepack enable`, with `sudo` if Node is installed system-wide.
   - **Check:** `pnpm --version` in the repo prints the pinned version.
3. **Install the packages,** from the repo root: `pnpm install`. If it fails with `EACCES` errors on WSL, close VS Code and run it again: VS Code's file watching can block the install.
4. **Install Java and DynamoDB Local.** `pnpm dev` starts DynamoDB Local, a local copy of DynamoDB that runs on Java. DynamoDB Local goes in `api/.dynamodb-local/`, which git ignores, and keeps its tables in the `data/` folder there. When DynamoDB Local runs, it writes `api/dynamodb-local-metadata.json`, which git also ignores.
   - **WSL and Linux:** run `bin/setup-local-deps.sh` from the repo root. If `java` isn't found, the script refreshes the package lists and installs Java with `sudo apt`, so it asks for your password. If DynamoDB Local isn't there, the script downloads and unpacks it. A second run changes nothing.
   - **Every other system:** install Java 17 or newer. Then, from the repo root, download and unpack DynamoDB Local:

     ```sh
     mkdir -p api/.dynamodb-local/data
     curl -fLo api/.dynamodb-local/dynamodb_local_latest.tar.gz https://d1ni2b6xgvw0s0.cloudfront.net/v2.x/dynamodb_local_latest.tar.gz
     tar -xzf api/.dynamodb-local/dynamodb_local_latest.tar.gz -C api/.dynamodb-local
     ```

     On Windows itself, run the commands in PowerShell, with `curl.exe` in place of `curl` and `mkdir` without `-p`.
   - **Check:** `java -version` prints a version, and `api/.dynamodb-local/DynamoDBLocal.jar` exists.
5. **Copy `.env.example` to `.env`.** Git ignores `.env`. Its comments say what each value is for. `DATABASE=local` selects DynamoDB Local, so you need no AWS account (see [Settings](#settings)).
6. **Set `SEED_OWNER_ID` in `.env`** to the `sub` of your own Staging User: sign in to the Staging app with your Google account, then open the Cognito console, the Staging user pool, Users, and copy your User's `sub`. `pnpm db:reset`, `pnpm seed:staging` and `pnpm invoke` stop without it.
7. **Set Cognito's values in `frontend/.env.local`,** after the first Staging deploy: copy `VITE_COGNITO_DOMAIN` and `VITE_COGNITO_CLIENT_ID` from `terraform output` in `infra/envs/staging/`, as step 6 of [`sign-in-setup.md`](sign-in-setup.md#6-copy-cognitos-values-into-frontendenvlocal) shows. Git ignores the file. `frontend/.env` lists the two names in a comment. Without them, the app stops at load with `VITE_COGNITO_DOMAIN must be set in frontend/.env.local (see docs/local-development.md)` in the browser's console. Without access to Staging, skip steps 6 and 7, and use [`pnpm dev:offline`](#without-staging-access-pnpm-devoffline).
8. **Fill the local todos table** once: from the repo root, run `pnpm db:reset`. The reset prints `Reset tdl-dev-todos: 6 Todos written.` Before the first reset, the table doesn't exist, and every todos route answers 500. See [Reset Local Database](#reset-local-database).
9. **Only for `DATABASE=staging` or `DATABASE=prod`: sign in to AWS** with `aws login`. With `staging` or `prod`, the API's code calls AWS with your credentials: every todos route reads or writes the real Staging table (`tdl-staging-todos`) or the real Production table (`tdl-prod-todos`) in DynamoDB. `DATABASE` alone chooses the table, and the server ignores `TODOS_TABLE`. If you're not signed in, the dev server warns at startup, and those routes fail. With `DATABASE=local`, skip this step.

## Running it

From the repo root:

```sh
pnpm dev
```

This starts three servers side by side, and prefixes each line with the package's folder:

- **The frontend** on <http://localhost:9000> (`frontend dev:` lines). Vite serves the app with HMR, and shows TypeScript and ESLint errors in the terminal and in the browser overlay.
- **The API** on <http://localhost:3000> (`api dev:` lines). See [The API's dev server](#the-apis-dev-server).
- **DynamoDB Local** on <http://localhost:8000> (`api dev:` lines too), with its telemetry off. It keeps its tables in `api/.dynamodb-local/data/`, so they survive a stop and a start. If DynamoDB Local fails to start, the terminal shows its error, and the frontend and the API keep running. If it isn't installed, the error is Java's `Unable to access jarfile`: see step 4 of [First-time setup](#first-time-setup).

The frontend and the API listen on localhost only, so they aren't reachable from your network. This matters most for the API's dev server, which runs with your AWS credentials. DynamoDB Local has no option to listen on localhost only, so other machines on your network can reach DynamoDB Local on port 8000. All three ports are fixed: if one is taken, its server stops with an error rather than moving to another port. On WSL 1, DynamoDB Local is the exception: it can start on a taken port 8000 and print no error.

Ctrl+C stops all three. pnpm may then print `Failed` for a package, which only means it was stopped.

### Signing in

The to-do screen at `/` needs a sign-in. A signed-out person goes to the Sign-in Page at `/sign-in`. Every other address, such as an unknown one, needs none. `pnpm dev` uses Staging's Cognito user pool, with the values from step 7 of [First-time setup](#first-time-setup).

After the sign-in, the browser keeps the stored User in `localStorage`, so a reload or a new tab stays signed in. The sign-in library, `oidc-client-ts`, stores it under the key `oidc.user:<VITE_COGNITO_DOMAIN>:<VITE_COGNITO_CLIENT_ID>`. When the access token has expired, the app renews it with the refresh token before it shows the page. Each todos request carries the access token in its `Authorization: Bearer <token>` header. The settings are in `frontend/src/auth/user-manager.ts`.

### Without Staging access: `pnpm dev:offline`

Without a Google account on the Staging test list, use `pnpm dev:offline` in place of `pnpm dev`, from the repo root. It runs `pnpm dev` with `DEV_AUTH=e2e` and the e2e config's fake Cognito values (`e2e/fake-cognito.ts`). So every request acts as `e2e-user`, and the React front end has no Cognito to reach. The script sets the variables with `cross-env`, so the script works in `cmd.exe` on Windows too. "Continue with Google" and "Sign out" don't work in this mode.

1. Set `SEED_OWNER_ID=e2e-user` in the root `.env`, and run `pnpm db:reset`.
2. Run `pnpm dev:offline`, and open <http://localhost:9000>. The Sign-in Page shows.
3. Open the browser's console, and run this snippet. It writes a fake stored User, as the e2e tests do, and reloads the page:

   ```js
   localStorage.setItem("oidc.user:https://auth.e2e.invalid:e2e-client", JSON.stringify({
     access_token: "e2e-token",
     refresh_token: "e2e-refresh",
     id_token: "e2e-id",
     token_type: "Bearer",
     scope: "openid email profile",
     profile: { sub: "e2e-user", name: "E2E User", email: "e2e@example.com" },
     expires_at: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
   }));
   location.reload();
   ```

4. The to-do screen shows the six Demo Todos.

The fake access token expires after 24 hours. The app then tries to renew it at `https://auth.e2e.invalid`, which doesn't exist, and the Sign-in Page shows again. Run the snippet again.

### The proxy

The frontend calls the API at `/api` on its own origin (`VITE_API_BASE_URL=/api` in `frontend/.env`). Vite's dev server passes every request whose path starts with `/api` on to the API's dev server, with the path unchanged, because the API's routes start with `/api` too. So <http://localhost:9000/api/anything> reaches the API, and answers with the API's 404. The proxy is set in `frontend/vite.config.ts`, and it names port 3000. The API's dev server always listens on port 3000, so the proxy never changes.

## The API's dev server

`api/dev/server.ts` plays API Gateway's part: it matches each request against `api/routes.json`, builds the event API Gateway would send, calls the function's own router (`api/src/router/router.ts`), and turns the result into an HTTP response. A request that matches no route gets API Gateway's own answer: a 404 and `{"message":"Not Found"}`.

`DATABASE` in `.env` selects the database that the todos routes read and write. With `local`, they use DynamoDB Local, with fake credentials, and the server never checks your AWS login. With `staging`, they use the real Staging table in AWS, `tdl-staging-todos`, and change Staging's real data, with your own credentials. With `prod`, they use the real Production table in AWS, `tdl-prod-todos`, and change Production's real data: the server prints `DATABASE=prod: the todos routes read and change Production's real data.` at each startup, and keeps running. Use `prod` only to debug Production in an emergency. With `staging` or `prod`, the server ignores `TODOS_TABLE`, and needs none. If you're not signed in, the server says so when it starts and when a request fails for that reason. With no `DATABASE`, or any other value, the server stops at startup with `DATABASE must be local, staging or prod (see .env.example)`, and waits until you save `.env` with a valid value.

Send requests from another terminal:

```sh
curl -sS http://localhost:3000/api/anything
```

Saving a `.ts` or `.json` file in `api/src/` or `api/dev/` (except the sample events), or saving `api/routes.json` or `.env`, restarts the server. `tsc` checks the code before each start. When a change breaks the type check or the server, the terminal shows the error and the server waits. Fixing the file starts it again.

The function's log lines print in the terminal, indented (`POWERTOOLS_DEV=true` in `.env`), with the same keys as in CloudWatch. Each response's `apigw-requestid` header is the `correlation_id` of its lines, as in AWS (see [logging.md](logging.md)).

`pnpm invoke` (from `api/`) runs the built function, `api/dist/index.mjs`, with a sample event: `pnpm invoke dev/sample-events/<resource>/<name>.json`. It reads `.env` too. Build first with `pnpm build`. `pnpm invoke` runs the event as the Owner that `SEED_OWNER_ID` names: it puts that value into the event's claims as `sub`, as API Gateway's JWT authorizer would, and the sample events carry no `sub`. Without `SEED_OWNER_ID`, or with an empty one, it stops with `SEED_OWNER_ID must be set in the root .env (see .env.example)`. It runs only with `DATABASE=local`, so it reads and writes only DynamoDB Local, in the table that `TODOS_TABLE` names. With any other `DATABASE`, or none, it stops with `pnpm invoke runs only with DATABASE=local (see .env.example)` before it runs the function. To debug with real data, use the dev server.

The dev server also plays API Gateway's JWT authorizer (`api/dev/dev-auth.ts`). A request with no valid access token in its `Authorization: Bearer <token>` header gets `401` with `{"message":"Unauthorized"}`, and the Route Handler doesn't run. A valid token runs the Route Handler with the token's claims in `event.requestContext.authorizer.jwt.claims`. The server reads the token's payload and checks that `sub` is a non-empty string and `exp` is in the future. It checks no signature, because a check on localhost protects nothing. With `DEV_AUTH=e2e` (see [Settings](#settings)), the server skips the token check.

## Reset Local Database

`pnpm db:reset`, from the repo root, deletes the local todos table, creates it again, and writes the six Demo Todos from `api/dev/seeds/todos.ts` under the Owner that `SEED_OWNER_ID` names. Each reset puts back the same six Todos, with the same IDs. Without `SEED_OWNER_ID`, or with an empty one, the reset stops with `SEED_OWNER_ID must be set in the root .env (see .env.example)` before it changes the table.

The reset works whether `pnpm dev` runs or not. If DynamoDB Local runs already, the reset uses it and leaves it running. If DynamoDB Local isn't running, the reset starts it, prints `DynamoDB Local isn't running. Starting it…`, resets the table, and stops DynamoDB Local again with `Stopped DynamoDB Local.` If DynamoDB Local doesn't answer within 10 seconds, for example because it isn't installed, the reset stops with an error and exits with code 1. The reset checks only that a program answers on port 8000. If a foreign program uses the port, the reset fails: free the port.

The reset always uses DynamoDB Local on `localhost:8000`, with fake credentials, whatever `DATABASE` says. So the reset never changes a table in AWS. It reads the table's name from `TODOS_TABLE` in `.env`.

## Seed Staging

`pnpm seed:staging`, from the repo root, deletes the Todos of two owner IDs in the AWS table `tdl-staging-todos`: `SEED_OWNER_ID` and `"demo-owner"`. Other Users' Todos stay. Then it writes the six Demo Todos from `api/dev/seeds/todos.ts` under `SEED_OWNER_ID`, with their fixed IDs. It changes Staging's real data, so it asks first. Each run leaves the same six Todos, with the same IDs.

1. Run `aws login` first. Seed Staging uses your AWS login and the real DynamoDB in `us-east-1`, whatever `DATABASE` and `TODOS_TABLE` in `.env` say. It names `tdl-staging-todos` itself.
2. Run `pnpm seed:staging`. It prints "This deletes the Todos of the owner IDs <SEED_OWNER_ID> and "demo-owner" in the AWS table tdl-staging-todos, then writes the 6 Demo Todos under <SEED_OWNER_ID>. Type yes to continue:".
3. Type `yes`, then press Enter. Seed Staging prints "Deleted N Todos. Wrote 6 Todos.", where N is the number of Todos that it deleted.

Only exactly `yes` continues. Anything else, such as `y`, `YES`, `yes ` with a space or an empty line, prints "Stopped. Nothing changed.", and the table stays as it was.

Seed Staging stops with exit code 1, before the warning, and deletes nothing in these cases:

- `SEED_OWNER_ID` is missing or empty: "SEED_OWNER_ID must be set in the root .env (see .env.example)". This check comes first.
- You aren't logged in to AWS: "Not logged in to AWS. Run aws login, then run pnpm seed:staging again."
- Staging isn't deployed: "The table tdl-staging-todos doesn't exist. Run pnpm deploy:staging first."

On any other error, Seed Staging prints the AWS SDK's message, prints no counts, and exits with code 1. If the error comes after `yes`, for example a network drop, Staging can hold fewer Todos. Run `pnpm seed:staging` again to get the six Demo Todos.

`pnpm db:reset` is a separate command, and never reaches AWS.

## End-to-end tests

`pnpm test:e2e`, from the repo root, runs the Playwright tests in `e2e/` in headless WebKit, against the real frontend, the API and DynamoDB Local. Playwright starts its own servers: it checks that ports 9000, 3000 and 8000 are free, then runs `pnpm db:reset && pnpm dev` with `TODOS_TABLE=tdl-e2e-todos`, `DATABASE=local`, `DEV_AUTH=e2e` and fake Cognito values (`e2e/fake-cognito.ts`). Each test starts with a stored User in `localStorage`, so it is signed in, and no request reaches Cognito (`e2e/fixtures.ts`). So the run uses its own table, and never touches your Todos in `tdl-dev-todos` or in AWS. Before each test, the tests delete every Todo in `tdl-e2e-todos`. When the run ends, Playwright stops the servers.

Do this once, after the [First-time setup](#first-time-setup):

- **WSL and Linux:** run `bin/setup-local-deps.sh` from the repo root. The script installs WebKit's system libraries, with `sudo`, so it asks for your password. Then it downloads the WebKit browser. If you ran the script before `e2e/` existed, or before it downloaded WebKit, run it again. A second run changes nothing.
- **Every other system:** from `e2e/`, run `pnpm exec playwright install webkit`.

A failed test leaves a screenshot, a trace and an error note in `e2e/test-results/`, which Git ignores. To also get a video of each failed test there, run `pnpm test:e2e --video`. Without `--video`, no video is recorded. Playwright's own command line has no `--video` option, so `e2e/run-tests.ts` turns the flag into the setting `video: "retain-on-failure"` and passes every other argument to `playwright test`. To run one test, use `pnpm test:e2e -g "<name>"`, without `--`.

Stop `pnpm dev` before the run. If `pnpm dev` runs, the run stops at once with an error that `http://localhost:9000/api/todos` is already used. If `pnpm dev` is still starting, or another server answers on port 9000, 3000 or 8000, the run stops at once with an error that names the port. Either way, the run stops before the reset, so the tests never write to your Todos.

On each PR into `master`, the `e2e` PR Check runs the same tests in CI. See [`ci-cd.md`](ci-cd.md).

## Settings

Node loads `.env` with `--env-file`. A variable already set in your shell wins over the file. On macOS, Linux and WSL, `DATABASE=staging pnpm dev` overrides it for one run, and a terminal where you once ran `export DATABASE=…` keeps that value until you close it or `unset DATABASE`.

| Variable | What it's for |
| --- | --- |
| `POWERTOOLS_DEV` | `true` prints each log line as indented JSON. |
| `POWERTOOLS_LOG_LEVEL` | The Powertools Logger's level. `INFO` (the default in `.env.example`) logs each request. `WARN` hides the INFO lines. The e2e runs set `WARN`. |
| `DATABASE` | The database that the todos routes use: `local` for DynamoDB Local on port 8000, `staging` for the real Staging table in AWS (`tdl-staging-todos`), or `prod` for the real Production table in AWS (`tdl-prod-todos`), after `aws login`. For AWS, `DATABASE` alone chooses the table. The dev server refuses any other value, and a missing one. `pnpm invoke` accepts only `local`. The deployed Lambda doesn't get `DATABASE`, and uses the real DynamoDB. |
| `DEV_AUTH` | Only the e2e config and `pnpm dev:offline` set it: `e2e` makes every request act as `e2e-user`, with a token or with none. Leave it unset otherwise. Any other value stops the dev server at startup with `DEV_AUTH must be e2e, or unset (see docs/local-development.md)`. |
| `SEED_OWNER_ID` | The Owner of the Demo Todos, and the Owner that `pnpm invoke` runs a sample event as: the `sub` claim of your own Staging User. `pnpm db:reset`, `pnpm seed:staging` and `pnpm invoke` stop without it. The e2e config sets `e2e-user`. |
| `TODOS_TABLE` | The todos table's name in DynamoDB Local: use `tdl-dev-todos`, the table that `pnpm db:reset` fills. `TODOS_TABLE` is ignored for anything that isn't local. The deployed Lambda gets its `TODOS_TABLE` from Terraform. |

When code starts reading a new variable, add it to `.env.example`, with a comment, and a placeholder such as `XXXXXXX` for values that differ per person.

The frontend's settings are in `frontend/.env` (committed, with safe defaults). Override them in `frontend/.env.local`, which git ignores. A shell variable wins over both files.

| Variable | What it's for |
| --- | --- |
| `VITE_API_BASE_URL` | The API's base URL: `/api`, through [the proxy](#the-proxy). |
| `VITE_COGNITO_DOMAIN` | The Cognito user pool's domain, such as `https://auth.todos-staging.msemko.com`. The app sends the token requests there. No default: set it in `frontend/.env.local`. |
| `VITE_COGNITO_CLIENT_ID` | The Cognito app client's ID. No default: set it in `frontend/.env.local`. |

## What it doesn't imitate

- **Permissions.** The API's code runs with your credentials, not the function's role. A permission missing from the role works locally and fails in AWS (`AccessDenied`, 500).
- **The bundle and the runtime.** Lambda runs `api/dist/index.mjs` on Node 26; the dev server runs `api/src/` on your local Node.
- **Logs and limits.** No access log, no request limit (the stage's 10 per second, burst 20), no 10-second timeout, no 512 MB limit, no cold starts.
- **Some request details.** Request IDs are UUIDs, `requestContext.time` is in ISO format, cookies stay in `headers` (no `cookies` field), bodies over 6 MB get a 500, and only `text/*` bodies arrive unencoded (everything else is base64). Path variables must be plain `{name}`: a greedy `{name+}` isn't translated for Express.

Try every change against the deployed Staging too (`pnpm deploy:staging`) before relying on it.

## Deploying Staging

Staging is the app in AWS, at `https://todos-staging.msemko.com`, behind the Staging Password. Its CloudFront URL, `https://d214kmg6sg3gm9.cloudfront.net`, works too. Its Terraform is in `infra/envs/staging/`. To deploy it, sign in with `aws login`, then run from the repo root:

```sh
pnpm deploy:staging
```

The deploy runs four steps, and a failed step stops every later step:

1. `pnpm build` builds every package, with the type check. A type error stops the deploy before anything changes in AWS.
2. `terraform apply` in `infra/envs/staging/` shows the plan and asks you to type `yes`. Any other answer prints "Apply cancelled.", and the deploy stops. When the plan has no changes, Terraform doesn't ask, and the deploy goes on. If you aren't signed in to AWS, Terraform stops with AWS's credential error before the plan. The first apply takes several minutes, because CloudFront sets up the distribution, and Cognito sets up its domain. The apply reads the Google client secret from Parameter Store: without the parameter, the plan stops with an error that names it (see [`sign-in-setup.md`](sign-in-setup.md)).
3. `bin/build-frontend.sh staging` builds the React front end again, with Staging's Cognito settings from the Terraform outputs `cognito_domain` and `cognito_client_id`. The settings exist only after the apply. They win over `frontend/.env.local`.
4. `bin/upload-frontend.sh staging` writes `frontend/dist/version.json` with the `git describe --tags --always --dirty` value of the code, such as `v1.4.0-3-g1a448d0`. If `git describe` fails, the script stops before it uploads anything. Then the script uploads `frontend/dist/` to the private site bucket with `aws s3 sync`. The new files in `assets/` go first, then `index.html` and `version.json`, and the script clears CloudFront's saved copies (one invalidation of `/*`). Only then does the script delete the old files in `assets/`, so a visitor during the deploy never loads a page whose files are gone. At the end, the bucket holds exactly the new build. The files in `assets/` get `Cache-Control` for one year, and `index.html` and `version.json` get `no-cache`. The script prints `Staging: https://todos-staging.msemko.com`. Visitors get the new version within a few minutes.

If the upload or the invalidation fails, run `pnpm deploy:staging` again. Terraform shows "No changes", and the script copies no file in `assets/` that the bucket already has. It uploads `index.html` and the other files outside `assets/` again, because the build wrote them again, and it clears the saved copies again.

`terraform -chdir=infra/envs/staging output` prints the site URL, the API's URL, Cognito's domain and client ID, the bucket's name, the distribution's ID and the KeyValueStore's ARN.

### The Staging Password

The CloudFront Function reads the Staging Password from a CloudFront KeyValueStore, under the key `password`. Terraform creates the store empty and never reads or writes the password, so the password isn't in git or in the Terraform state. While the store is empty, nobody gets in.

To put the password in, or to change it, run these commands from the repo root, after `aws login`. The first line reads the store's ARN from Terraform. The second gets the store's ETag, which the change needs. The third puts the key `password`:

```sh
kvs_arn="$(terraform -chdir=infra/envs/staging output -raw password_store_arn)"
etag="$(aws cloudfront-keyvaluestore describe-key-value-store --kvs-arn "$kvs_arn" --query ETag --output text)"
aws cloudfront-keyvaluestore put-key --kvs-arn "$kvs_arn" --key password --value '<the password>' --if-match "$etag"
```

A change takes effect within seconds, with no deploy. An open tab then shows the browser's sign-in box again. The sign-in box accepts any user name, or none.

## Deploying Production

Production is the app in AWS for everyone, at `https://todos.msemko.com`, with no password. Its Terraform is in `infra/envs/prod/`, with its own state, and its resources are named `tdl-prod-*`. To deploy it, sign in with `aws login`, then run from the repo root:

```sh
pnpm deploy:prod
```

The deploy asks no extra question, so check what you deploy before you run it. Before anything else, a guard (`bin/guard-deploy-prod.sh`) checks the working folder, so Production never gets code that isn't in `master`. The guard runs `git fetch origin master`, then refuses, prints its message, exits with an error and changes nothing in AWS in three cases:

- The fetch fails: "deploy:prod refused: can't fetch origin/master."
- The working folder has uncommitted changes or untracked files: "deploy:prod refused: the working folder has uncommitted changes." The build bundles an untracked file, so it counts as a change. Files that git ignores, such as `.env`, `node_modules` and `dist`, don't count.
- The commit isn't part of `origin/master`: "deploy:prod refused: <commit> isn't part of origin/master. Push it through a PR first." The tip of `origin/master` and every older commit pass, so a checkout of an older Production Tag deploys.

`pnpm deploy:staging` has no guard. After the guard passes, the deploy runs the same four steps as `pnpm deploy:staging`, and a failed step stops every later step:

1. `pnpm build` builds every package, with the type check. A type error stops the deploy before anything changes in AWS.
2. `terraform apply` in `infra/envs/prod/` shows the plan and asks you to type `yes`. Any other answer prints "Apply cancelled.", and the deploy stops. When the plan has no changes, Terraform doesn't ask, and the deploy goes on. If you aren't signed in to AWS, Terraform stops with AWS's credential error before the plan. The first apply takes several minutes, because CloudFront sets up the distribution, and Cognito sets up its domain.
3. `bin/build-frontend.sh prod` builds the React front end again, with Production's Cognito settings, as in Staging's step 3.
4. `bin/upload-frontend.sh prod` writes `frontend/dist/version.json`, uploads `frontend/dist/` to Production's site bucket and clears CloudFront's saved copies, as in Staging's step 4. The script prints `Production: https://todos.msemko.com`.

If the upload or the invalidation fails, run `pnpm deploy:prod` again. Terraform shows "No changes", and the script uploads and clears the saved copies again, as for Staging.

`terraform -chdir=infra/envs/prod output` prints the site URL, the API's URL, Cognito's domain and client ID, the bucket's name and the distribution's ID.

Production has no seed script. Nothing writes the Demo Todos, or any other prepared data, to the Production table.

### Deleting Production

The Production table has deletion protection and point-in-time recovery. Point-in-time recovery lets AWS restore the table to any second of the last 35 days.

Production's Cognito user pool has deletion protection too. Because of the deletion protection, `terraform destroy` in `infra/envs/prod/` fails at the table and at the user pool. A deleted user pool loses every Owner of the Todos (ADR 0015). Terraform deletes resources in parallel, so other resources can already be gone when it fails. The site bucket has no `force_destroy`, so `terraform destroy` also fails at the bucket while the bucket holds the built frontend.

To delete Production on purpose, run these steps from the repo root, after `aws login`:

1. In `infra/envs/prod/main.tf`, set `deletion_protection_enabled = false` and `user_pool_deletion_protection_enabled = false`.
2. Run `terraform -chdir=infra/envs/prod apply`, and type `yes`.
3. Empty the site bucket:

   ```sh
   aws s3 rm "s3://$(terraform -chdir=infra/envs/prod output -raw site_bucket_name)" --recursive
   ```

4. Run `terraform -chdir=infra/envs/prod destroy`, and type `yes`.

The module doesn't change for any of these steps.

## On WSL 1

A second server on a port that's already in use doesn't fail on WSL 1: both seem to listen. Stop the old one before starting another.

The e2e tests run in WebKit because Chromium and Firefox crash on WSL 1: their processes lose or swap the data that they pass to each other. WebKit runs on WSL 1 with its default launch options.
