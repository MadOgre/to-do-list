# 03 - Tests for completing and deleting Todos

**Status:** todo
**Blocked by:** 02
**Model:** sonnet
**Skills:** None
**Pattern:**
- `frontend/tests/components/TodoRow.test.tsx`: copy queries by role and accessible name, test names that say the user's goal in plain English, one blank line between the set-up, the action and the check; don't copy `vi.fn()` mocks, the `render` helper, the jsdom set-up and the `matchMedia` stand-in.
- `api/dev/seeds/todos.ts`: copy nothing, because each test names its own Todos; don't copy the fixed IDs and the Demo Todos' titles.

## What to build

A spec file for completing and deleting proves rules 4 to 6, from the user's side:

- The round check marks a Todo Completed, with the title struck through. A second click makes the Todo Active again. A reload keeps the state.
- The ✕ opens "Delete todo?". Delete removes the Todo. Cancel keeps it.
- Clear Completed opens "Delete completed todos?", with the number of Completed Todos. Delete removes every Completed Todo and keeps the Active ones. With no Completed Todo, no dialog opens.

The Clear Completed dialog says "1 completed todo will be deleted." for one Completed Todo, and "N completed todos will be deleted." for any other number. The app keeps the typographic quotes in the delete button's label and in the "Delete todo?" dialog's text. The tests match these texts exactly, as the app has them.

## Seam under test

Seam 1, the app in the browser at `http://localhost:9000`. The test sets up each Given through the API with the e2e fixture, and checks each Then on the page, never in the API.

## Do not

- **A mocked API, with `page.route` for every request**: rejected because the tests would prove only the frontend against the mock's idea of the API.
- **Shared Demo Todos in a fixed order**: rejected because one failed test breaks the tests after it.
- Invariant 5: the app's code in `frontend/src/` doesn't change for the tests. The tests find elements by role, label and text.

## Testing acceptance criteria

### Completing and deleting: the check toggles the state, and each deletion asks first

- [ ] **Complete, then reload**: given the Active Todo "Buy milk"; the user clicks its check, then reloads the page; then after the click and after the reload, the check is on, and the title is struck through.
- [ ] **Back to Active**: given the Completed Todo "Buy milk"; the user clicks its check; then the check is off, and the title isn't struck through.
- [ ] **Delete after the dialog**: given the Todos "Buy milk" and "Walk the dog"; the user clicks the ✕ of "Buy milk", then Delete; then the dialog "Delete todo?" names "Buy milk". After Delete, only "Walk the dog" is left, also after a reload.
- [ ] **Cancel the delete**: given the Todo "Buy milk"; the user clicks its ✕, then Cancel; then the dialog closes, and "Buy milk" is still in the list.
- [ ] **Clear two Completed**: given the Completed Todos "Buy milk" and "Walk the dog", and the Active Todo "Call mom"; the user clicks Clear Completed, then Delete; then the dialog says "2 completed todos will be deleted.". After Delete, only "Call mom" is left.
- [ ] **Clear one Completed**: given the Completed Todo "Buy milk"; the user clicks Clear Completed; then the dialog says "1 completed todo will be deleted.".
- [ ] **Nothing to clear**: given the Active Todo "Buy milk"; the user clicks Clear Completed; then no dialog opens, and "Buy milk" stays.

## Acceptance criteria

- [ ] `pnpm test:e2e` passes, with the earlier tests still green.
- [ ] The new spec file is in the structure doc.
- [ ] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

