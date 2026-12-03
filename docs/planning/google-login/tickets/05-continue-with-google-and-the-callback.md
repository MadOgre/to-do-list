# 05 - "Continue with Google" and the callback

**Status:** done
**Blocked by:** 04
**Model:** opus
**Skills:** `tdd` for the test-first loop at the browser seam
**Pattern:** the callback page: first of its kind, confirmed by the spec's Prior Art: use `react-oidc-context`'s documented pattern, with no hand-written token exchange. `frontend/src/pages/NotFound/`, with `PageLayout`: copy the Page's shape. Don't copy: its text or its link.

## What to build

"Continue with Google" signs the person in with one click, with no Cognito page in between. A failed or canceled sign-in shows an error, and the person can try again.

- The click sends the browser straight to Cognito's `/oauth2/authorize`. The address carries `identity_provider=Google`, `response_type=code`, a PKCE `code_challenge` with `code_challenge_method=S256`, and the `redirect_uri` of `/auth/callback`. Cognito then sends the browser on to Google.
- After a successful sign-in, the person always lands on `/`. The address then holds no code and no state.
- For a signed-out person, every failure at `/auth/callback` ends on `/sign-in`. A failure is any visit that doesn't store a new User. These visits are failures: an `error` parameter of any value, no `code`, no stored state, a `state` that doesn't match the stored state, or a failed token request. The Sign-in Page then shows "Could not sign you in. Try again." above the button. The app stores no User. A `state` that doesn't match the stored state sends no token request.
- Each text shows once: a reload of `/sign-in` shows the Sign-in Page with no text.
- A signed-in person who opens `/auth/callback` with no sign-in in progress goes to `/`, with no error text. If a sign-in is in progress for a signed-in person, for example from a second tab, a success stores the new User and goes to `/`. A failure keeps the stored User and goes to `/`, with no error text.
- The text shows in a red Mantine `Alert` inside the card, above the button, as "Could not load your todos." shows on the Home Page.
- While the library handles the callback: the page's background and header, with a Mantine `Loader` where the card goes.

## Seam under test

Seam 1: the app in the browser at `http://localhost:9000` (Playwright, with the dev server in e2e mode). Tests of the Sign-in Page skip the stored User. The e2e config's fake Cognito settings replace `auth.todos-staging.msemko.com`. The tests catch both trips to Cognito with `page.route`, and answer the token request.

## Do not

- Don't hand-write the token exchange, and don't use AWS Amplify (Rejected Alternatives).
- Don't put an e2e branch into the React front end (ADR 0014).
- The Sign-in Page uses the same theme as the Home Page (Invariant 5).

## Testing acceptance criteria

### Rule 2: "Continue with Google" signs the person in

- [x] **The click**: given the Sign-in Page on `http://localhost:9000/sign-in`; then the browser goes to `https://auth.todos-staging.msemko.com/oauth2/authorize`, with `identity_provider=Google`, `response_type=code`, a `code_challenge` with `code_challenge_method=S256`, and `redirect_uri=http://localhost:9000/auth/callback`.
  Test: `e2e/tests/continue-with-google.spec.ts::Continue with Google > sends the browser straight to Cognito's Google sign-in, with PKCE`
- [x] **The return**: given Cognito sends the browser to `/auth/callback?code=abc123&state=<the stored state>`, and the token request succeeds **(Illustration: the e2e test answers it)**; then the address becomes `/`, and the to-do screen shows the User's list. The address no longer holds the code.
  Test: `e2e/tests/continue-with-google.spec.ts::Continue with Google > signs the person in on the return from Cognito, and shows the User's list`

### Rule 4: A failed or canceled sign-in shows an error

- [x] **Canceled at Google**: given Cognito sends the browser to `/auth/callback?error=access_denied&state=<the stored state>`; then the address becomes `/sign-in`, and the Sign-in Page shows "Could not sign you in. Try again." above the button. No User is stored.
  Test: `e2e/tests/continue-with-google.spec.ts::Continue with Google > shows the sign-in error on the Sign-in Page when the person cancels at Google`
