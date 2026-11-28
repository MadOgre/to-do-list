# 06 - Tests for other tabs and failures

**Status:** todo
**Blocked by:** 05
**Model:** opus
**Skills:** None
**Pattern:**
- `frontend/tests/components/TodoRow.test.tsx`: copy queries by role and accessible name, test names that say the user's goal in plain English, one blank line between the set-up, the action and the check; don't copy `vi.fn()` mocks, the `render` helper, the jsdom set-up and the `matchMedia` stand-in.
- `api/dev/seeds/todos.ts`: copy nothing, because each test names its own Todos; don't copy the fixed IDs and the Demo Todos' titles.

## What to build

The spec files for stale changes and for failures prove rules 12 to 15, from the user's side:

- A change to a Todo that another tab changed first shows the `version_conflict` text, and the list shows the latest state.
- A change to a Todo that another tab deleted shows the `not_found` text, and the Todo leaves the list.
- A change that fails with a server error or a network failure shows the pop-up "Could not save your change."
- A list that fails to load shows "Could not load your todos."

The `version_conflict` pop-up says "This todo changed in another tab or window. The list now shows its latest state." The `not_found` pop-up says "This todo no longer exists. The list now shows your current todos." After a failed change, the Todo keeps its earlier state. After a failed create, the input keeps the typed text.

The two-tab scenarios open two pages in one browser, against the real API. Only a server error (500) and a network failure come from Playwright's `page.route`.

## Seam under test

Seam 1, the app in the browser at `http://localhost:9000`. The test sets up each Given through the API with the e2e fixture, and checks each Then on the page, never in the API.

## Do not

- **A mocked API, with `page.route` for every request**: rejected because the tests would prove only the frontend against the mock's idea of the API.
- **Shared Demo Todos in a fixed order**: rejected because one failed test breaks the tests after it.
- Invariant 5: the app's code in `frontend/src/` doesn't change for the tests. The tests find elements by role, label and text.

## Testing acceptance criteria

### Other tabs and failures: every failed change and every failed load tells the user

- [ ] **Changed in another tab**: given the Active Todo "Buy milk", open in tabs A and B; tab A completes "Buy milk"; then tab B clicks its check; then tab B shows the pop-up "This todo changed in another tab or window. The list now shows its latest state.". Tab B shows "Buy milk" as Completed.
- [ ] **Deleted in another tab**: given the Active Todo "Buy milk", open in tabs A and B; tab A deletes "Buy milk"; then tab B clicks its check; then tab B shows the pop-up "This todo no longer exists. The list now shows your current todos.". "Buy milk" leaves tab B's list.
- [ ] **Server error on a change**: given the Active Todo "Buy milk"; the change request answers 500; the user clicks its check; then the pop-up says "Could not save your change.". "Buy milk" stays Active.
- [ ] **Network failure on a create**: given no Todos; the create request fails with no response; the user types `Walk the dog` and presses Enter; then the pop-up says "Could not save your change.", and the input keeps "Walk the dog".
- [ ] **List fails to load**: given the list request answers 500; then the page shows "Could not load your todos.".

## Acceptance criteria

- [ ] `pnpm test:e2e` passes, with the earlier tests still green.
- [ ] The new spec files are in the structure doc.
- [ ] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

