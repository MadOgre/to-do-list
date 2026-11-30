# Decisions: e2e-testing

## Scope

### Outcome

- **Question:** Which sentence says what is true when this feature ships?
- **Decision:** From the repo root, `pnpm test:e2e` runs Playwright tests in a real browser against the real frontend, the real API and DynamoDB Local. The tests prove that every behavior a user can see on the Home Page and the NotFound Page works from end to end.
- **Why:** The developer's request in `INTENT.md` asks for meaningful coverage of all the frontend work.
- **Source:** questions-round-01.md, Q1

### Smallest useful version

- **Question:** What is the least that delivers that outcome?
- **Decision:** One root script, `pnpm test:e2e`. The script runs headless Chromium. The tests cover each user-visible behavior of the Home Page and the NotFound Page once, with one test for each user goal. The e2e data must not clash with the developer's own local Todos: see "A separate local table for the e2e run".
- **Why:** The developer wants the data that `pnpm dev` stores locally to stay as it is after an e2e run.
- **Rejected:** A reset of the shared local todos table before each run. The reset deletes the developer's own local Todos.
- **Source:** questions-round-01.md, Q2

### Out of scope

- **Question:** What will this feature not do, even though someone could expect it?
- **Decision:** No tests of the API on its own. No screenshot comparisons. No Firefox or WebKit runs. No CI pipeline. No runs against the deployed dev environment. No automated accessibility audits. No changes to the unit tests in `frontend/tests/`.
- **Why:** Accepted as recommended.
- **Source:** questions-round-01.md, Q3

### Extra rounds

- **Question:** Which extra rounds will run?
- **Decision:** The scenarios round runs. The prior art question runs, short, with the unit tests in `frontend/tests/` as the closest code.
- **Why:** The list of tests is the heart of the feature. The e2e tests are the first of their kind in the repo.
- **Source:** questions-round-01.md, Q5

## Invariants

- **Source:** questions-round-01.md, Q4

1. `pnpm test` runs only the unit tests, with no browser and no AWS. The e2e tests stay out of `pnpm test`.
2. The e2e tests never read or write the AWS dev table. They use only DynamoDB Local.
3. The fixed ports stay as they are: the frontend on 9000, the API on 3000 and DynamoDB Local on 8000.
4. The Seed keeps its six Demo Todos, with the same IDs and titles.
5. The app's code in `frontend/src/` doesn't change for the tests. The tests find elements by role and label.
6. `pnpm dev` works as it does today, with the same three servers and the same output.

## Test data

### A separate local table for the e2e run

- **Question:** Should the e2e run use its own local table, `tdl-e2e-todos`, in DynamoDB Local, with the same Demo Owner?
- **Decision:** Yes. The e2e run starts the API and the reset with `TODOS_TABLE=tdl-e2e-todos`. The developer's local `tdl-dev-todos` table stays as it is.
- **Why:** The developer's local Todos stay safe, and the API's code doesn't change.
- **Rejected:** A separate Owner in the same table, because it changes the API's code and the glossary's Owner before logins exist. One shared table reset before each run, because it deletes the developer's local Todos.
- **Source:** questions-round-02.md, Q1

## Test data per test

### An empty table before each test

- **Question:** Should each test start from an empty `tdl-e2e-todos` table, and create the Todos that it needs through the API?
- **Decision:** Yes. The run resets `tdl-e2e-todos` once at the start, so that the table exists. Before each test, the test deletes every Todo through the API. Each test then creates its own Todos through the API, and names them in the test. The tests run one at a time, with one Playwright worker, because every test uses the Demo Owner.
- **Why:** A reader sees each test's data in the test itself, and no test depends on another.
- **Rejected:** A reset before each test, because the tests would depend on the Seed's titles and start a new process for each test. Shared Demo Todos in a fixed order, because one failed test breaks the tests after it.
- **Source:** questions-round-03.md, Q2

## Servers

### The e2e run starts its own `pnpm dev`

