# Observations

## A refused e2e run can delete another run's test results
Found: 05-tests-for-the-theme @ c382f3a
Axis: spec
Why deferred: the port check stops a second `pnpm test:e2e`, but Playwright may empty `e2e/test-results/` first, which deleted the running suite's trace files once. It needs the developer to start two runs at once, and it loses only failure files.

## The CloudFront origin ids are repeated literals
Found: 04-api-through-cloudfront @ 35c2171
Axis: standards
Why deferred: the origin ids `"site-bucket"` and `"api"` each appear twice in `infra/modules/app/site.tf`; the pattern follows the existing code, and no behavior depends on it.

## A git tag that contains `"` makes `/version.json` invalid JSON
Found: prod-environment, branch review @ c247ab9
Axis: spec
Why deferred: `bin/upload-frontend.sh` writes the `git describe` value into `version.json` with no escaping. Git allows `"` in a tag name, but the project's tags don't use it. The developer judged the risk low.

## Lighter libraries for the frontend bundle
Found: 04-the-sign-in-page-guards-the-to-do-screen @ 942eaea
Axis: standards
Why deferred: the main chunk is 736 kB minified and 224 kB gzipped, and the app's own code is only 13.5 kB of it. Three libraries have lighter options: `zod` (83.5 kB, `zod/mini`), `axios` (50.4 kB, the built-in `fetch`) and `react-router` (91.1 kB). Each change is its own piece of work, outside the google-login feature.

## `privacy-policy.spec.ts` timed out once, with no known cause
Found: 08-the-avatar-and-sign-out @ 460d26a
Axis: spec
Why deferred: "links back to the to-do screen" timed out after 30 seconds, while the fixture's `GET /api/todos` didn't answer. The test then passed in 3 full runs. Two possible causes, not checked: DynamoDB Local stalled (the client in `api/src/database/dynamodb-client-config.ts` sets no request timeout), or a dev-server watcher restarted during the run.

## The renewal after 65 minutes isn't checked by hand yet
Found: 09-cognito-and-the-jwt-authorizer-in-aws @ 966bd05
Axis: spec
Why deferred: rule 6's manual check needs the to-do screen open for 65 minutes, then a new Todo that saves with no sign-in. The developer chose to assume that the renewal works, and to check it at a later chance. The e2e tests cover the renewal only with a fake token.

## Long reasoning comments in Terraform files restate the ADRs
Found: 11-waf-and-the-free-flat-rate-plan @ f7c3a29
Axis: standards
Why deferred: `waf.tf` follows the existing style of `cognito.tf` and `site.tf`. A cleanup should cover every Terraform file at once.

## Follow-up feature: turn CloudFront off automatically when the budget alert fires
Found: 11-waf-and-the-free-flat-rate-plan @ f7c3a29; planned by the developer, 2026-12-06
Axis: spec
Why deferred: AWS refused the CloudFront Free flat-rate plan, and the project doesn't ask AWS Support again (ADR 0017). So nothing caps the CloudFront bill, and the monthly budget alert in `infra/account/main.tf` only sends an email. The plan: when the budget alert fires, it starts a Lambda function, and the function disables the distributions, so a flood of requests stops costing money. It is a new feature, to start with `/forge:kickoff`.

## Any Google account can sign in to Staging, so ADR 0013 doesn't hold
Found: 05-no-local-todos-table-and-seed-staging @ 8d7ef80, in the end-of-feature manual check (2026-12-06)
Axis: spec
Why deferred: the gap comes from the google-login feature, not from todos-table-module. The developer chose to fix it later as its own feature.

ADR 0013 says that only the accounts on the Staging Google project's test list can sign in, because the project stays in Testing status. The developer signed in to Staging with a Google account that isn't on the test list. The console showed Testing status with one test user.

Google's "Manage App Audience" page (https://support.google.com/cloud/answer/15549945) explains the result. In Testing status, an app that requests only `openid`, `email` and `profile` needs no test users: "For such requests, your users do not need to be in the trusted user list, they will not see a warning message, and their authorizations will not expire after 7 days." The app requests exactly `openid email profile` (`frontend/src/auth/user-manager.ts`).

Impact: any Google account can sign in to Staging, and Cognito creates a User for it in the Staging user pool. The account can read and change only its own Todos, because each Todo's Owner is the token's `sub` (ADR 0015). It can't see other Users' Todos. It can write data into `tdl-staging-todos`. `docs/sign-in-setup.md` (step 5, "Only these accounts can sign in to Staging") and `docs/local-development.md` (the Staging section) repeat the wrong claim.

A fix needs a real allow-list, for example a Cognito trigger that refuses every email address outside a list, and an ADR that replaces ADR 0013.

## Remove pnpm dev:offline, which has no user
Found: 05-no-local-todos-table-and-seed-staging @ 8d7ef80, in the end-of-feature manual check (2026-12-06)
Axis: spec
Why deferred: the developer decided to remove offline mode as its own follow-up feature, not in todos-table-module.

`pnpm dev:offline` serves a contributor without a Google account on the Staging test list (`docs/planning/google-login/decisions.md`). The developer works alone and has Staging access, so the mode has no user. Its sign-in also needs a console snippet. The e2e run doesn't need it: `e2e/playwright.config.ts` sets its own fake sign-in.

The removal touches the `dev:offline` script in the root `package.json`, the `pnpm dev:offline` section of `docs/local-development.md`, the mentions in `docs/structure.md` and the code maps, and invariant 8 of `docs/planning/todos-table-module/SPEC.md` for later readers. The root dev dependency `cross-env` 10.1.0 serves only this script, so it goes too, after the developer's approval. `e2e/fake-cognito.ts` says that the script repeats its values. That comment changes.

## pnpm invoke should start DynamoDB Local itself
Found: 05-no-local-todos-table-and-seed-staging @ a000669, in the end-of-feature manual check (2026-12-06)
Axis: spec
Why deferred: the developer asked for it as a later improvement. todos-table-module didn't change how `pnpm invoke` reaches DynamoDB Local.

`pnpm invoke` runs only with `DATABASE=local`, so it always needs DynamoDB Local on port 8000. It doesn't start DynamoDB Local, so it fails with `connect ECONNREFUSED 127.0.0.1:8000` unless `pnpm dev` already runs. The developer finds it odd that the invoke depends on the dev server.

Reset Local Database (`api/dev/reset-local-db.ts`) already solves this. It starts DynamoDB Local when nothing answers on port 8000, and stops it at the end, also after a failure (invariant 6 of `docs/planning/todos-table-module/SPEC.md`). `pnpm invoke` could reuse that start-and-stop step. `docs/local-development.md` (the `pnpm invoke` paragraph) would then drop the need for `pnpm dev`.
