# Spec review: ticket 01, the CloudFront Function rewrites page paths

Base: 8260c72 (ticket base 66d9410). Commit: aab27f1.

## Findings

### S1 | wrong | new | wrong behavior on a reachable input

Ticket: "Terraform sets the value into the code when it creates the function, so the source holds a place for the value that Terraform fills. The test fills the value the same way that Terraform will."

`api/cloudfront-function/viewer-request.js:8` has this comment:

    // templatefile(), so a literal "${" or "%{" must be written "$${" or "%%{".

Terraform's `templatefile()` parses the whole file, comments included. The bare `${` and `%{` in this comment start an interpolation and a directive. The template then fails to parse, or it renders wrong. The comment breaks the rule that it states. When ticket 08 points `templatefile()` at this file, Terraform can't create the function.

The test does not catch this. The test fills the value with `replaceAll("${basic_auth_enabled}", ...)` (`api/tests/cloudfront-function/viewer-request.test.ts:63`). A `replaceAll` is not "the same way that Terraform will": the test skips template parsing and `$${` escapes. This is seam drift on the fill step. A fix: write the comment with `$${` and `%%{`, or remove the literal sequences. A test-side unescape of `$${` to `${` would also bring the fill closer to Terraform's.

## Checked, no finding

- All 7 ticked scenarios. Each named test exists, sets the Given at seam 2 (vm sandbox, viewer-request event, value filled), and checks the Then as a literal URI (`/index.html`, `/assets/missing.js`, `/my.page`). The "check turned off" test also checks that the result has no `statusCode`.
- AC: the `/api/` path keeps its query string. The test at `viewer-request.test.ts:125` compares the whole literal request.
- AC: only the last segment decides. The test at `viewer-request.test.ts:119` uses `/v1.2/anything`.
- AC: `docs/structure.md` names both files.
- `/api` with no slash is rewritten, and `/api/` paths are not. No custom error response. No changes in `infra/` or in the frontend. Runtime `cloudfront-js-2.0` is noted, and `handler` is a function declaration.
- No tautological tests. No scope creep.
- I did not run the lint and type-check AC.
