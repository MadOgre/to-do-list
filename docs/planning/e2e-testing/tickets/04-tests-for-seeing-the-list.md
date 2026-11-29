# 04 - Tests for seeing the list

**Status:** done
**Blocked by:** 03
**Model:** sonnet
**Skills:** None
**Pattern:**
- `frontend/tests/components/TodoRow.test.tsx`: copy queries by role and accessible name, test names that say the user's goal in plain English, one blank line between the set-up, the action and the check; don't copy `vi.fn()` mocks, the `render` helper, the jsdom set-up and the `matchMedia` stand-in.
- `api/dev/seeds/todos.ts`: copy nothing, because each test names its own Todos; don't copy the fixed IDs and the Demo Todos' titles.

## What to build

A spec file for the list proves rules 7 to 10, from the user's side:

- All, Active and Completed show the matching Todos, and the selected filter is pressed.
- An empty list says "Nothing to do. Add a todo above." An empty filter says "No active todos." or "No completed todos."
- The footer counts the Active Todos: "1 item left" for one, "N items left" for any other number.
- Below the `sm` breakpoint, the filters show in a card of their own, under the list, and work there.

The `sm` breakpoint is 48em, which is 768 px. Below `sm`, the footer shows no filters. From `sm` up, the footer shows the filters, and no filter card shows under the list. The phone-width test sets its own viewport with `test.use`, not with a second Playwright project.

## Seam under test

Seam 1, the app in the browser at `http://localhost:9000`. The test sets up each Given through the API with the e2e fixture, and checks each Then on the page, never in the API.

## Do not

- **A mocked API, with `page.route` for every request**: rejected because the tests would prove only the frontend against the mock's idea of the API.
- **Shared Demo Todos in a fixed order**: rejected because one failed test breaks the tests after it.
- Invariant 5: the app's code in `frontend/src/` doesn't change for the tests. The tests find elements by role, label and text.

## Testing acceptance criteria

### Seeing the list: the filters, the empty messages, the count and the phone layout

- [x] **Each filter**: given the Active Todo "Buy milk" and the Completed Todo "Walk the dog"; the user clicks Active, then Completed, then All; then Active shows only "Buy milk". Completed shows only "Walk the dog". All shows both. Each time, only the clicked filter is pressed.
- [x] **Empty list**: given no Todos; then the list says "Nothing to do. Add a todo above.", and the footer says "0 items left".
- [x] **Empty Active filter**: given the Completed Todo "Buy milk"; the user clicks Active; then the list says "No active todos.".
- [x] **Empty Completed filter**: given the Active Todo "Buy milk"; the user clicks Completed; then the list says "No completed todos.".
- [x] **Count of one**: given the Active Todo "Buy milk" and the Completed Todo "Walk the dog"; then the footer says "1 item left".
- [x] **Count of two**: given the Active Todos "Buy milk" and "Call mom", and the Completed Todo "Walk the dog"; then the footer says "2 items left".
- [x] **Phone width**: given a window 375 px wide; the Active Todo "Buy milk" and the Completed Todo "Walk the dog"; the user clicks Completed in the card under the list; then the footer shows no filters. The card under the list shows them. After the click, only "Walk the dog" shows.
- [x] **Desktop width**: given a window 1280 px wide; then the footer shows the filters, and no filter card shows under the list.

## Acceptance criteria

- [x] `pnpm test:e2e` passes, with the earlier tests still green.
- [x] The new spec file is in the structure doc.
- [x] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

Base: 40f3572f446e3a642927c5bfc786d59fb33f6827
Review sort (`reviews/04/`):
- Blocking: Standards S1 (`hard`, `new`): `.locator("..")` breaks the `e2e/CLAUDE.md` rule to find elements only with `getByRole`, `getByLabel` and `getByText`.
- Blocking: Spec S1, weak scenario test: the All step counts 2 rows, and doesn't check the titles "Buy milk" and "Walk the dog".
- Blocking: Spec S2, weak scenario test: the phone test doesn't scope the Completed click to the card under the list. Declined part: the reviewer also asks for All and Active on the phone, but the scenario names only Completed.
- Non-blocking: Standards S2 (nested `test.describe`, needed for `test.use` viewports) and S3 (repeated filter locators). Both `judgment`.
Fix round 1: sonnet, for Standards S1 and Spec S1 and S2.
Fix round 1 result (`1c373cd`): Standards S1 and Spec S1 and S2 fixed. The builder replaced `.locator("..")` with box-position checks against "Clear Completed", which nobody showed can fail.
Resolution: the developer allowed `.locator("..")` one step up from a role, label or text anchor (14A, ruling 04). Fix round 2 (opus) brings back the parent step and drops the position checks.
Fix round 2 result (`ab2dc63`): the footer and the filter card are one `.locator("..")` step up from a text or role anchor, and the box-position checks are gone. `e2e/CLAUDE.md` line 28 matches ruling 04. Six deliberate breaks in `frontend/src/` each failed the intended check, and `frontend/` was restored clean.
Review result: Standards S1 and Spec S1 and S2 fixed over two rounds. Accepted: nothing. Declined: the Spec S2 request for All and Active on the phone, because the scenario names only Completed. Standards S2 and S3 stay open as non-blocking `judgment` findings. 0 deferred.
For the next builder:
- To run one test, use `pnpm test:e2e -g "<name>"` from the repo root, without `--`. With `--`, Playwright reads the rest as a file filter and runs the whole suite. This corrects ticket 02's note.
- The app renders the filters twice, in the footer and in the card under the list. The hidden copy is `display: none`, so `getByRole` finds only the visible one. Use `exact: true` for "Active".
- Where a test clicks right after `goto`, wait for a checkbox to show first.
