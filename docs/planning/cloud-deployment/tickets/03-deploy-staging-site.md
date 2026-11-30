# 03 - `pnpm deploy:staging` puts the site online behind the Staging Password

**Status:** done
**Blocked by:** 02
**Model:** opus
**Skills:** `signing-in-to-aws` for an expired AWS session during `terraform plan -lock=false`
**Pattern:**

- The staging configuration: `infra/envs/dev/main.tf`: copy the `backend "s3"` block with a new key, `envs/staging/terraform.tfstate`; the provider versions; `default_tags` with `environment = "staging"`; one `module "app"` call; the outputs. Don't copy the name `dev` anywhere.
- The bucket, CloudFront, the function and the KeyValueStore in the app module: `infra/modules/app/main.tf` (the first CloudFront code in the project): copy the `local.prefix` names, such as `tdl-staging-site`; one comment above each resource that isn't obvious. Nothing to leave out.
- `pnpm deploy:staging`: `deploy:dev` in the root `package.json`, and `bin/setup-local-deps.sh`: copy the build first, then `terraform -chdir=… apply` with Terraform's own `yes` prompt. The upload and the invalidation go into a new script in `bin/`, in the style of `bin/setup-local-deps.sh`: `set -euo pipefail`, a usage comment at the top. Don't copy the API-only build of `deploy:dev`.

## What to build

The developer runs `pnpm deploy:staging`, types `yes` at Terraform's prompt, and the frontend's pages then work at one CloudFront URL, behind the Staging Password.

