# Ticket 05: Spec review

Scope: diff 0252947..HEAD against ticket 05, SPEC.md rules 2-4 and rulings.md (no ruling touches ticket 05).

## Findings

### S1 | partial | new | - | e2e/tests/continue-with-google.spec.ts:321-332

Criterion: "A signed-in person on `/auth/callback` goes to `/` with no error text, in both of rule 3's cases."

The test "stores the new User when the first tab's sign-in succeeds" checks `toHaveURL("/")` and the `Bearer first-tab-token` header. It does not check `getByRole("alert")` with a count of 0, as its two sibling tests do (lines 299 and 318). The "no error text" part of the Then is not asserted for this case. The code path is correct (`SignInCallback.tsx:485` sends a success to `/` with no state), so this is a test gap only.

## Checked, no finding

- The click: `SignIn.tsx:423-425` calls `signinRedirect` with `identity_provider=Google`. `user-manager.ts:22` adds the `authorization_endpoint`, so no discovery request. The test asserts literal origin and path (`https://auth.e2e.invalid/oauth2/authorize`, allowed by the ticket's note), `Google`, `code`, `S256`, and the literal `redirect_uri`. `code_challenge` is checked as present, which matches "a `code_challenge`".
- The return: the exact `toHaveURL("/")` proves that no code or state is left in the address. The list shows "Buy milk".
- Canceled, token 400, wrong state: each asserts the literal text, the alert above the button, and `/sign-in`. Canceled and token-400 check "No User is stored" through the guard. Wrong state asserts `tokenRequests` equals `[]`.
- Another click, reload-once, signed-in with no sign-in in progress, second-tab failure: the tests match the Given and the Then.
- No hand-written token exchange: `userManager.signinRedirectCallback()` is the library's call. No e2e branch in the front end (ADR 0014).
- Loader during the callback: `PageLoader`. Error in a red Mantine `Alert` above the button.
- Routing map (`frontend/CLAUDE.md`) and `docs/structure.md` list the new files.
- Scope: `skipSigninCallback`, `SignInPageState` and the `authorization_endpoint` are all needed for the ticket. No scope creep found.
- No tautological tests found.
- Seam: all tests run at Seam 1 (Playwright, `page.route` for both Cognito trips). No seam drift.
