# 02 - The CloudFront Function checks the Staging Password

**Status:** done
**Blocked by:** 01
**Model:** opus
**Skills:** `tdd` for the test-first loop at the function's handler
**Pattern:** first of its kind, confirmed by the Prior Art table in `decisions.md` ("the first CloudFront code in the project") and by no CloudFront code in `infra/`. The test: `api/tests/database/dynamodb-client-config.test.ts`: copy the shape of a small test of one exported function, with literal values; don't copy its import of the code, because a CloudFront Function can't use `export`.

## What to build

When `basic_auth_enabled` is on, the CloudFront Function checks the Staging Password before the path rewrite of ticket 01. The function reads the key `password` from the KeyValueStore. The function checks the password in the `Authorization: Basic …` header, and ignores the user name. The header's value is the scheme `Basic`, then base64 of `user:password`. The function splits at the first colon, because a user name can't hold a colon (RFC 7617), and a password can.

The function returns 401 with `WWW-Authenticate: Basic realm="Staging"` and the plain-text body "Staging needs a password." in each of these cases:

- The header is missing, or its scheme isn't `Basic`, or its value isn't valid base64, or the decoded value has no colon. The function compares the scheme without regard to case, so `basic` also counts as `Basic`.
- The password doesn't match the stored value exactly.
- The key is missing, the stored value is empty, or the read from the store fails. These cases let nobody in.

With the right password and any user name, or none, the request goes on to the rewrite of ticket 01. Requests under `/api/` with the right password pass on unchanged, so the app's own requests need no second sign-in. When `basic_auth_enabled` is off, the function skips the check, as in ticket 01.

## Seam under test

Seam 2: the CloudFront Function's handler, in an API Vitest test, in the Node `vm` sandbox of ticket 01. A stand-in replaces the `cloudfront` module's KeyValueStore: with a password, with no `password` key, or with a read that fails. The test checks the 401 response (its status, its `WWW-Authenticate` header and its body), or the returned request (its URI).

At this seam, "the browser shows its sign-in box, named "Staging"" passes when the response is 401 with `WWW-Authenticate: Basic realm="Staging"`. "The page shows "Staging needs a password."" passes when the 401's body is that text. A scenario whose Then is a Page passes when the request comes back with the right URI. The closing manual check of ticket 08 confirms the browser's part.

## Do not

- Don't put the password in the function code, in git or in the Terraform state. The password lives only in the KeyValueStore.
- Don't check the user name.
- Don't let a missing, empty or unreadable password in.
- Don't change the frontend (invariant 3).
- Don't reach AWS from the test.

## Testing acceptance criteria

### Rules 1 to 3: the Staging Password

- [x] **No password, a page**: given a fresh browser opens `<site>/`; then 401, and the browser shows its sign-in box, named "Staging".
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function with basic_auth_enabled = true > answers a page request with no password with 401 and the sign-in box named Staging`
- [x] **No password, the API**: given `curl <site>/api/todos`, with no password; then 401, with the body "Staging needs a password." No Todos come back.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function with basic_auth_enabled = true > answers an API request with no password with 401 and the body, so no Todos come back`
- [x] **Wrong password**: given the password `orange-dog`; then 401, and the sign-in box shows again.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function with basic_auth_enabled = true > answers a wrong password with 401, so the sign-in box shows again`
- [x] **Cancel**: given you press Cancel in the sign-in box; then the page shows "Staging needs a password.".
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function with basic_auth_enabled = true > shows the page Staging needs a password. when the visitor presses Cancel in the sign-in box`
- [x] **No password set yet**: given the KeyValueStore has no `password` key, and you type `orange-cat`; then 401.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function with basic_auth_enabled = true > answers with 401 while the KeyValueStore has no password key, even for orange-cat`
- [x] **The right password**: given you type any user name, such as `me`, or none, and `orange-cat`; then the Home Page shows the Todos from the staging table.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function with basic_auth_enabled = true > sends the right password with any user name to the Home Page`
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function with basic_auth_enabled = true > sends the right password with no user name to the Home Page`
- [x] **Normal use**: given after you sign in, you add the Todo "Buy milk", complete it, then press "Clear Completed"; then each change works, and no second sign-in box shows.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function with basic_auth_enabled = true > passes the app's own API requests with the right password on unchanged, so no second sign-in box shows`

## Acceptance criteria

- [x] Tests cover each 401 case of the list above. The cases are a scheme that isn't `Basic`, invalid base64, no colon, an empty stored value and a failed read. Tests also show that `basic` in lowercase passes, and that a password with a colon in it works.
- [x] The tests of ticket 01 still pass, and the check turned off still skips the password.
- [x] The commit checks of `docs/agents/verification.md` pass: lint and the type check on the committed files.

## Notes

Base: e2776b99c8ab139d1dc3023d89ade02a2df5af0a

Review (round one fixed everything that blocked; reports in `reviews/02/`):
- Fixed: Spec F1. `atob` gave Latin-1, so a correct non-ASCII password got 401. Ruling 02: the function decodes the credentials as UTF-8. Invalid UTF-8 gets 401.
- Accepted, non-blocking: Standards S1. Three similar request blocks in the "Normal use" test. The repetition keeps each method's case readable.
- Accepted, non-blocking: Standards S2. The loader removes the import line by a string replace. A comment in the test gives the reason, and `vm` can't parse `import`.
- Accepted, non-blocking: Standards S3. The password compare is `===`, not constant-time. A timing attack through CloudFront isn't practical for a staging password.
- Deferred: 0.

Handoff for later tickets:
- The function calls `cf.kvs()` with no ID. The Terraform for the function needs `key_value_store_associations` with the KeyValueStore.
- `basic_auth_enabled` is still the only template variable.
- The function's source can't hold `${`, so it uses no template literals with interpolation.
- The runtime docs don't list `charCodeAt` or `toString(16)`. The UTF-8 decode uses `codePointAt` and `decodeURIComponent`.
- The test loader removes the exact line `import cf from "cloudfront";`. Keep that line as it is.
- Only the Node `vm` proves the behavior for invalid base64 and invalid UTF-8. Ticket 08's manual check covers the real runtime.