- [x] **The token request fails**: given `/auth/callback?code=abc123&state=<the stored state>`, and the token request answers `400` with `{"error":"invalid_grant"}`; then the same: `/sign-in` with "Could not sign you in. Try again."
  Test: `e2e/tests/continue-with-google.spec.ts::Continue with Google > shows the sign-in error when the token request fails`
- [x] **A wrong `state`**: given `/auth/callback?code=abc123&state=not-the-stored-one`; then the same. No token request is sent.
  Test: `e2e/tests/continue-with-google.spec.ts::Continue with Google > shows the sign-in error for a state that doesn't match, and sends no token request`
- [x] **Another click**: given the error text shows, and the person clicks "Continue with Google"; then the browser goes to Cognito again, as in rule 2.
  Test: `e2e/tests/continue-with-google.spec.ts::Continue with Google > starts a new sign-in on another click after the sign-in error`

In the e2e run, the fake Cognito domain from the e2e config takes the place of `auth.todos-staging.msemko.com` in "The click".

## Acceptance criteria

- [x] A reload of `/sign-in` after the error shows the Sign-in Page with no text.
  Test: `e2e/tests/continue-with-google.spec.ts::Continue with Google > shows the sign-in error once: a reload of the Sign-in Page shows no text`
- [x] A signed-in person on `/auth/callback` goes to `/` with no error text, in both of rule 3's cases.
  Test: `e2e/tests/continue-with-google.spec.ts::Continue with Google > sends a signed-in person on to the to-do screen from the callback with no sign-in in progress`
  Test: `e2e/tests/continue-with-google.spec.ts::Continue with Google > keeps the stored User when the first tab's sign-in fails, and shows the to-do screen`
  Test: `e2e/tests/continue-with-google.spec.ts::Continue with Google > stores the new User when the first tab's sign-in succeeds, and shows the to-do screen`
- [x] The frontend's routing map names the callback page.
- [x] `docs/structure.md` lists each new file.
- [x] The commit checks in `docs/agents/verification.md` pass.

## Notes

Base: 0252947cb4afc92cda26f18618e14706f9dc216f

Review (round one, `docs/planning/google-login/reviews/05/`):
- Fixed, blocking: Standards S1 (`hard`): the spec file had four `test.describe` blocks. The file now has one.
- Fixed, blocking: Spec S1: the second-tab success test now checks that no alert shows.
- Non-blocking (`judgment`), not fixed: S2 (the hard-coded `https://auth.e2e.invalid` repeats `FAKE_COGNITO_DOMAIN`), S3 (the Sign-in Page uses `useAuth`, the callback uses `userManager`), S4 (the lazy `useState` initializer in `SignIn.tsx`), S5 (the `skipSigninCallback` comment in `main.tsx`), S6 (the non-null assertions on `boundingBox`).
- Deferred to `observations.md`: 0.
- Declined: none.

Handoff for later builders:
- `<AuthProvider>` has `skipSigninCallback`. The `SignInCallback` Page calls `userManager.signinRedirectCallback()`. The provider's automatic callback drops the stored User on a failure, and rule 3 needs that User.
- To pass a text to the Sign-in Page, use the navigation state `SignInPageState` in `frontend/src/types/sign-in-page-state.ts`. Ticket 07 can add its field there.
- The Sign-in Page clears the history state only while its status is `signed-out`. A `navigate(...)` in a Page's effect runs after a child `<Navigate>`'s effect, and undoes that redirect.
- `continue-with-google.spec.ts` has the local helpers `startSignIn`, `answerTokenRequest`, `signIn` and `signInInSecondTab`, and an unsigned `ID_TOKEN` with `sub: e2e-user`. Move them to `e2e/fixtures.ts` only when a second spec needs them.
- WebKit refuses a `302` from `route.fulfill`. Fulfill `/oauth2/authorize` with a placeholder page, then `page.goto` the callback address.
- Answers for the Cognito domain need `Access-Control-Allow-Origin: *`.
- `e2e/tests/sign-in-page.spec.ts` (ticket 04) has nested `describe` blocks, against section 9 of `CODING_STANDARDS.md`. No ticket fixes the file yet.
