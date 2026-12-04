# Spec review: ticket 10 (Staging without the password, with `noindex`)

Base: 767f2350544b8c185594a0f2e915a039b80a8bbc. Commit: fc05738. Rulings checked: the two rulings for 09 apply. Ticket 10 carries the Staging checks for rules 2, 9 and 10, and those checks are manual, after the deploy.

## Findings

### F1 | wrong | new | - | infra/CLAUDE.md:32

Ticket: "The infra routing map describes the two CloudFront Functions."

The `/api/*` row says "the same two functions". On Production, `/api/*` runs only the viewer request function, because `noindex_enabled` is off there. The `site.tf` comment at the `ordered_cache_behavior` (about line 122) says "The same two functions run here" with the same problem. The map is close, but it states a fact that is wrong for Production. Suggest "the same functions" or "and, on Staging, the viewer response function".

## Checked and met

- Rule 19 scenario test: `infra/tests/cloudfront-noindex.test.ts:582` sets up the Given through Seam 5: status `200` and `content-type: text/html`. It runs the real source in a vm sandbox, and checks the whole response with `toEqual` against literal values. The check covers the status, the kept headers and `x-robots-tag: noindex`. The test is not tautological and has no seam drift.
- `cloudfront-noindex.js` sets the header with no condition on status or content type, and changes nothing else.
- The password check, its tests, the KeyValueStore, `basic_auth_enabled` and `password_store_arn` are gone. The viewer request function stays, and the path rewrite tests are kept.
- The viewer response function exists only when `noindex_enabled` is on. Only `envs/staging` sets it, so Production gets no viewer response function (Invariant 7). The function is attached to both the default behavior and `/api/*`.
- The diff adds no response headers policy, no KeyValueStore, no meta robots tag and no `robots.txt`. It does not change ADRs 0005, 0006 or 0007.
- ADR 0004 already says "Superseded by ADR 0013" (not in this diff, but the criterion is met).
- The glossary's Staging and Production entries match ADR 0013 and Invariant 7. The Staging Password term is removed.
- No doc, script or glossary entry outside `docs/planning/` and the ADRs names the Staging Password. `docs/structure.md` only names ADR 0004's filename.
- `docs/structure.md` lists `cloudfront-noindex.js` and `cloudfront-noindex.test.ts`, and drops the KeyValueStore and the password descriptions.
- The removed `cloudfront-keyvaluestore` comment in `infra/account/main.tf` is cleanup that the "no doc names the Staging Password" criterion covers. It is not scope creep.

## Not verifiable from the diff

The terraform checks, the commit checks and the post-deploy manual checks (rules 2, 9, 10 and 19 on the headers) are still unticked, as expected before the deploy.
