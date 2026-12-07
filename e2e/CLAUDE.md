# e2e/: the end-to-end tests (`@to-do-list/e2e`)

A routing map for this package. For a one-line note on each file, read the `e2e/` part of `docs/structure.md`.

Playwright tests that drive the real app in headless WebKit at `http://localhost:9000`: the frontend, the API and DynamoDB Local, in their own table, `tdl-e2e-todos` (ADR 0003). The tests use the API only to set up each test's Todos, and check only what the page shows.

## Run path

`pnpm test:e2e` (repo root) → the package's `test:e2e` → `run-tests.ts`, which handles `--video` and then runs `playwright test` → the `webServer` in `playwright.config.ts` runs `node e2e/check-ports-free.ts && pnpm db:reset && pnpm dev` from the repo root, with `DATABASE=e2e` (the reset and the API then use `tdl-e2e-todos`, ADR 0018), `DEV_AUTH=e2e` and the fake Cognito values of `fake-cognito.ts` → Playwright waits for `/api/todos` → the tests run one at a time → Playwright stops the servers.

- `reuseExistingServer: false`: a running `pnpm dev` stops the run before the reset, so the tests never write to the developer's Todos.
- `check-ports-free.ts`: a server on port 9000, 3000 or 8000 stops the run before the reset. It stops a `pnpm dev` that is still starting, or whose API is down: that one answers `/api/todos` with a 502, which `reuseExistingServer` lets through.
- The automatic fixture in `fixtures.ts` deletes every Todo through the API before each test. `createTodo` creates a Todo through the API, Active or Completed.
- Each test's browser starts with a stored User in `localStorage` (the `storageState` fixture in `fixtures.ts`), so it is signed in as `e2e-user`. A test of the Sign-in Page sets `test.use({ signedIn: false })`. `accessTokenExpiresIn` sets the token's expiry in seconds, negative for an expired one. `userProfile` sets the name and the email that the avatar shows. No request reaches Cognito: a test answers one with `page.route` on `FAKE_COGNITO_DOMAIN`.

## Where to find

| Task | Go to |
| --- | --- |
| The servers, the browser, the worker count, the trace, the screenshot and the video | `playwright.config.ts` |
| The `--video` flag, which Playwright's command line lacks | `run-tests.ts` |
| The check that the ports are free before the run | `check-ports-free.ts` |
| Set up a test's Todos | `fixtures.ts` (`createTodo`) |
| Start signed out, with an expired access token, or with another name and email | `fixtures.ts` (`signedIn`, `accessTokenExpiresIn`, `userProfile`) |
| Add a test | `tests/<group>.spec.ts`, one `test.describe` per file, with `test` and `expect` from `../fixtures.ts` |
| The one-time WebKit setup | `docs/local-development.md`, "End-to-end tests" |

## Gotchas

- Import `test` and `expect` from `../fixtures.ts`, never from `@playwright/test`: the fixture that empties the table runs only through that `test`.
- Find elements with `getByRole`, `getByLabel` and `getByText`. A test may go one step up from such an anchor with `.locator("..")`, to reach an area that has no role or label, such as the footer. The one exception: the theme test reads `data-mantine-color-scheme` on the `html` element, because the page's color scheme has no role, label or text. No other CSS classes or test IDs. The app's code in `frontend/src/` doesn't change for the tests.
- After a click that sends the tab to fake Cognito, wait with `page.waitForURL` until the tab shows Cognito's page, before the next `page.goto`. `page.waitForRequest` isn't enough: it ends when the request leaves, and the navigation that is still under way then cuts off the `goto` (`startSignIn` in `continue-with-google.spec.ts`, `returnFromCognito` in `sign-out.spec.ts`).
- Start a run only while the developer's `pnpm dev` is stopped, and in the way that "Keep the build green" in the project's `CLAUDE.md` gives.
