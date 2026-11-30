# Standards review, ticket 01

Two judgment findings. No hard findings.

S1 (judgment, new): api/tests/cloudfront-function/viewer-request.test.ts:23-31 and :89.
Smell: Speculative Generality. `loadHandler(basicAuthEnabled: boolean)` has only `false` callers (lines 42 and 100). The `true` branch is untested and has no use yet. Recommend leaving it if the next ticket adds the password check and calls it with `true`. Otherwise drop the parameter.

S2 (judgment, new): api/tests/cloudfront-function/viewer-request.test.ts (new folder).
CODING_STANDARDS.md section 8 says "`api/tests/` has the same folders as `api/src/`". The new folder mirrors `api/cloudfront-function/`, not `api/src/`. docs/structure.md records the exception. Recommend updating the CODING_STANDARDS.md wording, not moving the test.

Checked and clean: American spelling, straight quotes, arrow functions (the handler's exception has a reason comment), Vitest imports, comments that explain why, docs/structure.md updated for the new files.
