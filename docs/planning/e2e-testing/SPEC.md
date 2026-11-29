# Spec: e2e-testing

## Scope

From the repo root, `pnpm test:e2e` runs Playwright tests in a real browser against the real frontend, the real API and DynamoDB Local. The tests prove that every behavior a user can see on the Home Page and the NotFound Page works from end to end.

The smallest useful version: one root script, `pnpm test:e2e`, which runs headless WebKit (ruling 02: Chromium and Firefox crash on WSL 1). The tests cover each user-visible behavior of the Home Page and the NotFound Page once, with one test for each user goal. The e2e data never clashes with the developer's own local Todos. In the same feature, the API's port 3000 becomes fixed in code, as the other two ports are.

Out of scope:

- Tests of the API on its own. The API has its own unit tests.
- Screenshot comparisons of the design (visual regression).
- Runs in Firefox and WebKit.
- A CI pipeline.
- Runs against the deployed dev environment in AWS.
- Automated accessibility audits, such as axe.
- Changes to the frontend's unit tests.
- An e2e run as a check before each commit, or a rule for an e2e run before a PR. The developer runs `pnpm test:e2e` by hand.

## Behavior

Each test starts from an empty e2e table. "Given" is the state that the test creates through the API. "Then" is what the user sees in the browser. In every table, "pop-up" means the red pop-up message that shows for a failed change. Only a server error (500) and a network failure come from Playwright's `page.route`. Every other test uses the real API.

Left out on purpose: the ✕ that shows only on hover, and the favicon and the tab's title. Also left out: the hidden Restore Demo Todos link, and the filter going back to All on reload.

The app keeps the typographic quotes in the delete button's label and in the "Delete todo?" dialog's text. The tests match these texts exactly, as the app has them.

### Creating Todos: Enter adds the trimmed title on top, a blank title creates nothing, and a title over 500 characters fails

Rules 1 to 3:

1. Enter in "Create a new todo" adds the trimmed title at the top of the list, as an Active Todo, and clears the input.
2. A blank title, or a title of spaces only, creates nothing.
3. A title over 500 characters shows the pop-up "A todo's title must be 1 to 500 characters.", and the input keeps the text.

Typing is the only way to add a Todo. An empty Todo is useless. The API checks the length, and the user can fix the text.

| Scenario | Given | Then |
| --- | --- | --- |
| New Todo goes on top | the Active Todo "Buy milk"; the user types `Walk the dog` and presses Enter | the list shows "Walk the dog", then "Buy milk". "Walk the dog" is Active, and the input is empty |
| Spaces around the title | no Todos; the user types `   Call mom   ` and presses Enter | the list shows "Call mom", with no spaces around it |
| Spaces only | no Todos; the user types three spaces and presses Enter | the list still says "Nothing to do. Add a todo above." |
| Title of 500 characters | no Todos; the user enters a title of 500 letters `a` | the list shows the new Todo |
| Title of 501 characters | no Todos; the user enters a title of 501 letters `a` | the pop-up says "A todo's title must be 1 to 500 characters.". The input keeps the 501 letters, and the list still says "Nothing to do. Add a todo above." |

