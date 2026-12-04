# Spec review: ticket 04, the Sign-in Page guards the to-do screen

Diff: commit 942eaea against 767f235. No rulings file. Every change is `new`.

## Findings

### S1: `pnpm dev:offline` fails on native Windows

- Label: wrong. Provenance: new. Severity: wrong behavior on a reachable input.
- Ticket: "Contributors without Staging access use `pnpm dev:offline`, a new script in the root `package.json`. The script starts `pnpm dev` with `DEV_AUTH=e2e` and the e2e config's fake Cognito values as shell variables."
- `package.json:11`: `"dev:offline": "DEV_AUTH=e2e VITE_COGNITO_DOMAIN=... VITE_COGNITO_CLIENT_ID=... pnpm dev"`.
- `docs/local-development.md:7` says that the project supports "Windows itself. The same commands work on all of them." On Windows, pnpm runs scripts in `cmd.exe`. The `cmd.exe` shell doesn't understand the POSIX `VAR=value command` prefix, so the script stops with an error. No `.npmrc` sets `shell-emulator=true`, so pnpm doesn't fix this. The new section `docs/local-development.md:27-50` doesn't name a limit for Windows either. A contributor on Windows without Staging access can't use the offline mode. A cross-platform fix is `shell-emulator=true` in `.npmrc`, or a small Node launcher script, such as `scripts/check-dev-start.js`.

## Checked, no finding

- Scenario tests. All six ticked criteria use Seam 1 (Playwright at `http://localhost:9000`, with the stored User set up through the `storageState` fixture). Each test checks the Then as literal values: the address `/sign-in` or `/`, the "Sign in" heading and the "Continue with Google" button, an empty list of `/api/todos` requests, "Page not found", the "Buy milk" checkbox, an empty list of Cognito requests, exactly one `/oauth2/token` request with no visit to `/sign-in`, and "Nothing to do. Add a todo above.". The expired-token test uses `page.goto("/")` in place of a reload. With a fresh context, this is the same full page load. No test is tautological. `access-token.spec.ts` checks the literal `Bearer e2e-token`.
- The settings: the scopes `openid email profile`, `automaticSilentRenew: true` and `localStorage` (`user-manager.ts:699-713`). The Vite variables are typed and documented in a comment in `frontend/.env`. The e2e `webServer` env passes the fake values.
- The guard covers only `/`. `/sign-in` sends a signed-in User on to `/`. An expired access token is renewed first through `signinSilent`, the library's own call, with no hand-written token exchange. `PageLoader` shows while the stored User loads.
- The design values in `SignIn.module.scss` match `DESIGN.md`. The footer link belongs to a later ticket.
- No scope creep: the `PageLayout` `className` and the Vitest env values exist only to support this ticket.
- The prose acceptance criteria (the e2e run passes, a manual run of `dev:offline` works) need a run. This review didn't run them.
