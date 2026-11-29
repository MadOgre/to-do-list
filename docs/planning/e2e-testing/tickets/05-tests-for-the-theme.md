# 05 - Tests for the theme

**Status:** done
**Blocked by:** 04
**Model:** sonnet
**Skills:** None
**Pattern:**
- `frontend/tests/components/TodoRow.test.tsx`: copy queries by role and accessible name, test names that say the user's goal in plain English, one blank line between the set-up, the action and the check; don't copy `vi.fn()` mocks, the `render` helper, the jsdom set-up and the `matchMedia` stand-in.
- `api/dev/seeds/todos.ts`: copy nothing, because each test names its own Todos; don't copy the fixed IDs and the Demo Todos' titles.

## What to build

A spec file for the theme proves rule 11: the app starts in the OS's color scheme. The toggle switches it, and a reload keeps the choice.

The test sets the OS's color scheme with Playwright's `colorScheme` option. The toggle's label shows the scheme: "Switch to dark theme" in light, and "Switch to light theme" in dark.

## Seam under test

Seam 1, the app in the browser at `http://localhost:9000`. The test sets up each Given through the API with the e2e fixture, and checks each Then on the page, never in the API.

## Do not

- **A mocked API, with `page.route` for every request**: rejected because the tests would prove only the frontend against the mock's idea of the API.
- **Shared Demo Todos in a fixed order**: rejected because one failed test breaks the tests after it.
- Invariant 5: the app's code in `frontend/src/` doesn't change for the tests. The tests find elements by role, label and text.

## Testing acceptance criteria

### The theme starts in the OS's color scheme, and the user's choice lasts

- [x] **Starts in the OS's dark scheme**: given the OS's scheme is dark; then the toggle says "Switch to light theme".
- [x] **Switch, then reload**: given the OS's scheme is light; the user clicks the toggle, then reloads the page; then after the click and after the reload, the page is dark, and the toggle says "Switch to light theme".

## Acceptance criteria

- [x] Ruling 05: every failed test leaves a screenshot in `e2e/test-results/`. `pnpm test:e2e --video`, run from the repo root, also leaves a video of each failed test there. Without `--video`, no video is recorded. `e2e/test-results/` stays ignored by Git. The README's `test:e2e` row and the "End-to-end tests" section in `docs/local-development.md` name `--video` and say where the files go.
- [x] `pnpm test:e2e` passes, with the earlier tests still green.
- [x] The new spec file is in the structure doc.
- [x] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

Base: be742e6b9abf7527e0567dfde5d1d692fedf5338
Build: committed as `c382f3a`. `pnpm test:e2e --video` goes through `e2e/run-tests.ts`, which removes `--video`, sets `E2E_VIDEO=1` and runs `playwright test`. Full runs: 22, 21 (1 `ENOENT` failure while Playwright wrote trace files, in "deletes a Todo after the user confirms, also after a reload"), 22, 22. Another `pnpm test:e2e`, not a builder's, held the ports at the start.
Review sort (`reviews/05/`):
- Spec: nothing.
- Waits for the developer: Standards S1 (`hard`): `page.locator("html")` for `data-mantine-color-scheme` breaks the selectors rule (question 16).
- Blocking: the one `ENOENT` failure, until its cause is known (question 15).
- Non-blocking, fixed in the fix round because they are cheap: Standards S2 (`e2e/CLAUDE.md` line 9 says `test:e2e` runs `playwright test`) and S3 (nested `code ?? (signal ? 1 : 0)` in `run-tests.ts`).
Resolution: the developer ran `pnpm test:e2e` during the build (15A). That run likely emptied `e2e/test-results/` during run 2, so the `ENOENT` failure has a known cause, and it no longer blocks. The developer allowed `page.locator("html")` for `data-mantine-color-scheme` (16A, ruling 05). Fix round 1 (sonnet): name the exception in `e2e/CLAUDE.md`, and fix Standards S2 and S3.
Fix round 1 result (`d954611`): `e2e/CLAUDE.md` names the `html` exception and the `run-tests.ts` run path, and `run-tests.ts` uses a plain `if` for the exit code. `pnpm test:e2e --video` still left `video.webm` and the screenshot for a deliberate failure. Two full runs passed, 22 of 22.
Review result: Standards S1 accepted by ruling 05 (the `html` attribute check). Standards S2 and S3 fixed. Spec found nothing. 1 observation added to `docs/planning/observations.md`.
For the next builder:
- A failed test leaves `test-failed-1.png`, `trace.zip` and `error-context.md` in `e2e/test-results/<test folder>/`. `--video` adds `video.webm`.
- The developer may start a run too. Check with `curl` that ports 9000, 3000 and 8000 are free before every `pnpm test:e2e`.
- Don't use `exit` inside the commit chain's dev-start step, because it ends the shell before the commit. Put the dev start in a script file.
