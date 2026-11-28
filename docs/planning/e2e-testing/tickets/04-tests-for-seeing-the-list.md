# 04 - Tests for seeing the list

**Status:** todo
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

- [ ] **Each filter**: given the Active Todo "Buy milk" and the Completed Todo "Walk the dog"; the user clicks Active, then Completed, then All; then Active shows only "Buy milk". Completed shows only "Walk the dog". All shows both. Each time, only the clicked filter is pressed.
- [ ] **Empty list**: given no Todos; then the list says "Nothing to do. Add a todo above.", and the footer says "0 items left".
- [ ] **Empty Active filter**: given the Completed Todo "Buy milk"; the user clicks Active; then the list says "No active todos.".
- [ ] **Empty Completed filter**: given the Active Todo "Buy milk"; the user clicks Completed; then the list says "No completed todos.".
- [ ] **Count of one**: given the Active Todo "Buy milk" and the Completed Todo "Walk the dog"; then the footer says "1 item left".
- [ ] **Count of two**: given the Active Todos "Buy milk" and "Call mom", and the Completed Todo "Walk the dog"; then the footer says "2 items left".
- [ ] **Phone width**: given a window 375 px wide; the Active Todo "Buy milk" and the Completed Todo "Walk the dog"; the user clicks Completed in the card under the list; then the footer shows no filters. The card under the list shows them. After the click, only "Walk the dog" shows.
- [ ] **Desktop width**: given a window 1280 px wide; then the footer shows the filters, and no filter card shows under the list.

## Acceptance criteria

- [ ] `pnpm test:e2e` passes, with the earlier tests still green.
- [ ] The new spec file is in the structure doc.
- [ ] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