- **Question:** Should `pnpm test:e2e` start its own `pnpm dev`, with `TODOS_TABLE=tdl-e2e-todos`, and fail at once if your `pnpm dev` already runs?
- **Decision:** Yes. Playwright's `webServer` starts `pnpm dev` with `TODOS_TABLE=tdl-e2e-todos`, and stops it after the tests. With `reuseExistingServer: false`, the run fails at once when the developer's `pnpm dev` runs, and says to stop it.
- **Why:** Tests against the developer's running servers would write to `tdl-dev-todos`.
- **Rejected:** The developer's running `pnpm dev`, because the tests would write to the developer's Todos. A production build with `vite preview`, because it uses another port and adds a build to each run.
- **Source:** questions-round-03.md, Q1

### A server that never answers

- **Question:** Should the run fail after 60 seconds with Playwright's own timeout error, when the servers don't start?
- **Decision:** Yes. The `pnpm dev` output shows the cause above the error. The "End-to-end tests" section in `docs/local-development.md` points to the first-time setup.
- **Why:** Accepted as recommended.
- **Rejected:** A custom check for Java and DynamoDB Local before the run, because it is more code and repeats the reset's own check.
- **Source:** questions-round-05.md, Q9

### The start-up order

- **Question:** Should Playwright start one command, `pnpm db:reset && pnpm dev`, and wait until `http://localhost:9000/api/todos` answers?
- **Decision:** Yes. The `webServer` command is `pnpm db:reset && pnpm dev`, with `TODOS_TABLE=tdl-e2e-todos` and `DATABASE=local` in its `env`, so that a developer's `DATABASE=dev` can't send the run to AWS (invariant 2, added in spec-review round-02). Playwright waits until `http://localhost:9000/api/todos` answers. The reset runs before any server starts, so the table exists. A 200 from that URL proves that Vite, the proxy, the API, DynamoDB Local and the table all work. Playwright checks the URL before it starts the command, so a running `pnpm dev` stops the run before the reset. The builder's closing check confirms that ports 9000, 3000 and 8000 are free after a run, because Playwright's source doesn't show whether it stops every process under `pnpm dev`.
- **Why:** Accepted as recommended. The steps run strictly in order, and one URL proves the whole chain.
- **Rejected:** The reset in Playwright's `globalSetup`, because the docs don't give its order against the `webServer`, and two copies of DynamoDB Local could fight for port 8000. A wait for the frontend only, because Vite answers about 3 seconds before the API.
- **Source:** spec-review round-01, Q2

### Claude runs `pnpm test:e2e` without the agent labels

- **Question:** How should Claude's runs of `pnpm test:e2e` deal with the agent labels?
- **Decision:** The rule in the project's `CLAUDE.md` ("Keep the build green"), which tells Claude to start `pnpm dev` as `env -u CLAUDECODE -u AI_AGENT pnpm dev`, also covers `pnpm test:e2e`. Claude runs `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`. The e2e code and config never name the labels.
- **Why:** The rule changes no code or config, and is easy to undo. Only Claude's runs need it, and those happen rarely: while a builder writes or checks the tests.
- **Rejected:** Writing nothing, because Claude's runs would rebuild the developer's dependency cache now and then. `server.forwardConsole: false` in `frontend/vite.config.ts`, because it changes the frontend's config for a Claude-only behavior. Leaving the question open, because the builder would meet it with less context.
- **Source:** spec-review round-01, Q3

## Package and tools

### A new workspace package, `e2e/`

- **Question:** Should the e2e tests be a new workspace package, `e2e/` (`@to-do-list/e2e`), next to `api/`, `common/` and `frontend/`?
- **Decision:** Yes. The package holds Playwright, its config and the tests, and lints and type-checks like the other packages. Its script is `test:e2e`, not `test`, so that `pnpm test` doesn't run it. The root's `test:e2e` runs the package's script.
- **Why:** Accepted as recommended.
- **Rejected:** A `frontend/e2e/` folder, because the tests drive the API and DynamoDB Local too. A root folder, because the root holds only the tools that every package shares.
- **Source:** questions-round-02.md, Q2

### `@playwright/test` and Chromium

