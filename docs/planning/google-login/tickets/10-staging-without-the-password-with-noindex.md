# 10 - Staging without the password, with `noindex`

**Status:** done
**Blocked by:** 09
**Model:** opus
**Skills:** `tdd` for the test-first loop at the viewer response function
**Pattern:** `aws_cloudfront_function.viewer_request` in `infra/modules/app/site.tf`, with `infra/modules/app/cloudfront-site-gate.js` and `infra/tests/cloudfront-site-gate.test.ts`: copy a plain `.js` file and its vitest test. Don't copy: the password check or the KeyValueStore. The new ADR line: the existing ADRs in `docs/adr/`: copy the ADR format. ADR 0004 gets a line that names its replacement.

## What to build

The sign-in protects Staging, so the Staging Password goes. Search engines stay out of Staging.

- These go from the infrastructure: the password check in the CloudFront Function and its tests, the KeyValueStore for the password, the variable `basic_auth_enabled` and the output `password_store_arn`.
- These go from the docs: the password commands in `docs/local-development.md`, and the term **Staging Password** in the glossary.
- The CloudFront Function stays, for the path rewrites to `index.html`.
- A second CloudFront Function, only on Staging's distribution, runs at viewer response. It adds `x-robots-tag: noindex` to every response with a status below 400, with any content type: the pages, the files and `/api/*`. CloudFront doesn't run the function on a status of 400 or higher (ruling 10). It changes nothing else in the response.
- ADR 0004 names its replacement, ADR 0013. ADRs 0005, 0006 and 0007 keep their text as history.
- The glossary's **Staging** and **Production** entries mention the Staging Password today. They change to match ADR 0013.

The deploy waits for the developer's yes.

## Seam under test

Seam 5: the viewer response function, with a vitest test like `infra/tests/cloudfront-site-gate.test.ts`.

## Do not

- Don't add a `<meta name="robots">` tag or a `robots.txt` for Staging (Rejected Alternatives).
- Don't add a custom response headers policy, and keep no KeyValueStore (Free plan limits, ADR 0016).
- Don't change the text of ADRs 0005, 0006 and 0007.
- Random visitors still can't use Staging. Only the Google accounts on the Staging Google project's test list can sign in (Invariant 6).
- Production stays open to everyone (Invariant 7). Production gets no viewer response function.

## Testing acceptance criteria

### Rule 19: Staging's `noindex` header and no password

- [x] **The function**: given Staging's viewer response function gets a response with status `200` and the header `content-type: text/html`; then the response keeps its status and its headers, and gets `x-robots-tag: noindex`.
  Test: `infra/tests/cloudfront-noindex.test.ts::Staging's CloudFront Function on the viewer response > adds x-robots-tag: noindex to a page, and keeps its status and its headers`

## Acceptance criteria

- [x] The path rewrites to `index.html` still work, and their tests pass.
- [x] **From ticket 09, rule 2 on Staging:** sign in with Google on `https://todos-staging.msemko.com`. The to-do screen shows the developer's list. Verified by a manual check after the deploy.
- [x] **From ticket 09, rule 9:** on Staging, click "Sign out", then click "Continue with Google". Google asks which account to use. Verified by a manual check after the deploy.
- [x] **From ticket 09, rule 10:** `curl -i https://todos-staging.msemko.com/api/todos` with no token answers `401`. Verified by a manual check after the deploy.
- [x] `terraform fmt -check`, `terraform validate` and `terraform plan -lock=false` pass for Staging and Production.
- [x] **Rule 19, the headers:** `curl -I https://todos-staging.msemko.com/` shows `x-robots-tag: noindex` and no password prompt. The same command on `https://todos.msemko.com/` shows no `x-robots-tag`. Verified by a manual check after the deploy.
- [x] No doc, script or glossary entry names the Staging Password, except the ADRs that keep their text as history.
- [x] The infra routing map describes the two CloudFront Functions.
- [x] `docs/structure.md` lists each new file, and drops each removed file.
- [x] The commit checks in `docs/agents/verification.md` pass.

## Notes

- Base: 4ddb2c5949f9c8a82ddc54e25d077b74c335dea1
- Build: `fc05738`. The builder ran 53 of 53 infra tests, ESLint, the `infra` type check, `terraform fmt` and `terraform validate`. The Staging plan adds 1, changes 2 and destroys 1 (the password KeyValueStore). The Production plan changes only `viewer_request`'s code, plus ticket 09's changes that aren't applied yet.
- Review (round 0, `reviews/10/`): Standards no findings. Spec 1 `wrong` (F1).
- Blocking, fixed in round one: Spec F1. `infra/CLAUDE.md` said the `/api/*` behavior runs "the same two functions", but Production runs only one. The fix is `b93106f`. It also corrects the same fact in a `site.tf` comment.
- For the developer: `docs/structure.md` lists no ADR after 0009. This gap is older than ticket 10.
- Manual check after `pnpm deploy:staging` (2026-12-03): Staging `/` answers `200` with `x-robots-tag: noindex` and no password prompt. Production `/` has no `x-robots-tag`. Staging `/api/todos` answers `401` with `{"message":"Unauthorized"}`. The developer checked the sign-in, "Sign out" and Google's account choice on Staging, and all three pass.
- Spec gap: the `401` and a `403` have no `x-robots-tag`. AWS documents that CloudFront doesn't invoke viewer response functions when the origin returns a status of 400 or higher.
- Resolution (2026-12-03): the developer chose to limit rule 19 to responses with a status below 400 (ruling 10). The spec and this ticket are corrected. Round two corrects the docs and the comments that say "every response".
- Blocking, fixed in round two: the docs and the comments that said "every response" now name the limit of ruling 10 (`3ca23ab`).
- Close (2026-12-03): 1 blocking finding fixed (Spec F1). 0 accepted findings. 0 findings deferred.
- For the next builder: the comment change in `infra/modules/app/cloudfront-noindex.js` changes the function's code, so the next `pnpm deploy:staging` updates `viewer_response` with no change in behavior.
