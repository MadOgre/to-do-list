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

## The local todos table name is a setting in `.env`, but nobody needs to change it
Found: the developer, 2026-12-05 @ 0736554
Axis: design
Why deferred: an idea for the future, outside any current feature. `TODOS_TABLE` in the root `.env` names the local table (`tdl-dev-todos`), and no developer has a reason to change it, so the name could be a constant in code. Points to settle: the e2e run uses its own table, `tdl-e2e-todos` (it deletes every Todo in it before each test), which `e2e/playwright.config.ts` sets with `TODOS_TABLE`, so the e2e run needs another way to choose it, such as `DATABASE=e2e`. `pnpm db:reset` and `pnpm invoke` read `TODOS_TABLE` from `.env` too. The deployed Lambda keeps getting its table from `TODOS_TABLE`, which Terraform sets (`infra/modules/app/main.tf`).