- **The staging configuration.** A new configuration copies the dev configuration, with `environment = "staging"` and `basic_auth_enabled = true`. It outputs `site_url` (the CloudFront URL) and keeps `api_url`. The resource names use the module's prefix, `tdl-staging`.
- **The module's `basic_auth_enabled` variable.** A boolean that defaults to `true`. It turns the password check on or off, and never the path rewrite. Dev's configuration doesn't set it.
- **The bucket.** A private S3 bucket, with every public access blocked. AWS adds a random suffix after `tdl-staging-site-`. The bucket policy lets only this distribution read objects (`s3:GetObject`), through Origin Access Control, and grants no `s3:ListBucket`. No S3 website hosting.
- **The distribution.** The default behavior reads from the bucket, with `index.html` as the default root object. The viewer protocol policy is `redirect-to-https`, which answers `http://` with a 301 before the function runs. Price class `PriceClass_100`, the default certificate and URL, and no custom error response. The `/api/*` behavior comes in ticket 04.
- **The function.** Terraform creates the function from the source of tickets 01 and 02, with the `cloudfront-js-2.0` runtime. Terraform sets `basic_auth_enabled` into the code the same way that the function's test does. The function runs on the viewer request of the default behavior.
- **The KeyValueStore.** Terraform creates the store empty, and connects it to the function. Terraform never writes or reads the password.
- **The module's outputs.** The site URL, the bucket name, the distribution ID and the store's ARN.
- **The deploy.** The root `package.json` gets `deploy:staging`: `pnpm build` (both packages, with the type check), then `terraform -chdir=infra/envs/staging apply` with its own prompt (no `-auto-approve`), then the new `bin/` script. The command chains the three steps with `&&`. The script reads the bucket name, the distribution ID and `site_url` from the Terraform outputs. It uploads `frontend/dist/` with `aws s3 sync --delete`, with one year of `Cache-Control` for `/assets/` and `Cache-Control: no-cache` for `index.html`. It makes one invalidation of `/*`, then prints `Staging: <site_url>`.
- **The docs.** `docs/local-development.md`: the deploy, and the two AWS CLI commands that put the password in (one gets the store's ETag, one puts the key `password`). `infra/CLAUDE.md`: the staging folder beside dev, the new resources in the "where to find" table, and `deploy:staging`. `docs/structure.md`: every added file.

After this ticket, the app's own `/api` requests still go to the bucket and fail. Ticket 04 sends them to the API.

## Seam under test

Seam 1: a manual check on real AWS. Each step that changes AWS waits for the developer's yes. `terraform plan -lock=false` needs no yes.

## Do not

- Don't upload the frontend with Terraform (`aws_s3_object`).
- Don't use `-auto-approve`.
- Don't add lint or unit tests to the deploy.
- Don't make the bucket public, and don't use S3 website hosting.
- Don't use `https-only` or `allow-all` as the viewer protocol policy.
- Don't add a custom error response to the distribution.
- Don't store the password in Parameter Store, Secrets Manager, a `terraform.tfvars` file or the state. Don't use Lambda@Edge.
- Don't let `basic_auth_enabled` turn off the path rewrite. Don't default it to `false`, and don't leave it without a default.
- Don't touch `infra/envs/dev/` or `deploy:dev`: dev keeps running until ticket 08.
- Keep invariants 4 to 7: one API Gateway route for each entry in `api/routes.json`, with the same throttling. The Lambda function and both log groups unchanged. The state in the bucket `to-do-list-tfstate-d9a7bc3a`. The budget of 10 USD.
- Don't put a full API URL into the frontend build (invariant 3).

## Testing acceptance criteria

### Rules 1 to 3: the Staging Password

- [x] **Plain HTTP**: given a fresh browser opens `http://<site>/`; then CloudFront redirects to `https://<site>/`, and the browser then shows its sign-in box, named "Staging".

### Rules 5 to 8: the paths

- [x] **The bucket's own URL**: given `https://<bucket>.s3.amazonaws.com/index.html`; then 403, "Access Denied".

### Rules 9 to 13: the deploy

- [x] **Everything works**: given you run `pnpm deploy:staging`, and type `yes`; then the deploy ends with the line `Staging: <site>`.
- [x] **A type error**: given the frontend has a type error; then the build fails with `tsc`'s message. Terraform doesn't start, and nothing changes in AWS.
- [x] **No at the prompt**: given you type `no` at Terraform's prompt; then Terraform prints "Apply cancelled.", and the deploy stops. Nothing is uploaded.
- [x] **No AWS login**: given your AWS session has expired; then Terraform fails before the prompt, with AWS's credential error. Nothing changes in AWS.
- [x] **A failed invalidation**: given the invalidation fails, then you run `pnpm deploy:staging` again; then Terraform shows "No changes", the upload copies no changed file, and the invalidation runs.
- [x] **A removed file**: given the new build no longer has `assets/old-a1b2.js`; then the upload deletes `assets/old-a1b2.js` from the bucket.
- [x] **A new version**: given you deploy a change to the page title, then wait 5 minutes; then a reload at `<site>/` shows the new title.

## Acceptance criteria

- [x] Before the first apply, the builder estimates the monthly cost of the new resources, and tells the developer.
- [x] `terraform plan -lock=false` in the staging folder shows the planned resources, with no change to dev.
- [x] The manual check passes, with steps 1 to 5, 8, 11, 13 and 14 of the spec's closing check. The builder writes the steps out with the project's real values. Step 5 shows the Home Page, but its Todos fail to load until ticket 04. Add the Plain HTTP scenario. Check the removed file in step 13: the old fingerprinted file of the page title is gone from the bucket. Check the rerun in step 13: the second deploy shows "No changes", and the invalidation runs. The developer checks the No AWS login scenario only if the session expires during the check.
- [x] The full checks of `docs/agents/verification.md` pass, because this ticket changes `infra/`: `scripts/check-infra.js` runs `terraform fmt` and `terraform validate`.
- [x] `docs/local-development.md`, `infra/CLAUDE.md` and `docs/structure.md` describe the new files, resources and commands.

## Notes

Base: 35752727a99030de5aea6952303ef6306ce30673

Manual check, step 3: the site answered 503 (`FunctionThrottledError`). `aws cloudfront test-function` on the LIVE stage gave `SyntaxError: Token "authorization" not supported in this version in 26`. The function code of tickets 01 and 02 uses destructuring, which the runtime rejects. Provenance: earlier ticket (01, 02). Fix round two (Opus) rewrites the syntax. The developer redeploys, and the orchestrator checks with `test-function`.

Review (two fix rounds; reports in `reviews/03/`):
- Fixed, round one: `scripts/check-infra.js` failed on the uninitialized `infra/modules/app`. Ruling 03: the script runs `terraform init -backend=false` before `terraform validate`. `.gitignore` ignores module lock files.
- Fixed, round two (from the manual check, provenance tickets 01 and 02): the real runtime rejected the function's destructuring, so the site answered 503. The function now uses only the syntax that the runtime reference lists. Three source checks in the test guard against destructuring, `catch {` and async arrow functions. `test-function` on the LIVE stage returned 401 with 5% compute.
- Settled by the developer: Standards S2, the site in dev (ruling 03, accepted). Spec S1, the rerun upload (ruling 03, "copies no changed file").
- Accepted, non-blocking: Standards S1. The upload script's comment about the order is only partly true. `assets/` syncs with `--delete` before the new `index.html`.
- Accepted: a file-level ESLint comment in the function turns off `prefer-destructuring` and ignores unused caught errors, because the runtime rejects both forms.
- Deferred: 0.
- Checks: the developer passed the manual check. `pnpm verify` and `pnpm check:dev-start` passed.

Handoff for later tickets:
- Staging is live: `https://d214kmg6sg3gm9.cloudfront.net`, behind the Staging Password, which the developer set. The app's `/api` requests still go to the bucket and fail.
- The site resources are in `infra/modules/app/site.tf`. Ticket 04 adds the `/api/*` behavior to `aws_cloudfront_distribution.site`, with the same function association.
- Write function code only in the syntax that the `cloudfront-js-2.0` reference lists. Node's `vm` proves the behavior, not the syntax. After a deploy, check with `aws cloudfront test-function --stage LIVE`.
- The developer runs `pnpm deploy:staging` in their own terminal, because a `!` command can't answer Terraform's prompt.
- `infra/envs/staging/.terraform.lock.hcl` is a copy of dev's lock file (aws 6.73.0).
- A dev plan shows 7 to add and 1 Lambda `code_sha256` change, from the local bundle. Nobody deploys dev before ticket 08.
