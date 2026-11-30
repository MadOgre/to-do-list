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
