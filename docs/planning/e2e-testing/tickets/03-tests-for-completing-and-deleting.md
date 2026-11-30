# 03 - Tests for completing and deleting Todos

**Status:** done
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

- [x] **Complete, then reload**: given the Active Todo "Buy milk"; the user clicks its check, then reloads the page; then after the click and after the reload, the check is on, and the title is struck through.
- [x] **Back to Active**: given the Completed Todo "Buy milk"; the user clicks its check; then the check is off, and the title isn't struck through.
- [x] **Delete after the dialog**: given the Todos "Buy milk" and "Walk the dog"; the user clicks the ✕ of "Buy milk", then Delete; then the dialog "Delete todo?" names "Buy milk". After Delete, only "Walk the dog" is left, also after a reload.
- [x] **Cancel the delete**: given the Todo "Buy milk"; the user clicks its ✕, then Cancel; then the dialog closes, and "Buy milk" is still in the list.
- [x] **Clear two Completed**: given the Completed Todos "Buy milk" and "Walk the dog", and the Active Todo "Call mom"; the user clicks Clear Completed, then Delete; then the dialog says "2 completed todos will be deleted.". After Delete, only "Call mom" is left.
- [x] **Clear one Completed**: given the Completed Todo "Buy milk"; the user clicks Clear Completed; then the dialog says "1 completed todo will be deleted.".
- [x] **Nothing to clear**: given the Active Todo "Buy milk"; the user clicks Clear Completed; then no dialog opens, and "Buy milk" stays.

## Acceptance criteria

- [x] Ruling 03: the e2e config's `webServer` `env` sets `POWERTOOLS_LOG_LEVEL: "WARN"`, and a run shows no INFO log lines from the API. `.env.example` has `POWERTOOLS_LOG_LEVEL=INFO`, with a comment that says to switch it to `WARN` to hide the INFO lines. The Settings table in `docs/local-development.md` has a row for it.
- [x] `pnpm test:e2e` passes, with the earlier tests still green.
- [x] The new spec file is in the structure doc.
- [x] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

Base: b219d74f24c140205e187cdcf017f8ad1d7f1db0
Review: round 0. Spec found nothing. Standards found J1 (`judgment`, `new`): the checked and line-through checks repeat before and after the reload. The reviewer says the repeat is deliberate, so J1 stays as it is. No blocking findings, no accepted findings, 0 deferred.
- The builder ran the project checks but didn't chain them with its commit. The orchestrator ran them again, chained with the squash commit.
- The builder's test `pnpm dev` left an orphaned API server (`nodemon`) on port 3000. The orchestrator stopped it by its process IDs before the close.
For the next builder:
- To stop a test `pnpm dev`, kill its whole process tree (`pnpm`, `nodemon`, `node dev/server.ts`, `vite`, `java`, `sass-embedded`). Start it with `setsid`, and stop it with `kill -- -<process group ID>`. Then check every port with `curl`.
- Dialogs are found with `getByRole("dialog", { name: ... })`. Counting `getByRole("checkbox")` works for the list's contents.
- The "Nothing to clear" test waits for the Todo to show before its `toBeHidden` check on the dialog. That negative check is weak by nature.