Also checked, nothing to decide: an empty input with Enter (the same code path as spaces only), duplicate titles (the app allows them, and nothing differs), Enter that ends an IME composition (Playwright can't type through an IME in a way that proves anything).

### Completing and deleting: the check toggles the state, and each deletion asks first

Rules 4 to 6:

4. The round check marks a Todo Completed, with the title struck through. A second click makes the Todo Active again. A reload keeps the state.
5. The ✕ opens "Delete todo?". Delete removes the Todo. Cancel keeps it.
6. Clear Completed opens "Delete completed todos?", with the number of Completed Todos. Delete removes every Completed Todo and keeps the Active ones. With no Completed Todo, no dialog opens.

The state lives in the API, not in the page. A deletion can't be undone, for one Todo or for many at once.

The Clear Completed dialog says "1 completed todo will be deleted." for one Completed Todo, and "N completed todos will be deleted." for any other number.

| Scenario | Given | Then |
| --- | --- | --- |
| Complete, then reload | the Active Todo "Buy milk"; the user clicks its check, then reloads the page | after the click and after the reload, the check is on, and the title is struck through |
| Back to Active | the Completed Todo "Buy milk"; the user clicks its check | the check is off, and the title isn't struck through |
| Delete after the dialog | the Todos "Buy milk" and "Walk the dog"; the user clicks the ✕ of "Buy milk", then Delete | the dialog "Delete todo?" names "Buy milk". After Delete, only "Walk the dog" is left, also after a reload |
| Cancel the delete | the Todo "Buy milk"; the user clicks its ✕, then Cancel | the dialog closes, and "Buy milk" is still in the list |
| Clear two Completed | the Completed Todos "Buy milk" and "Walk the dog", and the Active Todo "Call mom"; the user clicks Clear Completed, then Delete | the dialog says "2 completed todos will be deleted.". After Delete, only "Call mom" is left |
| Clear one Completed | the Completed Todo "Buy milk"; the user clicks Clear Completed | the dialog says "1 completed todo will be deleted." |
| Nothing to clear | the Active Todo "Buy milk"; the user clicks Clear Completed | no dialog opens, and "Buy milk" stays |

Also checked, nothing to decide: a second click on Delete (the dialog closes on the first click), a cancel of Clear Completed (the same Mantine dialog as the delete, which the Cancel scenario covers).

### Seeing the list: the filters, the empty messages, the count and the phone layout

Rules 7 to 10:

7. All, Active and Completed show the matching Todos, and the selected filter is pressed.
8. An empty list says "Nothing to do. Add a todo above." An empty filter says "No active todos." or "No completed todos."
9. The footer counts the Active Todos: "1 item left" for one, "N items left" for any other number.
10. Below the `sm` breakpoint, the filters show in a card of their own, under the list, and work there.

The `sm` breakpoint is 48em, which is 768 px. Below `sm`, the footer shows no filters. From `sm` up, the footer shows the filters, and no filter card shows under the list.

The filters are the only way to narrow the list. The empty messages tell the user that the list isn't broken. The count shows what is left at a glance. On a phone, the footer has no room for the filters.

| Scenario | Given | Then |
| --- | --- | --- |
| Each filter | the Active Todo "Buy milk" and the Completed Todo "Walk the dog"; the user clicks Active, then Completed, then All | Active shows only "Buy milk". Completed shows only "Walk the dog". All shows both. Each time, only the clicked filter is pressed |
| Empty list | no Todos | the list says "Nothing to do. Add a todo above.", and the footer says "0 items left" |
| Empty Active filter | the Completed Todo "Buy milk"; the user clicks Active | the list says "No active todos." |
| Empty Completed filter | the Active Todo "Buy milk"; the user clicks Completed | the list says "No completed todos." |
| Count of one | the Active Todo "Buy milk" and the Completed Todo "Walk the dog" | the footer says "1 item left" |
| Count of two | the Active Todos "Buy milk" and "Call mom", and the Completed Todo "Walk the dog" | the footer says "2 items left" |
| Phone width | a window 375 px wide; the Active Todo "Buy milk" and the Completed Todo "Walk the dog"; the user clicks Completed in the card under the list | the footer shows no filters. The card under the list shows them. After the click, only "Walk the dog" shows |
| Desktop width | a window 1280 px wide | the footer shows the filters, and no filter card shows under the list |

Also checked, nothing to decide: a count that changes after a click (the "Complete, then reload" scenario changes it, and the count is derived from the same list), widths between 375 px and the `sm` breakpoint (one width on each side proves the switch).

### The theme starts in the OS's color scheme, and the user's choice lasts

Rule 11: the app starts in the OS's color scheme. The toggle switches it, and a reload keeps the choice.

The design has both schemes, and the user's choice should last. The test sets the OS's color scheme with Playwright's `colorScheme` option. The toggle's label shows the scheme: "Switch to dark theme" in light, and "Switch to light theme" in dark.

| Scenario | Given | Then |
| --- | --- | --- |
| Starts in the OS's dark scheme | the OS's scheme is dark | the toggle says "Switch to light theme" |
| Switch, then reload | the OS's scheme is light; the user clicks the toggle, then reloads the page | after the click and after the reload, the page is dark, and the toggle says "Switch to light theme" |

Also checked, nothing to decide: the background images and colors of each scheme (a look, not a behavior), an OS change while the page is open (Mantine's own code, with no app code around it).

### Other tabs and failures: every failed change and every failed load tells the user

Rules 12 to 15:

12. A change to a Todo that another tab changed first shows the `version_conflict` text, and the list shows the latest state.
13. A change to a Todo that another tab deleted shows the `not_found` text, and the Todo leaves the list.
14. A change that fails with a server error or a network failure shows the pop-up "Could not save your change."
15. A list that fails to load shows "Could not load your todos."

The `version_conflict` pop-up says "This todo changed in another tab or window. The list now shows its latest state." The `not_found` pop-up says "This todo no longer exists. The list now shows your current todos." After a failed change, the Todo keeps its earlier state. After a failed create, the input keeps the typed text.

The Version stops two tabs from overwriting each other (409 `version_conflict`), and a deleted Todo answers 404 `not_found`. Every failed change must tell the user. A failed load must not look like an empty list. The two-tab scenarios open two pages in one browser.

| Scenario | Given | Then |
| --- | --- | --- |
| Changed in another tab | the Active Todo "Buy milk", open in tabs A and B; tab A completes "Buy milk"; then tab B clicks its check | tab B shows the pop-up "This todo changed in another tab or window. The list now shows its latest state.". Tab B shows "Buy milk" as Completed |
| Deleted in another tab | the Active Todo "Buy milk", open in tabs A and B; tab A deletes "Buy milk"; then tab B clicks its check | tab B shows the pop-up "This todo no longer exists. The list now shows your current todos.". "Buy milk" leaves tab B's list |
| Server error on a change | the Active Todo "Buy milk"; the change request answers 500; the user clicks its check | the pop-up says "Could not save your change.". "Buy milk" stays Active |
| Network failure on a create | no Todos; the create request fails with no response; the user types `Walk the dog` and presses Enter | the pop-up says "Could not save your change.", and the input keeps "Walk the dog" |
| List fails to load | the list request answers 500 | the page shows "Could not load your todos." |

Also checked, nothing to decide: a slow API (the app shows no loading state to check), a failed delete and a failed clear (the same `MutationCache` code as the failed change).

### Any unknown URL shows "Page not found", with a link back to the list

Rule 16: any unknown URL shows "Page not found". "Back to your todos" leads to the list.

A wrong link still leads back to the app.

| Scenario | Given | Then |
| --- | --- | --- |
| Unknown URL | the user opens `/no-such-page` | the page shows "Page not found" |
| Back to the list | the Active Todo "Buy milk"; the user opens `/no-such-page` and clicks "Back to your todos" | the URL is `/`, and the list shows "Buy milk" |

Also checked, nothing to decide: a deeper path such as `/todos/123` (the same `*` route in `routes.tsx`).

### Verified another way

- **Rule 17, the developer's table stays unchanged**: note the Todos that `pnpm dev` shows, stop `pnpm dev`, run `pnpm test:e2e`, and start `pnpm dev` again. The same Todos show. Verified by a manual check, because the rule holds through the `webServer` setting with `TODOS_TABLE=tdl-e2e-todos`, not through app code.
- **Rule 18, a running `pnpm dev` stops the run**: with `pnpm dev` running, run `pnpm test:e2e`. The run stops at once, and names the URL `http://localhost:9000/api/todos` as already used. Verified by a manual check, because the rule holds through `reuseExistingServer: false`.
- **The servers stop after a run**: after `pnpm test:e2e` ends, ports 9000, 3000 and 8000 are free. Verified by a manual check, because Playwright's source doesn't show whether it stops every process under `pnpm dev`.

## Invariants

1. `pnpm test` runs only the unit tests, with no browser and no AWS (root `package.json`, `README.md` "Scripts"). The e2e tests stay out of `pnpm test`.
2. The e2e tests never read or write the AWS dev table. They use only DynamoDB Local (`api/dev/server.ts`, the `DATABASE` check, and `api/dev/reset-local-db.ts`).
3. The fixed ports stay as they are: the frontend on 9000, the API on 3000 and DynamoDB Local on 8000 (`frontend/vite.config.ts`, `api/dev/server.ts`, `api/package.json` `dev:db`).
4. The Seed keeps its six Demo Todos, with the same IDs and titles (`api/dev/seeds/todos.ts`).
5. The app's code in `frontend/src/` doesn't change for the tests. The tests find elements by role, label and text (`frontend/src/components/`, `frontend/src/pages/`).
6. `pnpm dev` works as it does today, with the same three servers and the same output (root `package.json`, `api/package.json`).

## Implementation Decisions

**A new workspace package, `e2e/` (`@to-do-list/e2e`).** The package holds Playwright, its config and the tests. The package lints and type-checks like the other packages, so `pnpm lint` and `pnpm typecheck` cover it. Its script is `test:e2e`, not `test`, so that `pnpm test` doesn't run it. The root's `test:e2e` runs the package's script. The design rejects a `frontend/e2e/` folder, because the tests drive the API and DynamoDB Local too.

**`@playwright/test` `^1.65.1`, with WebKit only.** The package goes in `e2e/`, and the developer approved it. Each developer downloads only WebKit, with `pnpm exec playwright install webkit`. On Linux and WSL, WebKit also needs system libraries: `bin/setup-local-deps.sh` installs them with `playwright install-deps webkit`, as it installs Java (ruling 02). The builder still asks the developer to stop `pnpm dev` before the install.

**A separate local table, `tdl-e2e-todos`, with the Demo Owner.** The e2e run starts the API and the reset with `TODOS_TABLE=tdl-e2e-todos`, because a shell variable wins over `.env`. The developer's local `tdl-dev-todos` table stays as it is, and the API's code doesn't change for the tests. See ADR-0003.

**The e2e run starts its own `pnpm dev`, after the reset.** Playwright's `webServer` command is `node e2e/check-ports-free.ts && pnpm db:reset && pnpm dev` (ruling 02), with `TODOS_TABLE=tdl-e2e-todos` and `DATABASE=local` in its `env`. A shell variable wins over `.env`, so a developer's `DATABASE=dev` can't send the e2e run to AWS (invariant 2). The reset always uses DynamoDB Local, whatever `DATABASE` says. The run needs the root `.env`, as `pnpm dev` does, because both scripts start Node with `--env-file`. Playwright stops the command after the tests. Playwright waits until `http://localhost:9000/api/todos` answers. A 200 from that URL proves that Vite, the proxy, the API, DynamoDB Local and the table all work. The design rejects the reset in Playwright's `globalSetup`, because the docs don't give its order against the `webServer`. Playwright checks the URL before it starts the command. With `reuseExistingServer: false`, the run fails at once when the developer's `pnpm dev` runs, before the reset. Tests against the developer's servers would write to `tdl-dev-todos`.

**A server that never answers ends the run after 60 seconds.** Playwright's own timeout error ends the run, and the `pnpm dev` output shows the cause above the error. Sixty seconds is Playwright's default `webServer` timeout. If the reset fails, `&&` keeps `pnpm dev` from starting. The command then exits, and Playwright ends the run at once with "Process from config.webServer was not able to start". The "End-to-end tests" section in `docs/local-development.md` points to the first-time setup.

**An empty table before each test.** The `webServer` command resets `tdl-e2e-todos` once at the start, so that the table exists. The reset also writes the six Demo Todos, and the first clean-up deletes them. Before each test, the test deletes every Todo through the API. Each test then creates its own Todos through the API, and names them in the test. The tests run one at a time, with one Playwright worker, because every test uses the Demo Owner. A reader then sees each test's data in the test itself, and no test depends on another.

**The e2e runs hide the API's INFO log lines (ruling 03).** The e2e config's `webServer` `env` sets `POWERTOOLS_LOG_LEVEL: "WARN"`, so warnings, errors and the `pnpm dev` start-up output still show. `.env.example` gets `POWERTOOLS_LOG_LEVEL=INFO`, with a comment that says to switch it to `WARN` to hide the INFO lines, and the Settings table in `docs/local-development.md` gets a row for it. A developer's own `.env` doesn't change.

**The API's port 3000 becomes fixed in code.** The API's dev server listens on a fixed 3000, as Vite fixes 9000 and `dev:db` fixes 8000. `PORT` leaves `.env.example`, with its comment, and the dev server no longer reads it. Before the change, a change of `PORT` broke the frontend, because Vite's proxy names a fixed `http://localhost:3000`. The dev server's check for a missing `PORT` goes away. The startup line stays "Local API on http://localhost:3000", so the `pnpm dev` output stays the same (invariant 6). A `PORT` line left in a developer's own `.env` does nothing. No other code reads `PORT`. The docs that name `PORT` change with the code: "The proxy" and "Settings" in `docs/local-development.md`, including the `PORT=3001 pnpm dev` example, `api/CLAUDE.md`, and the comment in `frontend/vite.config.ts`. The three copies of port 8000 stay as they are.

**Claude runs `pnpm test:e2e` without the agent labels.** The project's `CLAUDE.md` rule that starts Claude's `pnpm dev` as `env -u CLAUDECODE -u AI_AGENT pnpm dev` also covers `pnpm test:e2e`. The builder adds `pnpm test:e2e` to that rule. The e2e code and config never name the labels. Without the rule, Claude's runs would make Vite rebuild the developer's dependency cache.

**No e2e run before a commit or a PR.** `pnpm test:e2e` doesn't join the checks in `CLAUDE.md` ("Keep the build green"), and no rule runs it before a PR. A run before each commit takes too long as the frontend grows.

**No conflict with an ADR.** ADR-0002 says that `pnpm dev` always starts DynamoDB Local. The e2e run relies on that. ADR-0003 records this feature's main trade-off.

Starting points: verify before trusting.

- `package.json` (the root scripts)
- `pnpm-workspace.yaml` (the packages and the catalog)
- `.gitignore`
- `.env.example`
- `api/dev/server.ts`
- `api/CLAUDE.md`
- `frontend/vite.config.ts` (the proxy's comment only)
- `docs/local-development.md`
- `docs/structure.md`
- `README.md`
- `CLAUDE.md` (the code map, and the rule for `env -u CLAUDECODE -u AI_AGENT`)
- `e2e/` (new)

## Prior Art

- **`e2e/package.json`**: `api/package.json`, `frontend/package.json`. Copy: the name form `@to-do-list/<name>`, `"private": true`, `"type": "module"`, the `lint` and `typecheck` scripts, `catalog:` for `eslint`, `typescript`, `typescript-eslint`, `globals` and `@types/node`. Don't copy: the packages' own libraries and the `test` script name.
- **`e2e/tsconfig.json`**: `api/tsconfig.json`. Copy: `extends: "../tsconfig.base.json"`, Node types, an `include` list of the e2e folders and `playwright.config.ts`. Don't copy: the API's `src` and `dev` folders.
- **`e2e/eslint.config.js`**: `api/eslint.config.js`. Copy: `baseConfig`, the type-aware rules of `typescript-eslint`, Node globals, the plain-JS exception. Don't copy: nothing to leave out.
- **The test files**: `frontend/tests/components/TodoRow.test.tsx`. Copy: queries by role and accessible name, test names that say the user's goal in plain English, one blank line between the set-up, the action and the check. Don't copy: `vi.fn()` mocks, the `render` helper, the jsdom set-up and the `matchMedia` stand-in.
- **The set-up of each test's Todos**: `api/dev/seeds/todos.ts`. Copy: nothing, because each test names its own Todos. Don't copy: the fixed IDs and the Demo Todos' titles.

## Testing Decisions

- **Seam 1, the app in the browser at `http://localhost:9000`.** The Home Page is at `/`, and the NotFound Page is at any other URL. Playwright drives both. The tests check every scenario of rules 1 to 16 at this seam, because each "Then" is something that the user sees on the page. The tests use the API only to set up each test's Todos, and never check anything in the API.
- **Seam 2, the `pnpm test:e2e` command.** Rules 17 and 18 show only at the command, so a manual check covers them (see "Verified another way").
- **The fixed port 3000 needs no seam of its own.** Every e2e test reaches the API through Vite's proxy on port 3000. A green run proves the fix, and the `pnpm dev` start before each commit checks it too.
- **How much testing:** one run in headless WebKit (ruling 02). No other browser, because nobody expects a browser issue, and Chromium and Firefox crash on WSL 1.
- **A good test** drives a scenario's Given through the API and the page. The test checks its Then as literal values: the exact texts, the pressed filter and the checked state.
- **Similar existing tests:** the frontend's component tests (`TodoRow`, `NewTodoInput`, `TodoFilters`, `TodoFooter`) query by role and accessible name, as the e2e tests will.

## Builder's Discretion

- **Files:** one spec file for each group of rules in `e2e/tests/`: `create-todos.spec.ts`, `complete-and-delete.spec.ts`, `todo-list.spec.ts`, `theme.spec.ts`, `stale-changes.spec.ts`, `failures.spec.ts`, `not-found.spec.ts`.
- **Test names:** one `test.describe` for each file. Each `test` names the user's goal in plain English, for example `"creates a Todo at the top of the list"`.
- **The set-up of Todos:** one Playwright fixture in `e2e/fixtures.ts`. Before each test, the fixture deletes every Todo through the API. The fixture gives tests one function that creates a Todo, Active or Completed, through the API.
- **No page objects:** the tests use Playwright's locators directly. A small helper function appears only when the same steps repeat in three or more tests.
- **Selectors:** `getByRole`, `getByLabel` and `getByText`. A test may go one step up from such an anchor with `.locator("..")`, to reach an area that has no role or label, such as the footer (ruling 04). One exception: the theme test reads `data-mantine-color-scheme` on the `html` element with `page.locator("html")`, because the page's color scheme has no role, label or text (ruling 05). No CSS classes and no test IDs.
- **Config:** WebKit only, with default launch options, headless, one worker, no retries, a trace and a screenshot kept only for a failed test, a video of a failed test only when the run gets `--video` (ruling 05), the `list` reporter, and `baseURL` `http://localhost:9000`. The phone-width test sets its own viewport with `test.use`, not with a second Playwright project.
- **Ignored output:** Playwright's `test-results/` and `playwright-report/` folders go in `.gitignore`.
- **Docs:** a row for `pnpm test:e2e` in the README's "Scripts", an "End-to-end tests" section in `docs/local-development.md` (with the one-time WebKit download and the one-time install of WebKit's system libraries by `bin/setup-local-deps.sh`), the new files in `docs/structure.md`, and an `e2e/CLAUDE.md` routing map, as the other packages have.

Everything else, the builder decides alone.

## Deferred

- **The e2e run in GitHub Actions**: deferred because the developer plans to add it later. Adding it later costs one workflow file, plus Java, DynamoDB Local and WebKit on the runner.

## Rejected Alternatives

- **A mocked API, with `page.route` for every request**: rejected because the tests would prove only the frontend against the mock's idea of the API.
- **A separate Owner in the shared table**: rejected because the change touches the API's code and the glossary's Owner before logins exist.
- **A reset of the shared local table before each run**: rejected because the reset deletes the developer's own local Todos.
- **The developer's running `pnpm dev`**: rejected because the tests would write to the developer's Todos.
- **A production build with `vite preview`**: rejected because it uses another port and adds a build to each run.
- **A reset before each test**: rejected because the tests would depend on the Seed's titles, and each test would start a new process.
- **Shared Demo Todos in a fixed order**: rejected because one failed test breaks the tests after it.
- **A custom check for Java and DynamoDB Local before the run**: rejected because it is more code, and repeats the reset's own check.
- **The reset in Playwright's `globalSetup`**: rejected because the docs don't give its order against the `webServer`, and two copies of DynamoDB Local could fight for port 8000.
- **`server.forwardConsole: false` in `frontend/vite.config.ts`**: rejected because it changes the frontend's config for a Claude-only behavior.
- **All three ports in `.env`**: rejected because Vite and the `dev:db` script would need extra code to read the root `.env`, for ports that never change.

## Open Questions

None.