- **Question:** May the builder add `@playwright/test`, at `^1.65.1`, and download Playwright's Chromium?
- **Decision:** Yes. `@playwright/test` `^1.65.1` goes in the `e2e/` package. The builder downloads only Chromium, with `pnpm exec playwright install chromium`. The builder still asks the developer to stop `pnpm dev` before the install.
- **Why:** Accepted as recommended.
- **Source:** questions-round-02.md, Q3

### No e2e run before each commit

- **Question:** Should `pnpm test:e2e` join the checks before a commit, only when the commit changes code in `frontend/`, `api/` or `common/`?
- **Decision:** No. `pnpm test:e2e` is not one of the checks before a commit. The developer runs it by hand: see "No rule for an e2e run at PR time".
- **Why:** "in every commit, I feel it is excessive. Especially as the frontend grows, every commit will require a long time to run all the end-to-end tests."
- **Rejected:** A run before each commit that changes code. A run before every commit.
- **Source:** questions-round-02.md, Q4

### No rule for an e2e run at PR time

- **Question:** Should `CLAUDE.md` say to run `pnpm test:e2e` before a PR is opened, when the branch changes code in `frontend/`, `api/` or `common/`?
- **Decision:** No rule. The developer runs `pnpm test:e2e` by hand. Later, GitHub Actions will run the e2e tests.
- **Why:** "I didn't mean we run it at the opening of the PR. I meant that eventually it'll be part of GitHub Actions to run it"
- **Rejected:** A rule for a branch that changes code. A rule for every PR.
- **Source:** questions-round-03.md, Q3

## Ports

### The API's port 3000 becomes fixed in code

- **Question:** What should happen with the ports? (asked in chat)
- **Decision:** All three ports are fixed in code. `api/dev/server.ts` listens on a fixed 3000, as `frontend/vite.config.ts` fixes 9000 and `api/package.json` (`dev:db`) fixes 8000. `PORT` leaves `.env.example`, and the dev server no longer reads it. The docs that name `PORT` change with it: `docs/local-development.md` ("The proxy" and "Settings"), `api/CLAUDE.md` and the comment in `frontend/vite.config.ts`. This fix is part of the e2e-testing feature.
- **Why:** `PORT` looked like a setting, but the Vite proxy names a fixed `http://localhost:3000`, so a change of `PORT` broke the frontend. The developer wants this fixed in the feature now.
- **Rejected:** Leaving `PORT` in `.env`. Putting all three ports in `.env`, because Vite and the `dev:db` script would need extra code to read the root `.env`, for ports that never change.
- **Source:** chat, 2026-11-28

### The repeated 8000 stays

- **Question:** Should one exported constant replace the copies of port 8000 in `dynamodb-client-config.ts` and `reset-local-db.ts`? (asked in chat)
- **Decision:** No. The three copies of 8000 stay as they are.
- **Why:** "Don't worry about the 8,000".
- **Source:** chat, 2026-11-28

## Selectors

### The typographic quotes in the app's text stay

- **Question:** Should a separate fix replace the typographic quotes in `TodoRow.tsx`, `Home.tsx` and `TodoRow.test.tsx` before the e2e work starts? (asked in chat)
- **Decision:** No. The app keeps the typographic quotes in the delete button's label (`TodoRow.tsx`) and in the "Delete todo?" dialog's text (`Home.tsx`). The e2e tests match these texts exactly, as the app has them.
- **Why:** The developer chose to keep the user-visible text. The new global rule allows typographic quotes in user-visible app text, and forbids them in code, Markdown and docs that Claude writes.
- **Rejected:** Straight quotes in the app's text.
- **Source:** chat, 2026-11-28

## Deferred

- **The e2e run in GitHub Actions.** The developer plans to run the e2e tests in GitHub Actions later. Cost to add later: one workflow file, plus Java, DynamoDB Local and Chromium on the runner. Source: questions-round-03.md, Q3.

## Prior Art

- **Source:** questions-round-04.md, Q1. The e2e tests are the first of their kind in the repo.

