# 07 - A failed renewal or a `401` ends the session

**Status:** todo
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

- [ ] **The refresh token expired**: given a stored User whose access token expired a minute ago; the renewal request to `/oauth2/token` answers `400` with `{"error":"invalid_grant"}`; then the stored User is deleted, the address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again."
- [ ] **On the Privacy Policy Page**: given the same stored User; the person reads `/privacy` when the renewal fails; then the stored User is deleted. The address stays `/privacy`, and the footer link reads "Back to sign in". No text shows.
- [ ] **Cognito can't be reached**: given the same, but the renewal request fails with a network error; then the same result.

### Rule 13: A `401` from the API ends the session

- [ ] **Loading the list**: given a signed-in User; `GET /api/todos` answers `401`; then the stored User is deleted, the address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again."
- [ ] **A change**: given a signed-in User on `/`; the person creates "Call mom", and `POST /api/todos` answers `401`; then the same. No pop-up message shows.

## Acceptance criteria

- [ ] A failed change with another status still shows its pop-up message (Invariant 3).
- [ ] The frontend's routing map describes the `401` handling next to the pop-up messages.
- [ ] `docs/structure.md` lists each new file.
- [ ] The commit checks in `docs/agents/verification.md` pass.

## Notes

(Empty. `/forge:implement` adds notes here.)
