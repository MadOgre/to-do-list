# Observations

## A refused e2e run can delete another run's test results
Found: 05-tests-for-the-theme @ c382f3a
Axis: spec
Why deferred: the port check stops a second `pnpm test:e2e`, but Playwright may empty `e2e/test-results/` first, which deleted the running suite's trace files once. It needs the developer to start two runs at once, and it loses only failure files.

## The CloudFront origin ids are repeated literals
Found: 04-api-through-cloudfront @ 35c2171
Axis: standards
Why deferred: the origin ids `"site-bucket"` and `"api"` each appear twice in `infra/modules/app/site.tf`; the pattern follows the existing code, and no behavior depends on it.

## The CloudFront Function lives in `api/` and has a name that says when it runs
Found: prod-environment, during `/forge:to-spec` @ 1a448d0
Axis: standards
Why deferred: the move is a separate feature, not part of Production. `api/cloudfront-function/viewer-request.js` has nothing to do with the API: it asks for the Staging Password and sends page paths to `index.html`, for the whole site. "Viewer request" is CloudFront's name for the moment when the function runs, not for what it does. The developer prefers `infra/modules/app/cloudfront-site-gate.js`, next to `site.tf`, which reads the file. The test in `api/tests/cloudfront-function/` moves with it and needs a way to run outside `api/`, where Vitest is set up today. The move also removes the exception to the rule "`api/tests/` has the same folders as `api/src/`" in `CODING_STANDARDS.md`, which `docs/structure.md` records.

## A git tag that contains `"` makes `/version.json` invalid JSON
Found: prod-environment, branch review @ c247ab9
Axis: spec
Why deferred: `bin/upload-frontend.sh` writes the `git describe` value into `version.json` with no escaping. Git allows `"` in a tag name, but the project's tags don't use it. The developer judged the risk low.