| New part | Closest existing code | What to copy | What not to copy |
| --- | --- | --- | --- |
| `e2e/package.json` | `api/package.json`, `frontend/package.json` | the name form `@to-do-list/<name>`, `"private": true`, `"type": "module"`, the `lint` and `typecheck` scripts, `catalog:` for `eslint`, `typescript`, `typescript-eslint`, `globals` and `@types/node` | the packages' own libraries and the `test` script name |
| `e2e/tsconfig.json` | `api/tsconfig.json` | `extends: "../tsconfig.base.json"`, Node types, an `include` list of the e2e folders and `playwright.config.ts` | the API's `src` and `dev` folders |
| `e2e/eslint.config.js` | `api/eslint.config.js` | `baseConfig`, the type-aware rules of `typescript-eslint`, Node globals, the plain-JS exception | nothing to leave out |
| The test files | `frontend/tests/components/TodoRow.test.tsx` | queries by role and accessible name, test names that say the user's goal in plain English, one blank line between the set-up, the action and the check | `vi.fn()` mocks, the `render` helper, the jsdom set-up and the `matchMedia` stand-in |
| The set-up of each test's Todos | `api/dev/seeds/todos.ts` | nothing: each test names its own Todos | the fixed IDs and the Demo Todos' titles |

## Rules and Scenarios

- **Source:** questions-round-04.md, Q2. The developer accepted the 18 rules as right and complete. The scenarios below come from round 5.
- Only a server error (500) and a network failure come from Playwright's `page.route`. Every other test uses the real API.
- Left out on purpose: the ✕ that shows only on hover, and the favicon and the tab's title. Also left out: the hidden Restore Demo Todos link, and the filter going back to All on reload.

1. Enter in "Create a new todo" adds the trimmed title at the top of the list, as an Active Todo, and clears the input.
2. A blank title, or a title of spaces only, creates nothing.
3. A title over 500 characters shows the pop-up "A todo's title must be 1 to 500 characters.", and the input keeps the text.
4. The round check marks a Todo Completed, with the title struck through. A second click makes the Todo Active again. A reload keeps the state.
5. The ✕ opens "Delete todo?". Delete removes the Todo. Cancel keeps it.
6. Clear Completed opens "Delete completed todos?", with the number of Completed Todos. Delete removes every Completed Todo and keeps the Active ones. With no Completed Todo, no dialog opens.
7. All, Active and Completed show the matching Todos, and the selected filter is pressed.
8. An empty list says "Nothing to do. Add a todo above." An empty filter says "No active todos." or "No completed todos."
9. The footer counts the Active Todos: "1 item left" for one, "N items left" for any other number.
10. Below the `sm` breakpoint, the filters show in a card of their own, under the list, and work there.
11. The app starts in the OS's color scheme. The toggle switches it, and a reload keeps the choice.
12. A change to a Todo that another tab changed first shows the `version_conflict` text, and the list shows the latest state.
13. A change to a Todo that another tab deleted shows the `not_found` text, and the Todo leaves the list.
14. A change that fails with a server error or a network failure shows the pop-up "Could not save your change."
15. A list that fails to load shows "Could not load your todos."
16. Any unknown URL shows "Page not found". "Back to your todos" leads to the list.
17. The run leaves the developer's local `tdl-dev-todos` table unchanged.
18. If the developer's `pnpm dev` runs, `pnpm test:e2e` fails at once, with a message to stop it.

### Rules 1 to 3: Creating Todos

- **Source:** questions-round-05.md, Q1

| Scenario | Given | Then |
| --- | --- | --- |
| New Todo goes on top | the Active Todo "Buy milk"; the user types `Walk the dog` and presses Enter | the list shows "Walk the dog", then "Buy milk". "Walk the dog" is Active, and the input is empty |
| Spaces around the title | no Todos; the user types `   Call mom   ` and presses Enter | the list shows "Call mom", with no spaces around it |
| Spaces only | no Todos; the user types three spaces and presses Enter | the list still says "Nothing to do. Add a todo above." |
| Title of 500 characters | no Todos; the user enters a title of 500 letters `a` | the list shows the new Todo |
| Title of 501 characters | no Todos; the user enters a title of 501 letters `a` | the pop-up says "A todo's title must be 1 to 500 characters.". The input keeps the 501 letters, and the list still says "Nothing to do. Add a todo above." |

