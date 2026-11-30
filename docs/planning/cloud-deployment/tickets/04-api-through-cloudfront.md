# 04 - `/api/*` reaches the API through CloudFront

**Status:** done
**Blocked by:** 03
**Model:** sonnet
**Skills:** `signing-in-to-aws` for an expired AWS session during `terraform plan -lock=false`
**Pattern:** `infra/modules/app/main.tf` (the first CloudFront code in the project): copy the `local.prefix` names; one comment above each resource or block that isn't obvious. Nothing to leave out.

## What to build

The whole app works at the staging URL. The distribution gets a second behavior, `/api/*`, which sends requests to the HTTP API:

- Every method, and no caching.
- The origin is the API's own domain, with no origin path, because the API uses the `$default` stage.
- The behavior forwards the query string and every viewer header except `Host`, so that API Gateway gets its own host name. AWS's managed policies `CachingDisabled` and `AllViewerExceptHostHeader` do this.
- The viewer protocol policy is `redirect-to-https`, as on the default behavior.
- The same CloudFront Function runs on the viewer request, so `/api/*` asks for the Staging Password too.

The API's answers, its errors among them, come back as they do from the API Gateway URL. After a password change, an open tab gets 401 on its next `/api` request, and the browser shows the sign-in box again. The frontend doesn't change.

`infra/CLAUDE.md` gets the `/api/*` behavior in its "where to find" table.

## Seam under test

Seam 1: a manual check on real AWS. Each step that changes AWS waits for the developer's yes.

## Do not

- Don't add a custom error response to the distribution: it turns the API's own 404 into `index.html`.
- Don't let only the pages ask for the password: `/api/*` runs the same function.
- Don't block or change the API Gateway URL: the URL stays open (Deferred in `decisions.md`).
- Don't change the API's code. The API's responses and outcome codes stay the same (invariant 8).
- Don't change the frontend (invariant 3).

## Testing acceptance criteria

### Rule 4: a password change takes effect within seconds

- [x] **A change while a tab is open**: given the password changes from `orange-cat` to `green-cat`, and you then complete a Todo in an open tab; then the browser shows the sign-in box. After you type `green-cat`, the change goes through.

### Rules 5 to 8: the paths

- [x] **A query string**: given `DELETE <site>/api/todos?completed=true`; then 204, and the Completed Todos are gone.
- [x] **No query string**: given `DELETE <site>/api/todos`; then 400, with the outcome `invalid_query`, the same as from the API Gateway URL.
- [x] **An unknown ID**: given `PATCH <site>/api/todos/019ac000-9999-7000-8000-000000000000`, with the body `{"completed":true,"version":1}`; then 404, with the outcome `not_found`.
- [x] **An unknown route**: given `GET <site>/api/nope`; then 404, with API Gateway's own body `{"message":"Not Found"}`, not `index.html`.

## Acceptance criteria

- [x] `terraform plan -lock=false` in the staging folder shows only the change to the distribution.
- [x] The manual check passes, with steps 2, 5, 6, 9, 10 and 12 of the spec's closing check. The builder writes the steps out with the project's real values. Add the query-string and unknown-ID scenarios, with `curl -u me:<password>`.
- [x] The full checks of `docs/agents/verification.md` pass, because this ticket changes `infra/`.

## Notes

Base: e338e07b558df1e02246cb8f0baaf2e1ee80e048

Review (no fix round needed; reports in `reviews/04/`):
- Settled at the close: Spec F1. The manual-check boxes and the plan box were unticked before the check. The developer passed the manual check, and the plan after the deploy shows "No changes".
- Out of scope: Standards S1, the origin id `"api"` as a repeated literal, like `"site-bucket"`. Added to `docs/planning/observations.md`.
- Deferred: 1 (Standards S1).
- Checks: the plan before the deploy showed only the distribution change (0 to add, 1 to change, 0 to destroy). `pnpm verify` and `pnpm check:dev-start` passed.

Handoff for later tickets:
- The whole app works at `https://d214kmg6sg3gm9.cloudfront.net`, and `/api/*` asks for the Staging Password too.
- The `/api/*` origin is the API Gateway domain `ury7b0ilbi.execute-api.us-east-1.amazonaws.com`, with `CachingDisabled` and `AllViewerExceptHostHeader`.
- The developer chose the Staging Password, and may have changed it in step 12. Don't assume `orange-cat`.
