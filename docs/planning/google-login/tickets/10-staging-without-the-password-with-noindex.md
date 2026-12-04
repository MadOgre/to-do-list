# 10 - Staging without the password, with `noindex`

**Status:** todo
**Blocked by:** 09
**Model:** opus
**Skills:** `tdd` for the test-first loop at the viewer response function
**Pattern:** `aws_cloudfront_function.viewer_request` in `infra/modules/app/site.tf`, with `infra/modules/app/cloudfront-site-gate.js` and `infra/tests/cloudfront-site-gate.test.ts`: copy a plain `.js` file and its vitest test. Don't copy: the password check or the KeyValueStore. The new ADR line: the existing ADRs in `docs/adr/`: copy the ADR format. ADR 0004 gets a line that names its replacement.

## What to build

The sign-in protects Staging, so the Staging Password goes. Search engines stay out of Staging.

- These go from the infrastructure: the password check in the CloudFront Function and its tests, the KeyValueStore for the password, the variable `basic_auth_enabled` and the output `password_store_arn`.
- These go from the docs: the password commands in `docs/local-development.md`, and the term **Staging Password** in the glossary.
- The CloudFront Function stays, for the path rewrites to `index.html`.
- A second CloudFront Function, only on Staging's distribution, runs at viewer response. It adds `x-robots-tag: noindex` to every response, with any status and any content type: the pages, the files and `/api/*`. It changes nothing else in the response.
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

- [ ] **The function**: given Staging's viewer response function gets a response with status `200` and the header `content-type: text/html`; then the response keeps its status and its headers, and gets `x-robots-tag: noindex`.

## Acceptance criteria

- [ ] The path rewrites to `index.html` still work, and their tests pass.
- [ ] **From ticket 09, rule 2 on Staging:** sign in with Google on `https://todos-staging.msemko.com`. The to-do screen shows the developer's list. Verified by a manual check after the deploy.
- [ ] **From ticket 09, rule 9:** on Staging, click "Sign out", then click "Continue with Google". Google asks which account to use. Verified by a manual check after the deploy.
- [ ] **From ticket 09, rule 10:** `curl -i https://todos-staging.msemko.com/api/todos` with no token answers `401`. Verified by a manual check after the deploy.
- [ ] `terraform fmt -check`, `terraform validate` and `terraform plan -lock=false` pass for Staging and Production.
- [ ] **Rule 19, the headers:** `curl -I https://todos-staging.msemko.com/` shows `x-robots-tag: noindex` and no password prompt. The same command on `https://todos.msemko.com/` shows no `x-robots-tag`. Verified by a manual check after the deploy.
- [ ] No doc, script or glossary entry names the Staging Password, except the ADRs that keep their text as history.
- [ ] The infra routing map describes the two CloudFront Functions.
- [ ] `docs/structure.md` lists each new file, and drops each removed file.
- [ ] The commit checks in `docs/agents/verification.md` pass.

## Notes

(Empty. `/forge:implement` adds notes here.)
