# 07 - A failed renewal or a `401` ends the session

**Status:** done
**Blocked by:** 06
**Model:** opus
**Skills:** `tdd` for the test-first loop at the browser seam
**Pattern:** `frontend/src/query-client.ts`: copy the central error place for the `401`. Don't copy: the pop-up message. The failed renewal: first of its kind, confirmed by the spec's Prior Art: use `react-oidc-context`'s documented pattern.

## What to build

When the stored tokens are useless, the person sees the Sign-in Page with "Your session ended. Sign in again."

- Every failed renewal deletes the stored User: an error answer and a network error alike. The address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again." This includes a failed renewal on `/sign-in` itself (rule 3), and on every page except `/privacy`.
- On `/privacy`, the person stays on `/privacy` instead. The footer link changes to "Back to sign in", and no text shows.
- A `401` from any todos request deletes the stored User. The address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again." A `401` shows no pop-up message, also for a change.
- Each text shows once: a reload of `/sign-in` shows the Sign-in Page with no text.

## Seam under test

Seam 1: the app in the browser at `http://localhost:9000` (Playwright, with the dev server in e2e mode). A test catches the renewal request to `/oauth2/token` with `page.route`, and answers it or fails it. A test answers a todos request with `401` with `page.route`.

## Do not

- A failed change still shows its pop-up message, except for a `401` (Invariant 3).
- Don't put an e2e branch into the React front end (ADR 0014).

## Testing acceptance criteria

### Rule 7: A failed renewal shows the Sign-in Page

- [x] **The refresh token expired**: given a stored User whose access token expired a minute ago; the renewal request to `/oauth2/token` answers `400` with `{"error":"invalid_grant"}`; then the stored User is deleted, the address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again."
  Test: `e2e/tests/failed-renewal.spec.ts::A failed renewal ends the session when the refresh token has expired`
- [x] **On the Privacy Policy Page**: given the same stored User; the person reads `/privacy` when the renewal fails; then the stored User is deleted. The address stays `/privacy`, and the footer link reads "Back to sign in". No text shows.
  Test: `e2e/tests/failed-renewal.spec.ts::A failed renewal ends the session on the Privacy Policy Page, and the person stays there`
- [x] **Cognito can't be reached**: given the same, but the renewal request fails with a network error; then the same result.
  Test: `e2e/tests/failed-renewal.spec.ts::A failed renewal ends the session when Cognito can't be reached`

### Rule 13: A `401` from the API ends the session

- [x] **Loading the list**: given a signed-in User; `GET /api/todos` answers `401`; then the stored User is deleted, the address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again."
  Test: `e2e/tests/unauthorized-response.spec.ts::A 401 from the API ends the session when the list loads`
- [x] **A change**: given a signed-in User on `/`; the person creates "Call mom", and `POST /api/todos` answers `401`; then the same. No pop-up message shows.
  Test: `e2e/tests/unauthorized-response.spec.ts::A 401 from the API ends the session when a change gets a 401, with no pop-up message`

## Acceptance criteria

- [x] A failed change with another status still shows its pop-up message (Invariant 3).
- [x] The frontend's routing map describes the `401` handling next to the pop-up messages.
- [x] `docs/structure.md` lists each new file.
- [x] The commit checks in `docs/agents/verification.md` pass.

## Notes

Base: ee53e928946d04804f1151aa7acbf41c191a43b3

Review (round one, `docs/planning/google-login/reviews/07/`):
- Fixed, blocking: Spec S1 (wrong behavior): a failed automatic renewal on the NotFound Page deleted the User, but the person stayed on the page with no text. Source: this ticket's What to build, "on every page except `/privacy`". The NotFound Page now sends the person to `/sign-in` with `sessionEnded`. Test: `e2e/tests/failed-automatic-renewal.spec.ts::A failed automatic renewal ends the session while the person is on the NotFound Page`.
- Non-blocking (`judgment`), not fixed: J1 (two `expectNoStoredUser` helpers with different bodies), J2 (the module-level listener Set in `session-end.ts`), J3 (`MAX_RETRIES` copies React Query's default of 3).
- Deferred to `observations.md`: 0.
- Full e2e suite: 62 of 62 passed in the build, because the ticket changes the auth module and `query-client.ts` (the 05 ruling). The fix round ran the affected specs only: 4 of 4.

Handoff for later builders, mostly ticket 08:
- `endSession()` in `frontend/src/auth/session-end.ts` tells every mounted `useSessionEnded()` hook, then calls `userManager.removeUser()`. A `silentRenewError` listener calls `endSession`.
- "Sign out" must NOT call `endSession`. Otherwise the Sign-in Page shows "Your session ended".
- `useSessionEnded()` is true only in a component that was mounted when the session ended.
- A page that must react to a failed automatic renewal: call `useSessionEnded`, wait for `!isAuthenticated`, then navigate to `/sign-in` with `{ sessionEnded }`. `SignInRequired` and the NotFound Page do this.
- `query-client.ts` ends the session on a `401` from a read (`QueryCache.onError`) and from a change (`MutationCache.onError`, before the pop-up). Reads don't retry a `401`.
- `SignInPageState` has two optional fields: `signInFailed?` and `sessionEnded?`.