Also checked, nothing to decide: an empty input with Enter (the same code path as spaces only), duplicate titles (the app allows them, and nothing differs), Enter that ends an IME composition (Playwright can't type through an IME in a way that proves anything).

### Rules 4 to 6: Completing and deleting

- **Source:** questions-round-05.md, Q2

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

### Rules 7 to 10: Seeing the list

- **Source:** questions-round-05.md, Q3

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

### Rule 11: The theme

- **Source:** questions-round-05.md, Q4

| Scenario | Given | Then |
| --- | --- | --- |
| Starts in the OS's dark scheme | the OS's scheme is dark | the toggle says "Switch to light theme" |
| Switch, then reload | the OS's scheme is light; the user clicks the toggle, then reloads the page | after the click and after the reload, the page is dark, and the toggle says "Switch to light theme" |

Also checked, nothing to decide: the background images and colors of each scheme (a look, not a behavior), an OS change while the page is open (Mantine's own code, with no app code around it).

### Rules 12 to 15: Other tabs and failures

- **Source:** questions-round-05.md, Q5

| Scenario | Given | Then |
| --- | --- | --- |
| Changed in another tab | the Active Todo "Buy milk", open in tabs A and B; tab A completes "Buy milk"; then tab B clicks its check | tab B shows the pop-up "This todo changed in another tab or window. The list now shows its latest state.". Tab B shows "Buy milk" as Completed |
| Deleted in another tab | the Active Todo "Buy milk", open in tabs A and B; tab A deletes "Buy milk"; then tab B clicks its check | tab B shows the pop-up "This todo no longer exists. The list now shows your current todos.". "Buy milk" leaves tab B's list |
| Server error on a change | the Active Todo "Buy milk"; the change request answers 500; the user clicks its check | the pop-up says "Could not save your change.". "Buy milk" stays Active |
| Network failure on a create | no Todos; the create request fails with no response; the user types `Walk the dog` and presses Enter | the pop-up says "Could not save your change.", and the input keeps "Walk the dog" |
| List fails to load | the list request answers 500 | the page shows "Could not load your todos." |

Also checked, nothing to decide: a slow API (the app shows no loading state to check), a failed delete and a failed clear (the same `MutationCache` code as the failed change).

### Rule 16: Unknown addresses

- **Source:** questions-round-05.md, Q6

| Scenario | Given | Then |
| --- | --- | --- |
| Unknown URL | the user opens `/no-such-page` | the page shows "Page not found" |
| Back to the list | the Active Todo "Buy milk"; the user opens `/no-such-page` and clicks "Back to your todos" | the URL is `/`, and the list shows "Buy milk" |

Also checked, nothing to decide: a deeper path such as `/todos/123` (the same `*` route in `routes.tsx`).

## Verified Another Way

- **Source:** questions-round-05.md, Q7
- **Rule 17, the developer's table stays unchanged**: note the Todos that `pnpm dev` shows, stop `pnpm dev`, run `pnpm test:e2e`, and start `pnpm dev` again. The same Todos show. Verified by a manual check, because the rule holds through the `webServer` setting with `TODOS_TABLE=tdl-e2e-todos`, not through app code.
- **Rule 18, a running `pnpm dev` stops the run**: with `pnpm dev` running, run `pnpm test:e2e`. The run stops at once, and names the URL `http://localhost:9000/api/todos` as already used (see "The start-up order").
- **The servers stop after a run**: after `pnpm test:e2e` ends, ports 9000, 3000 and 8000 are free. Verified by a manual check, because Playwright's source doesn't show whether it stops every process under `pnpm dev`. Source: spec-review round-01, Q2. Verified by a manual check, because the rule holds through `reuseExistingServer: false`.

## Builder's Discretion

- **Source:** questions-round-05.md, Q8
- **Files:** one spec file for each group of rules in `e2e/tests/`: `create-todos.spec.ts`, `complete-and-delete.spec.ts`, `todo-list.spec.ts`, `theme.spec.ts`, `stale-changes.spec.ts`, `failures.spec.ts`, `not-found.spec.ts`.
- **Test names:** one `test.describe` for each file. Each `test` names the user's goal in plain English, for example `"creates a Todo at the top of the list"`.
- **The set-up of Todos:** one Playwright fixture in `e2e/fixtures.ts`. Before each test, the fixture deletes every Todo through the API. The fixture gives tests one function that creates a Todo, Active or Completed, through the API.
- **No page objects:** the tests use Playwright's locators directly. A small helper function appears only when the same steps repeat in three or more tests.
- **Selectors:** `getByRole`, `getByLabel` and `getByText` only. No CSS classes and no test IDs.
- **Config:** Chromium only, headless, one worker, no retries, a trace kept only for a failed test, the `list` reporter, and `baseURL` `http://localhost:9000`. The phone-width test sets its own viewport with `test.use`, not with a second Playwright project.
- **Ignored output:** Playwright's `test-results/` and `playwright-report/` folders go in `.gitignore`.
- **Docs:** a row for `pnpm test:e2e` in the README's "Scripts", an "End-to-end tests" section in `docs/local-development.md` (with the one-time Chromium download), the new files in `docs/structure.md`, and an `e2e/CLAUDE.md` routing map, as the other packages have.

Everything else, the builder decides alone.

## Chromium's system libraries (ruling 02, during `/implement`)

Headless Chromium needs 9 system libraries that Ubuntu on WSL doesn't have. `bin/setup-local-deps.sh` installs them with `playwright install-deps chromium`, as it already installs Java. The "End-to-end tests" section in `docs/local-development.md` names the step as one-time setup.

## The setup script's new name (ruling 02, during `/implement`)

`bin/setup-local-db.sh` becomes `bin/setup-local-deps.sh` in ticket 02, because the script installs more than the database. ADR 0002 gets a short note on the new name. The `dynamodb-local` planning docs keep the old name.

## WebKit in place of Chromium (ruling 02, during `/implement`)

On WSL 1, Chromium crashes pages or crosses response bodies between its processes, and `--single-process` allows only one page per browser. Firefox crashes every page from a broken IPC channel. WebKit passed 3 of 3 full runs with default launch options. So the e2e tests run in headless WebKit only. The earlier entries that name Chromium stay as a dated record.

## The port check before the e2e run (ruling 02, during `/implement`)

A `pnpm test:e2e` started while `pnpm dev` was still starting got a 502, started a second `pnpm dev` on the same ports (WSL 1 allows it), and emptied `tdl-dev-todos`. So the `webServer` command now runs `e2e/check-ports-free.ts` first. The check stops the run while any server answers on 9000, 3000 or 8000, including a DynamoDB Local that runs alone. It can't stop a `pnpm dev` that starts after the check.

## Quieter API logs (ruling 03, during `/implement`)

The API's INFO log lines fill the console during e2e runs. The e2e runs set `POWERTOOLS_LOG_LEVEL` to `WARN`, so warnings and errors still show. `.env.example` names `POWERTOOLS_LOG_LEVEL=INFO`, and its comment says to switch it to `WARN` to hide the INFO lines in a developer's own `pnpm dev`.

## Vite's ECONNREFUSED lines at start-up (during `/implement`)

The lines stay. Hiding them would also hide a real API failure, and starting Vite after the API only removes the start-up lines, at the cost of a slower start.

## Screenshots and videos of failed tests (ruling 05, during `/implement`)

Every failed test keeps a screenshot next to its trace. A video costs run time and disk space, so it is recorded only when the developer passes `--video` to `pnpm test:e2e`. Both go to the Git-ignored `e2e/test-results/`.

## A parent step from a role, label or text anchor (ruling 04, during `/implement`)

The selectors rule said "`getByRole`, `getByLabel` and `getByText` only", to rule out CSS classes and test IDs. The word "only" also ruled out a parent step, which nobody had discussed. The footer and the filter card have no role or label, so the tests couldn't name them, and a fix with box positions was harder to read. A test may now go one step up with `.locator("..")` from a role, label or text anchor.

## The theme test reads Mantine's color-scheme attribute (ruling 05, during `/implement`)

"The page is dark" has no role, label or text. Mantine sets `data-mantine-color-scheme` on the `html` element, and its styles read that attribute, so the test checks it. A background color would tie the test to the theme's exact values. The toggle's label alone could say dark while the page stays light.
