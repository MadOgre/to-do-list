# 01 - The dev server reads the token

**Status:** done
**Blocked by:** None
**Model:** sonnet
**Skills:** `tdd` for the test-first loop at the token step's function
**Pattern:** `api/dev/server.ts`: copy how `toEvent` builds the event, and put the claims into it. `api/dev/dev-database.ts` and `api/tests/database/dev-database.test.ts`: copy the start-time check of a setting and its test. Don't copy: the AWS login warning.

## What to build

The local dev server plays API Gateway's part for the token. A request with no valid access token gets `401` with the body `{"message":"Unauthorized"}`, and the Route Handler doesn't run. A request with a valid token runs with the token's claims in the event, at the same place where API Gateway's JWT authorizer puts them. The dev server reads the token's payload and checks `sub` and `exp`, with no signature check and no package.

The e2e setting `DEV_AUTH=e2e` makes every request act as `e2e-user`, with a token or with none. Any other value of `DEV_AUTH` stops the dev server at start, with an error that names the setting and its one allowed value. The e2e config sets `DEV_AUTH: "e2e"`, so the e2e run, its readiness check and its fixture keep working with no token.

The token step is one exported function in the dev server's folder. It takes the `Authorization` header and the e2e setting, and returns the claims or the `401`.

The Route Handlers don't change in this ticket. They still use the Demo Owner, so the e2e tests stay green.

## Seam under test

Seam 3: one exported function in `api/dev/` for the dev server's token step. It takes the `Authorization` header and the e2e setting, and returns the claims or the `401`. The setting check copies `devDatabase` and its test. Seam 1 (the app in the browser) also shows the "No token" case of rule 17.

## Do not

- Don't add a full `aws-jwt-verify` check to the dev server, or any token package (Rejected Alternatives: a package gives no protection on `localhost`).
- Don't read the e2e setting outside the dev server's folder. The Lambda code and the React front end have no e2e branch (ADR 0014).
- Don't add a response other than `401` for a missing or bad token (Invariant 1).
- The e2e tests run only against DynamoDB Local (Invariant 10).

## Testing acceptance criteria

### Rule 16: The dev server reads the token

- [x] **A valid token**: given `Authorization: Bearer <a token with sub 7c1e9a52-… and exp 30 minutes from now>`; then `200`, with the Todos whose `owner_id` is `7c1e9a52-…`.
  Test: `api/tests/database/dev-auth.test.ts::readToken::returns the claims of a valid token`
- [x] **No header**: given no `Authorization` header; then `401` with `{"message":"Unauthorized"}`. The handler doesn't run.
  Test: `api/tests/database/dev-auth.test.ts::readToken::answers 401 when there is no Authorization header`
- [x] **Expired**: given a token whose `exp` was 1 minute ago; then `401` with `{"message":"Unauthorized"}`.
  Test: `api/tests/database/dev-auth.test.ts::readToken::answers 401 for an expired token`
- [x] **Not a token**: given `Authorization: Bearer abc`; then `401` with `{"message":"Unauthorized"}`.
  Test: `api/tests/database/dev-auth.test.ts::readToken::answers 401 when the token is not a token`

### Rule 17: The e2e setting

- [x] **With a token**: given `DEV_AUTH=e2e`; `Authorization: Bearer e2e-token`; then the request acts as `e2e-user`.
  Test: `api/tests/database/dev-auth.test.ts::readToken::acts as e2e-user with the e2e setting and a token`
- [x] **No token**: given `DEV_AUTH=e2e`; no `Authorization` header; then the request acts as `e2e-user`. The readiness check and the fixture in `e2e/fixtures.ts` work with no token.
  Test: `api/tests/database/dev-auth.test.ts::readToken::acts as e2e-user with the e2e setting and no token`
- [x] **An unknown value**: given `DEV_AUTH=yes`; then the dev server stops at start with an error that names the setting and its one allowed value, as `DATABASE` does today (`api/dev/dev-database.ts`).
  Test: `api/tests/database/dev-auth.test.ts::devAuth::refuses an unknown value`

"A valid token" checks the claims that the function returns, with `sub` `7c1e9a52-…`. The Route Handlers read the Owner from the claims only in ticket 02.

## Acceptance criteria

- [x] A token with no `sub` or no `exp` also gets the `401` (rule 16's list of cases).
- [x] The e2e config sets `DEV_AUTH: "e2e"`, and the e2e tests pass.
- [x] `docs/local-development.md` and the API's routing map describe the token step and `DEV_AUTH`.
- [x] `docs/structure.md` lists each new file.
- [x] The commit checks in `docs/agents/verification.md` pass: lint on the committed files, and the type check of each changed package.

## Notes

Base: 599e9cd2f77b606acce81f1e7d94ab5495b4cf29

Review (reviews/01/):
- Blocking: S1 (hard, new): `UnauthorizedResponse` uses `type`, not `interface`.
- Blocking: F1 (wrong, new): the claims keep a numeric `exp`. API Gateway gives every claim as a string. The ticket puts the claims "at the same place where API Gateway's JWT authorizer puts them", and ticket 02 reads them.
- Non-blocking: S2 (judgment): `DEV_AUTH` isn't in `.env.example`. The builder left it out on purpose, because only the e2e config sets it. `docs/local-development.md` documents it.
- Non-blocking: S3 (judgment): dense optional chaining, a nested ternary and a cast in `readPayload` and `readToken`.
- Non-blocking: S4 (judgment): a comment restates what `devAuth` returns.
- Declined: S5 (judgment): the boolean `e2e` flag. The ticket's seam says the function takes the e2e setting.
- Fix round one: S1 and F1, at sonnet.
- Fix round one (ce52e78): S1 and F1 are fixed. `UnauthorizedResponse` is an `interface`. `readToken` returns every claim as a string, and non-string values go through `JSON.stringify`.
- F1 fact check: the AWS docs don't state the claim type. Their only payload 2.0 example shows string values. The spec doesn't settle the type. The Lambda code reads only `sub`, which is a string either way.
- Deferred: 0 findings to `observations.md`.

Handoff for the next builder:
- `api/dev/dev-auth.ts` exports `readToken(authorization, e2e)` and `devAuth(value)`. `server.ts` puts the claims in `event.requestContext.authorizer.jwt.claims`. The event type is `APIGatewayProxyEventV2WithJWTAuthorizer`.
- `TokenClaims` is `Record<string, string>`. An array claim becomes its `JSON.stringify` form. The form that AWS uses for an array claim is unconfirmed. Don't rely on array claims.
- Without `DEV_AUTH`, `pnpm dev` answers `401` to the current frontend, because the frontend sends no token yet. This lasts until the frontend tickets.
