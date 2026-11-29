# 02 - Run `pnpm test:e2e`, with the tests for creating Todos

**Status:** done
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

From the repo root, `pnpm test:e2e` runs Playwright tests in headless WebKit against the real frontend, the real API and DynamoDB Local. The run never touches the developer's own local Todos. The first tests prove that a user can create Todos.

- **The package:** a new workspace package, `@to-do-list/e2e`, holds Playwright, its config and the tests. `pnpm lint` and `pnpm typecheck` cover the package. The package's script is `test:e2e`, not `test`, so that `pnpm test` doesn't run it. The root's `test:e2e` runs the package's script.
- **The install:** `@playwright/test` `^1.65.1`, which the developer approved. Download only WebKit, with `pnpm exec playwright install webkit`. Ask the developer to stop `pnpm dev` before the install. `bin/setup-local-deps.sh` also installs WebKit's system libraries with `playwright install-deps webkit`, after its Java install (ruling 02).
- **The run:** Playwright's `webServer` command is `node e2e/check-ports-free.ts && pnpm db:reset && pnpm dev` (ruling 02), with `TODOS_TABLE=tdl-e2e-todos` and `DATABASE=local` in its `env`. Playwright waits until `http://localhost:9000/api/todos` answers, with its default timeout of 60 seconds. With `reuseExistingServer: false`, a running `pnpm dev` makes the run fail at once, before the reset.
- **The data:** before each test, one fixture deletes every Todo through the API. The fixture gives tests one function that creates a Todo, Active or Completed, through the API. Each test creates its own Todos and names them in the test. The tests run one at a time, with one worker.
- **The config:** the spec's "Builder's Discretion" gives the config, the file names, the test names and the selectors.
- **The rule for Claude:** the project's `CLAUDE.md` rule that starts Claude's `pnpm dev` as `env -u CLAUDECODE -u AI_AGENT pnpm dev` also covers `pnpm test:e2e`. The e2e code and config never name the labels.
- **The docs:** the README's "Scripts" gets a row for `pnpm test:e2e`. The local-development doc gets an "End-to-end tests" section, with the one-time WebKit download, the one-time install of WebKit's system libraries by `bin/setup-local-deps.sh`, and a pointer to the first-time setup. The structure doc lists the new files, and the e2e package gets a `CLAUDE.md` routing map. Playwright's output folders go in `.gitignore`.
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

- [x] **New Todo goes on top**: given the Active Todo "Buy milk"; the user types `Walk the dog` and presses Enter; then the list shows "Walk the dog", then "Buy milk". "Walk the dog" is Active, and the input is empty.
- [x] **Spaces around the title**: given no Todos; the user types `   Call mom   ` and presses Enter; then the list shows "Call mom", with no spaces around it.
- [x] **Spaces only**: given no Todos; the user types three spaces and presses Enter; then the list still says "Nothing to do. Add a todo above.".
- [x] **Title of 500 characters**: given no Todos; the user enters a title of 500 letters `a`; then the list shows the new Todo.
- [x] **Title of 501 characters**: given no Todos; the user enters a title of 501 letters `a`; then the pop-up says "A todo's title must be 1 to 500 characters.". The input keeps the 501 letters, and the list still says "Nothing to do. Add a todo above.".

## Acceptance criteria

- [x] `pnpm test:e2e` passes.
- [x] **Rule 17, the developer's table stays unchanged**, by a manual check: note the Todos that `pnpm dev` shows, stop `pnpm dev`, run `pnpm test:e2e`, and start `pnpm dev` again. The same Todos show.
- [x] **Rule 18, a running `pnpm dev` stops the run**, by a manual check: with `pnpm dev` running, run `pnpm test:e2e`. The run stops at once, and names the URL `http://localhost:9000/api/todos` as already used.
- [x] **The servers stop after a run**, by a manual check: after `pnpm test:e2e` ends, ports 9000, 3000 and 8000 are free.
- [x] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

Base: 8f7aa3941526d87ee9221408ff22837488b71697

