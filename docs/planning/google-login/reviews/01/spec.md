# Spec review: ticket 01 (the dev server reads the token)

Base: 767f235. Commit: 6a93d19. No rulings file.

## Summary

The diff covers ticket 01 fully. All seven ticked scenarios have a test at Seam 3 (`readToken` and `devAuth` in `api/dev/dev-auth.ts`). Each test sets up the Given through that function and checks the Then as literal values. The "valid token" test checks the returned claims, as the ticket's note (line 52) allows. The tests are not tautological: the expected values are literal objects, or the input claims passed through unchanged.

The other acceptance criteria are met in the diff:

- No `sub` or no `exp` gives `401`: `dev-auth.ts:71` and tests at `dev-auth.test.ts:175-181`.
- The e2e config sets `DEV_AUTH: "e2e"`: `e2e/playwright.config.ts:31`. This review cannot check the e2e pass.
- `docs/local-development.md`, `api/CLAUDE.md` and `docs/structure.md` describe the new file and the setting.
- The server returns `401` before `handler` runs (`server.ts:162-166`), and puts the claims at `requestContext.authorizer.jwt.claims` (`server.ts:78`).
- `devAuth` runs at module load (`server.ts:22`), so an unknown value stops the server at start, as `devDatabase` does.

There is no scope creep. Nothing reads `DEV_AUTH` outside `api/dev/`. There is no token package, and no response other than `401`.

## Findings

### F1 | wrong | new | - | api/dev/dev-auth.ts:58

Ticket: "A request with a valid token runs with the token's claims in the event, at the same place where API Gateway's JWT authorizer puts them."

`readPayload` passes the JSON payload through as it is, so `exp` and `iat` reach the event as numbers, and nested values pass through without a check. The real API Gateway HTTP API JWT authorizer gives every claim as a string (for example, `"exp": "1700000000"`). The location is correct, but the value types differ from the deployed event. This has no effect now: ticket 02 reads only `sub`, which is a string. Code that later reads a numeric claim would behave differently locally and in AWS. This is low risk. Confirm the deployed claim format before ticket 02 depends on it.
