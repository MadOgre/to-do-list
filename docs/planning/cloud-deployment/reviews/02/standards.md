# Standards review, ticket 02

No hard findings. Rulings: none. ADR-0004 and ADR-0005 are not contradicted by the added lines.

## S1 (judgment, new): Repeated expected-request objects
api/tests/cloudfront-function/viewer-request.test.ts, test "passes the app's own API requests ... on unchanged". The three `toEqual` blocks repeat the same shape, and the three events are built by mutating `request.method` after `withAuthorization`. Possible Duplicated Code. Plainer fix: a small helper `requestWith(method, uri, querystring)`, or `it.each` over the three cases. The fix is only slightly plainer, so leaving it is acceptable.

## S2 (judgment, new): Import removal by string replace
api/tests/cloudfront-function/viewer-request.test.ts, `loadHandler`: `filledSource.replace('import cf from "cloudfront";', "")`. This is a possible kludge (CODING_STANDARDS.md section 1, "No kludges"). It breaks silently if the import line changes, and then vm throws a syntax error. The comment gives the reason, so the code is acceptable. An `expect(scriptSource).not.toContain("import ")` guard would make a failure clearer.

## S3 (judgment, new): Password compare is not constant-time
api/cloudfront-function/viewer-request.js, `password === storedPassword`. The CloudFront Function runtime has no documented constant-time compare, so a plain compare is probably the documented option. Report only, and leave it as is. A comment would help only if the developer wants the trade-off recorded.

Checked and clean: American English, straight quotes, arrow functions (the `handler` declaration keeps its documented exception), and comments that give reasons.
