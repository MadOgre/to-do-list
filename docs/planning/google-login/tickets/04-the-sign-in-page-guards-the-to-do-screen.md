# 04 - The Sign-in Page guards the to-do screen

**Status:** todo
**Blocked by:** 03
**Model:** opus
**Skills:** `tdd` for the test-first loop at the browser seam
**Pattern:** `frontend/src/pages/NotFound/`, with `PageLayout`: copy the Page's shape for the Sign-in Page. Don't copy: its text or its link. `frontend/src/main.tsx`: copy one more provider, `<AuthProvider>`, with settings from `import.meta.env`. `frontend/src/api/api-client.ts`: copy an interceptor on `apiClient` for the `Authorization` header. The guard: first of its kind, confirmed by the spec's Prior Art: use `react-oidc-context`'s documented pattern, with no hand-written token exchange. `e2e/fixtures.ts`: copy the automatic fixture style for the signed-in e2e User.

## What to build

A person who isn't signed in and opens the to-do screen sees the Sign-in Page. A signed-in person sees the to-do screen, also after a reload or in a new tab.

- Add `oidc-client-ts` (version 3.5.0) and `react-oidc-context` (version 3.3.1). The developer approved both packages. Take the versions from the catalog when two or more packages list them.
- `<AuthProvider>` gets Cognito's settings from the Vite variables `VITE_COGNITO_DOMAIN` and `VITE_COGNITO_CLIENT_ID`, plus any other value that the library needs, such as the issuer URL. The committed frontend `.env` lists the names in a comment, as it does for `VITE_API_BASE_URL`. The library's settings: the scopes `openid email profile`, the automatic renewal on, and the stored User in `localStorage`.
- Only the to-do screen at `/` needs a sign-in. `/sign-in`, `/auth/callback`, `/privacy` and every unknown address need none. A signed-out person on `/` goes to `/sign-in` before any request to `/api/todos`.
- The Sign-in Page at `/sign-in` follows the "Sign in with Google" artboards of the design (desktop and phone, light and dark). It shows "Sign in", "Pick up your todos on any device." and the "Continue with Google" button. The button's click and its footer link come in later tickets. The Sign-in Page uses the same theme as the Home Page.
- A signed-in person who opens `/sign-in` goes to `/`. A stored User whose access token has expired is still signed in while the refresh token is valid. On `/sign-in`, the app then renews the access token first, and then goes to `/`.
- With an expired access token and a valid refresh token, a reload of `/` renews the access token first, and then shows the to-do screen.
- While the library loads the stored User: the page's background and header, with a Mantine `Loader` where the card goes.
- `apiClient` sends the access token as `Authorization: Bearer <token>` on each todos request.
- Before each e2e test, Playwright stores a signed-in User in `localStorage`. The stored User has a fixed string as the token, an expiry far in the future, and a `profile` with a name and an email. Every existing e2e test keeps working. The e2e config passes its own fake Cognito values in the `webServer` `env` block. The fixture and the readiness check keep working with no token.
- Contributors without Staging access use `pnpm dev:offline`, a new script in the root `package.json`. The script starts `pnpm dev` with `DEV_AUTH=e2e` and the e2e config's fake Cognito values as shell variables. `docs/local-development.md` gives a console snippet that writes a fake stored User to `localStorage`, as the e2e tests do. The contributor sets `SEED_OWNER_ID=e2e-user` in the root `.env`. No code goes into the React front end for this mode.

The design's values are in the feature's `design/DESIGN.md`. Read them there before you open the canvas.

## Seam under test

Seam 1: the app in the browser at `http://localhost:9000` (Playwright, with the dev server in e2e mode). Each test writes its own stored User. Tests of the Sign-in Page skip the stored User. The e2e config's fake Cognito settings replace `auth.todos-staging.msemko.com`. A test catches the renewal request to `/oauth2/token` with `page.route`.

## Do not

- Don't use AWS Amplify, and don't hand-write the sign-in code (Rejected Alternatives).
- Don't store the tokens in `sessionStorage` or in memory (Rejected Alternatives: each new tab, or each reload, would redirect through Cognito).
- Don't load Cognito's settings from a runtime `auth-config.json` (Rejected Alternatives: Vite variables need no extra request).
- Don't add a button bypass or a third user pool for local development (Rejected Alternatives).
- Don't add a test key that signs real tokens, a password test user, or a fake OIDC server for the e2e tests (Rejected Alternatives).
- Don't put an e2e branch into the React front end (ADR 0014). `pnpm dev:offline` adds no code to it.
- The Home Page keeps its layout, filters, footer and theme toggle (Invariant 4).
- The theme toggle keeps its behavior and its stored choice (Invariant 5).
- The e2e tests run only against DynamoDB Local (Invariant 10).

## Testing acceptance criteria

### Rule 1: A person who isn't signed in sees the Sign-in Page

- [ ] **Signed out, opens the to-do screen**: given no stored User; the person opens `/`; then the address becomes `/sign-in`, and the Sign-in Page shows "Sign in" and "Continue with Google". No request goes to `/api/todos`.
- [ ] **Signed out, unknown address**: given no stored User; the person opens `/nothing-here`; then the NotFound Page shows, as today. It needs no sign-in.

### Rule 3: A signed-in person skips the Sign-in Page

- [ ] **Signed in, opens the Sign-in Page**: given a stored User whose access token is still valid; the person opens `/sign-in`; then the address becomes `/`, and the to-do screen shows.

### Rule 5: A reload or a new tab keeps the person signed in

- [ ] **Reload**: given a stored User whose access token expires in 30 minutes; the person reloads `/`; then the to-do screen shows the User's list. No request goes to Cognito.
- [ ] **New tab**: given the same stored User; the person opens `/` in a new tab; then the same.
- [ ] **Reload after the access token expired**: given a stored User whose access token expired an hour ago; the person reloads `/`, and the renewal request to `/oauth2/token` succeeds; then the to-do screen shows the User's list. The Sign-in Page doesn't show.

### Rule 12: A new User starts with an empty list

- [ ] **First sign-in**: given a User with no Todos; then the to-do screen shows "Nothing to do. Add a todo above." (the existing empty text in `frontend/src/pages/Home/Home.tsx`).

## Acceptance criteria

- [ ] Every existing e2e test passes with the stored User.
- [ ] `pnpm dev:offline` starts, and the console snippet from `docs/local-development.md` shows the to-do screen.
- [ ] The frontend's routing map and `docs/local-development.md` describe the sign-in, the guard and `pnpm dev:offline`.
- [ ] `docs/structure.md` lists each new file.
- [ ] The commit checks in `docs/agents/verification.md` pass.

## Notes

(Empty. `/forge:implement` adds notes here.)