### Block report (build block)

- **What happened:** headless Chromium fails at launch with `chrome-headless-shell: error while loading shared libraries: libatk-1.0.so.0`. `ldd` lists 9 missing libraries: libatk-1.0, libatk-bridge-2.0, libXcomposite, libXdamage, libXfixes, libXrandr, libgbm, libxkbcommon and libatspi. The OS is Ubuntu 22.04 on WSL 1.
- **Why the builder stopped:** the fix, `sudo pnpm exec playwright install-deps chromium`, installs apt packages with sudo. The developer approved only `@playwright/test` and the Chromium download.
- **Fix rounds:** none. The block came during the build.
- **What works:** the `webServer` start (reset, then `pnpm dev`, then `GET /api/todos` answers 200). After each failed run, ports 9000, 3000 and 8000 were free.
- **Tree state (uncommitted):** `pnpm-workspace.yaml`, the root `package.json` and `eslint.config.js`, `pnpm-lock.yaml` (`@playwright/test` 1.65.1), and `e2e/` with `package.json`, `tsconfig.json`, `eslint.config.js`, `playwright.config.ts`, `fixtures.ts` and `tests/create-todos.spec.ts` (1 of 5 scenarios). Chromium v1255 is in `~/.cache/ms-playwright/`.
- **Still to do:** 4 scenarios, the docs, `e2e/CLAUDE.md`, the `.gitignore` entries, the `CLAUDE.md` rule, the checks and the commit.
- **Open risk:** nobody has confirmed that Chromium runs on WSL 1, even with the libraries.
- **Deviation so far:** `e2e/fixtures.ts` declares a local `CreatedTodo` interface and doesn't import `Todo` from `@to-do-list/common`, to avoid a new workspace dependency.
- **Waiting tickets:** 03, 04, 05, 06 and 07, in a chain.

Resolution: the developer installs the system packages with `sudo pnpm exec playwright install-deps chromium` in `e2e/`, then a new builder continues from the current code (1A). The setup script also gets the install step, and the docs name it (2B, ruling 02).
Resolution (continued): the developer installed the system packages, and `ldd` now finds every library. Ticket 02 also renames the setup script to `bin/setup-local-deps.sh` (3A, ruling 02).

### Block report 2 (build block)

