# 01 - The CloudFront Function rewrites page paths

**Status:** done
**Blocked by:** None
**Model:** opus
**Skills:** `tdd` for the test-first loop at the function's handler
**Pattern:** the function: first of its kind, confirmed by the Prior Art table in `decisions.md` ("the first CloudFront code in the project") and by no CloudFront code in `infra/`. The test: `api/tests/database/dynamodb-client-config.test.ts`: copy the shape of a small test of one exported function, with literal values; don't copy its import of the code, because a CloudFront Function can't use `export`.

## What to build

The CloudFront Function's source, and its Vitest test in `api/`. The function runs on the viewer request. A page path without a file extension, such as `/` or `/anything`, goes to `/index.html`. The browser keeps its URL, so the app's router reads the original path. A path whose last segment has a file extension (a dot) passes on unchanged. A path that starts with `/api/` passes on unchanged, with its query string. `/api` with no slash is a page path.

The function has the `basic_auth_enabled` value. Terraform sets the value into the code when it creates the function, so the source holds a place for the value that Terraform fills. The test fills the value the same way that Terraform will. This ticket builds no password check: the function always skips the password. Ticket 02 adds the check when the value is on.

The function uses the `cloudfront-js-2.0` runtime. The source lives in its own file. The builder picks the folder, and records it in `docs/structure.md`. Nothing in `infra/` changes in this ticket.

## Seam under test

Seam 2: the CloudFront Function's handler, in an API Vitest test. The test loads the function's source file into a Node `vm` sandbox. The test sets `basic_auth_enabled` as Terraform does. The test gives the handler a CloudFront viewer-request event, and checks the returned request (its URI).

At this seam, a scenario whose Then is a Page passes when the returned URI is `/index.html`. A scenario whose Then is a 403 from the bucket passes when the request comes back unchanged. The closing manual check of ticket 08 confirms the Pages and the 403s through CloudFront.

## Do not

- Don't add a custom error response to send unknown paths to `index.html`: it also turns the API's own 404 into `index.html`.
- Don't rewrite any path under `/api/`.
- Don't change the frontend. The frontend calls the API at the relative path `/api` (invariant 3).
- Don't reach AWS from the test.

## Testing acceptance criteria

### Rules 5 to 8: the paths

- [x] **The home path**: given `<site>/`; then the Home Page.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function on the viewer request > sends the home path to index.html, so the Home Page loads`
- [x] **An unknown page**: given `<site>/anything`; then the app's NotFound Page.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function on the viewer request > sends an unknown page path to index.html, so the app shows its NotFound Page`
- [x] **A reload**: given you press F5 on `<site>/`; then the Home Page again.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function on the viewer request > sends the home path to index.html again on a reload`
- [x] **`/api` with no slash**: given `<site>/api`; then the app's NotFound Page, because `/api` with no slash isn't under `/api/`.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function on the viewer request > sends /api with no slash to index.html, because only paths under /api/ go to the API`
- [x] **A missing file**: given `<site>/assets/missing.js`; then 403 from the bucket, not `index.html`.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function on the viewer request > passes a missing file on unchanged, so the bucket answers 403 and not index.html`
- [x] **A page path with a dot**: given `<site>/my.page`; then 403, because a dot looks like a file extension. The app has no such Page today.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function on the viewer request > passes a page path with a dot on unchanged, because a dot looks like a file extension`

### Rules 19 and 20: the check can be turned off, and dev is gone

- [x] **The check turned off**: given `basic_auth_enabled = false`, no password, `<site>/anything`; then the app's NotFound Page with no sign-in box. The function still rewrites the path, and only skips the password.
  Test: `api/tests/cloudfront-function/viewer-request.test.ts::the CloudFront Function with basic_auth_enabled = false > skips the password and still sends a page path to index.html, so no sign-in box shows`

## Acceptance criteria

- [x] A test shows that a path under `/api/` comes back unchanged, with its query string, such as `/api/todos?completed=true` (rule 6, the `/api/` paths at seam 2).
- [x] A test shows that a dot in an earlier segment doesn't count: only the last path segment decides.
- [x] The commit checks of `docs/agents/verification.md` pass: lint and the type check on the committed files.
- [x] `docs/structure.md` names the function's source file and its test.

## Notes

Base: 66d9410c2abc069fe338e27d41f8f23899e19c5f

Review (round one fixed everything that blocked; reports in `reviews/01/`):
- Fixed: Spec S1. A bare `${` or `%{` in a comment broke Terraform's `templatefile()`. The test now renders the source as `templatefile()` does, and fails on any bare sequence.
- Accepted, non-blocking: Standards S1. `loadHandler`'s boolean has only `false` callers. Ticket 02 adds the `true` callers.
- Accepted, non-blocking: Standards S2. `tests/cloudfront-function/` mirrors `api/cloudfront-function/`, not `api/src/`. The function is outside `src/` because `src/` is the Lambda bundle. `docs/structure.md` records the reason.
- Deferred: 0.

Handoff for later tickets:
- The source is `api/cloudfront-function/viewer-request.js`. From `infra/modules/app/`, the path is `${path.module}/../../../api/cloudfront-function/viewer-request.js`.
- Terraform reads the source as a template. Write a literal dollar sign or percent sign before an opening brace twice. The test's `renderTemplate` throws on a bare sequence.
- `renderTemplate` throws on a `${name}` that it doesn't get. A ticket that adds a template variable must pass it in `loadHandler`.
- The test loads the source with `vm.runInNewContext`, which can't parse `import`. Ticket 02 needs `import cf from "cloudfront"` for the KeyValueStore, so ticket 02 must change the loader.
- The password check goes before the `/api/` branch: check, then `/api/`, then the rewrite.
- `basicAuthEnabled` has an `eslint-disable-next-line` for unused vars. Ticket 02 removes it when the code reads the value.
- The test helper `viewerRequest(uri, querystring?)` builds an event with no headers. Ticket 02 adds headers.
