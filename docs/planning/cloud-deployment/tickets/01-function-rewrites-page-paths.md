# 01 - The CloudFront Function rewrites page paths

**Status:** todo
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

- [ ] **The home path**: given `<site>/`; then the Home Page.
- [ ] **An unknown page**: given `<site>/anything`; then the app's NotFound Page.
- [ ] **A reload**: given you press F5 on `<site>/`; then the Home Page again.
- [ ] **`/api` with no slash**: given `<site>/api`; then the app's NotFound Page, because `/api` with no slash isn't under `/api/`.
- [ ] **A missing file**: given `<site>/assets/missing.js`; then 403 from the bucket, not `index.html`.
- [ ] **A page path with a dot**: given `<site>/my.page`; then 403, because a dot looks like a file extension. The app has no such Page today.

### Rules 19 and 20: the check can be turned off, and dev is gone

- [ ] **The check turned off**: given `basic_auth_enabled = false`, no password, `<site>/anything`; then the app's NotFound Page with no sign-in box. The function still rewrites the path, and only skips the password.

## Acceptance criteria

- [ ] A test shows that a path under `/api/` comes back unchanged, with its query string, such as `/api/todos?completed=true` (rule 6, the `/api/` paths at seam 2).
- [ ] A test shows that a dot in an earlier segment doesn't count: only the last path segment decides.
- [ ] The commit checks of `docs/agents/verification.md` pass: lint and the type check on the committed files.
- [ ] `docs/structure.md` names the function's source file and its test.

## Notes

(Empty. `/forge:implement` adds notes here.)