- **What happened:** Chromium starts on WSL 1, but with default flags the page crashes, or Chromium's processes swap response bodies. A JSON fetch got the Vite client's source. `curl` gets the correct files, so Vite works.
- **What the builder tried:** `--disable-dev-shm-usage`, `--enable-features=NetworkServiceInProcess`, `--in-process-gpu`, `--no-zygote` and `--disable-features=MojoIpcz` all fail. Full Chromium (`channel: "chromium"`) crashes at launch in crashpad.
- **Partial fix:** `--single-process` renders the page with 0 errors, but one browser then serves only one page. In the full run, tests 1, 3 and 5 pass, and tests 2 and 4 fail. Each test passes when it runs alone.
- **Fix rounds:** none. The block came during the build.
- **Tree state (uncommitted):** all 5 creating scenarios; `launchOptions` with `--single-process` on WSL 1 in `e2e/playwright.config.ts`; ruling 02 done (`bin/setup-local-deps.sh`, the dry-run check, then `playwright install-deps chromium`); the docs, `e2e/CLAUDE.md`, the root `CLAUDE.md` rule and `.gitignore`.
- **Checks:** `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and `pnpm typecheck` pass. `pnpm test:e2e` fails 2 of 5.
- **Rules verified by the builder:** rule 18 (a running `pnpm dev` stops the run in 1 s), rule 17 (the `tdl-dev-todos` Todos were the same before and after a run), and ports 9000, 3000 and 8000 free after each run.
- **Waiting tickets:** 03, 04, 05, 06 and 07.

Resolution 2 (in progress): the developer rejected WSL 2, a Windows-side browser and the `--single-process` fixture, and wants a browser that works on WSL 1. The developer approved a trial download of Playwright's Firefox and WebKit, to run the 5 creating scenarios with each.
Trial 1 result: inconclusive. Firefox 159.0 and WebKit 27.2 never launched, because Playwright's launch check found missing system libraries (Firefox needs 5 packages, WebKit needs about 200, with GTK 4 and GStreamer). All 6 runs failed 5 of 5 at launch. Both browser caches were removed. Nothing was committed, and the tree is unchanged.
Trial 2 (in progress): the developer installed the system packages for Firefox and WebKit with `install-deps`, and approved a second trial of both browsers (6B).
Trial 2 result: WebKit 27.2 passed all 3 full runs, 5 of 5 each, with default launch options. Firefox 159.0 failed every test with `Target crashed`, from a broken IPC channel, which is the same WSL 1 problem as Chromium's. Both caches are kept.
Resolution 3: WebKit only, in place of Chromium (7A, ruling 02). The Chromium and Firefox downloads are removed from `~/.cache/ms-playwright/` (8A). A new builder finishes the ticket from the current tree.
Build: committed as `045d465`. `pnpm test:e2e` passed 3 full runs in WebKit. Incident: during a rule 18 check, the builder started `pnpm test:e2e` while its own `pnpm dev` was still starting. Playwright got a 502, started a second `pnpm dev` on the same ports (WSL 1 allows it), and the fixture deleted the developer's `tdl-dev-todos` Todos. The builder restored the Seed with `pnpm db:reset`. The developer's own changes to those Todos are lost.
Review sort (`reviews/02/`):
- Blocking: Spec S2, data loss. A 502 from a starting `pnpm dev` gets past rule 18, and the run empties `tdl-dev-todos`. Spec rule 17 settles it. This is the incident above.
- Blocking: Spec S1, weak scenario test. The "Spaces only" check can pass before Enter takes effect.
- Non-blocking: Standards S1 (repeated setup in the 5 tests), S2 (the auto fixture's name `createTodo` hides that it empties the table), S3 (dense curried arrow in `fixtures.ts`). All `judgment`, provenance `new`.
- Out of scope: none.
Fix round 1: opus, for Spec S1 and S2.
Fix round 1 result (`3c04239`): Spec S2 fixed. `e2e/check-ports-free.ts` runs first in the `webServer` command and stops the run while any server answers on 9000, 3000 or 8000. The builder showed it against a fake 502 server and a half-started `pnpm dev`, and `tdl-dev-todos` stayed byte-identical. Spec S1 fixed. The "Spaces only" test reloads after Enter, and it failed 5 of 5 against a wrong app, then passed 5 of 5. Open: the `webServer` command now differs from the spec, and a lone DynamoDB Local on 8000 now stops the run. Both wait for the developer.
Resolution 4: the developer accepted the new `webServer` command (9A) and the stop on a lone DynamoDB Local on 8000 (10A), ruling 02.
Review result: round 1 fixed both blocking findings, Spec S1 and S2. No finding was accepted. Standards S1 to S3 stay open as non-blocking `judgment` findings. 0 deferred to `observations.md`. The developer ran the 3 manual checks (rules 17 and 18, and the ports after a run), and all passed.
For the next builder:
- The one Playwright project is `webkit` (`devices["Desktop Safari"]`), with default launch options. WebKit is the only browser installed.
- The `webServer` command runs `e2e/check-ports-free.ts` first. Never start `pnpm test:e2e` while any `pnpm dev` runs or starts.
- Wait for readiness with `curl -sf`, never `curl -s`, because a 502 also counts as an answer for `curl -s`.
- `pnpm test:e2e -- -g <name>` doesn't filter the tests. Use `pnpm exec playwright test -g "<name>"` in `e2e/`.
- `e2e/fixtures.ts` declares a local `CreatedTodo` interface and doesn't import `Todo` from `@to-do-list/common`.
- The `ECONNREFUSED 127.0.0.1:3000` lines at start-up come from Vite's proxy during the readiness poll, before the API listens.
