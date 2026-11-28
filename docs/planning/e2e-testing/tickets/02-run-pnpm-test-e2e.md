# 02 - Run `pnpm test:e2e`, with the tests for creating Todos

**Status:** todo
**Blocked by:** 01
**Model:** opus
**Skills:** `writing-for-agents` for the new e2e `CLAUDE.md` routing map and the change to the project's `CLAUDE.md` rule
**Pattern:**
- `api/package.json`, `frontend/package.json`: copy the name form `@to-do-list/<name>`, `"private": true`, `"type": "module"`, the `lint` and `typecheck` scripts, `catalog:` for `eslint`, `typescript`, `typescript-eslint`, `globals` and `@types/node`; don't copy the packages' own libraries and the `test` script name.
- `api/tsconfig.json`: copy `extends: "../tsconfig.base.json"`, Node types, an `include` list of the e2e folders and `playwright.config.ts`; don't copy the API's `src` and `dev` folders.
- `api/eslint.config.js`: copy `baseConfig`, the type-aware rules of `typescript-eslint`, Node globals, the plain-JS exception; nothing to leave out.
- `frontend/tests/components/TodoRow.test.tsx`: copy queries by role and accessible name, test names that say the user's goal in plain English, one blank line between the set-up, the action and the check; don't copy `vi.fn()` mocks, the `render` helper, the jsdom set-up and the `matchMedia` stand-in.
- `api/dev/seeds/todos.ts`: copy nothing, because each test names its own Todos; don't copy the fixed IDs and the Demo Todos' titles.
- The Playwright config and the fixture: first of its kind, confirmed by a search of the repo, which has no Playwright code.

## What to build

From the repo root, `pnpm test:e2e` runs Playwright tests in headless Chromium against the real frontend, the real API and DynamoDB Local. The run never touches the developer's own local Todos. The first tests prove that a user can create Todos.

- **The package:** a new workspace package, `@to-do-list/e2e`, holds Playwright, its config and the tests. `pnpm lint` and `pnpm typecheck` cover the package. The package's script is `test:e2e`, not `test`, so that `pnpm test` doesn't run it. The root's `test:e2e` runs the package's script.
- **The install:** `@playwright/test` `^1.65.1`, which the developer approved. Download only Chromium, with `pnpm exec playwright install chromium`. Ask the developer to stop `pnpm dev` before the install.
- **The run:** Playwright's `webServer` command is `pnpm db:reset && pnpm dev`, with `TODOS_TABLE=tdl-e2e-todos` and `DATABASE=local` in its `env`. Playwright waits until `http://localhost:9000/api/todos` answers, with its default timeout of 60 seconds. With `reuseExistingServer: false`, a running `pnpm dev` makes the run fail at once, before the reset.
- **The data:** before each test, one fixture deletes every Todo through the API. The fixture gives tests one function that creates a Todo, Active or Completed, through the API. Each test creates its own Todos and names them in the test. The tests run one at a time, with one worker.
- **The config:** the spec's "Builder's Discretion" gives the config, the file names, the test names and the selectors.
- **The rule for Claude:** the project's `CLAUDE.md` rule that starts Claude's `pnpm dev` as `env -u CLAUDECODE -u AI_AGENT pnpm dev` also covers `pnpm test:e2e`. The e2e code and config never name the labels.
- **The docs:** the README's "Scripts" gets a row for `pnpm test:e2e`. The local-development doc gets an "End-to-end tests" section, with the one-time Chromium download and a pointer to the first-time setup. The structure doc lists the new files, and the e2e package gets a `CLAUDE.md` routing map. Playwright's output folders go in `.gitignore`.
- **The first tests:** the spec file for creating Todos proves rules 1 to 3.

## Seam under test

Seam 1, the app in the browser at `http://localhost:9000`. The tests use the API only to set up each test's Todos, and never check anything in the API. Seam 2, the `pnpm test:e2e` command, for the three manual checks under "Verified another way".

## Do not

- **A mocked API, with `page.route` for every request**: rejected because the tests would prove only the frontend against the mock's idea of the API.
- **A separate Owner in the shared table**: rejected because the change touches the API's code and the glossary's Owner before logins exist.
- **A reset of the shared local table before each run**: rejected because the reset deletes the developer's own local Todos.
- **The developer's running `pnpm dev`**: rejected because the tests would write to the developer's Todos.
- **A production build with `vite preview`**: rejected because it uses another port and adds a build to each run.
- **A reset before each test**: rejected because the tests would depend on the Seed's titles, and each test would start a new process.
- **Shared Demo Todos in a fixed order**: rejected because one failed test breaks the tests after it.
- **A custom check for Java and DynamoDB Local before the run**: rejected because it is more code, and repeats the reset's own check.
- **The reset in Playwright's `globalSetup`**: rejected because the docs don't give its order against the `webServer`, and two copies of DynamoDB Local could fight for port 8000.
- **`server.forwardConsole: false` in the Vite config**: rejected because it changes the frontend's config for a Claude-only behavior.
- **A `frontend/e2e/` folder**: rejected because the tests drive the API and DynamoDB Local too.
- No e2e run in the checks before a commit, and no rule for an e2e run before a PR.
- Invariant 1: `pnpm test` runs only the unit tests, with no browser and no AWS. The e2e tests stay out of `pnpm test`.
- Invariant 2: the e2e tests never read or write the AWS dev table. They use only DynamoDB Local.
- Invariant 4: the Seed keeps its six Demo Todos, with the same IDs and titles.
- Invariant 5: the app's code in `frontend/src/` doesn't change for the tests. The tests find elements by role, label and text.
- Invariant 6: `pnpm dev` works as it does today, with the same three servers and the same output.

## Testing acceptance criteria

### Creating Todos: Enter adds the trimmed title on top, a blank title creates nothing, and a title over 500 characters fails

- [ ] **New Todo goes on top**: given the Active Todo "Buy milk"; the user types `Walk the dog` and presses Enter; then the list shows "Walk the dog", then "Buy milk". "Walk the dog" is Active, and the input is empty.
- [ ] **Spaces around the title**: given no Todos; the user types `   Call mom   ` and presses Enter; then the list shows "Call mom", with no spaces around it.
- [ ] **Spaces only**: given no Todos; the user types three spaces and presses Enter; then the list still says "Nothing to do. Add a todo above.".
- [ ] **Title of 500 characters**: given no Todos; the user enters a title of 500 letters `a`; then the list shows the new Todo.
- [ ] **Title of 501 characters**: given no Todos; the user enters a title of 501 letters `a`; then the pop-up says "A todo's title must be 1 to 500 characters.". The input keeps the 501 letters, and the list still says "Nothing to do. Add a todo above.".

## Acceptance criteria

- [ ] `pnpm test:e2e` passes.
- [ ] **Rule 17, the developer's table stays unchanged**, by a manual check: note the Todos that `pnpm dev` shows, stop `pnpm dev`, run `pnpm test:e2e`, and start `pnpm dev` again. The same Todos show.
- [ ] **Rule 18, a running `pnpm dev` stops the run**, by a manual check: with `pnpm dev` running, run `pnpm test:e2e`. The run stops at once, and names the URL `http://localhost:9000/api/todos` as already used.
- [ ] **The servers stop after a run**, by a manual check: after `pnpm test:e2e` ends, ports 9000, 3000 and 8000 are free.
- [ ] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

