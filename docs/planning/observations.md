# Observations

## Lighter libraries for the frontend bundle
Found: 04-the-sign-in-page-guards-the-to-do-screen @ 942eaea
Axis: standards
Why deferred: the main chunk is 736 kB minified and 224 kB gzipped, and the app's own code is only 13.5 kB of it. Three libraries have lighter options: `zod` (83.5 kB, `zod/mini`), `axios` (50.4 kB, the built-in `fetch`) and `react-router` (91.1 kB). Each change is its own piece of work, outside the google-login feature.

## Follow-up feature: turn CloudFront off automatically when the budget alert fires
Found: 11-waf-and-the-free-flat-rate-plan @ f7c3a29; planned by the developer, 2026-12-06
Axis: spec
Why deferred: AWS refused the CloudFront Free flat-rate plan, and the project doesn't ask AWS Support again (ADR 0017). So nothing caps the CloudFront bill, and the monthly budget alert in `infra/account/main.tf` only sends an email. The plan: when the budget alert fires, it starts a Lambda function, and the function disables the distributions, so a flood of requests stops costing money. It is a new feature, to start with `/forge:kickoff`.

## Done, won't do

### The renewal after 65 minutes isn't checked by hand
Found: 09-cognito-and-the-jwt-authorizer-in-aws @ 966bd05
Axis: spec
Why won't do: the risk is low. The e2e tests cover the renewal with a fake token.

### A refused e2e run can delete another run's test results
Found: 05-tests-for-the-theme @ c382f3a
Axis: spec
Why won't do: only a person who starts a second e2e run during a run can cause it. If the second run deletes the first run's results, that's what the person intended.

### A git tag that contains `"` makes `/version.json` invalid JSON
Found: prod-environment, branch review @ c247ab9
Axis: spec
Why won't do: the likelihood is low. People don't usually put quotes in git tags, and this project's tags don't use them.
