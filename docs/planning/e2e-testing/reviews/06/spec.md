# Spec review: ticket 06 (tests for other tabs and failures)

Commit reviewed: 1f51899. Files: `docs/structure.md`, `e2e/tests/failures.spec.ts`, `e2e/tests/stale-changes.spec.ts`.

## Result

No findings. The diff meets the ticket's criteria. I found no scope creep, no tautological tests and no seam drift.

## Scenario checks

- **Changed in another tab** (`e2e/tests/stale-changes.spec.ts:2-24`): the fixture creates "Buy milk" through the API. Two pages in one context load it. Tab A completes it, then tab B clicks. The test checks the literal `version_conflict` text and `toBeChecked()` on tab B. Met.
- **Deleted in another tab** (`stale-changes.spec.ts:26-50`): tab A deletes through the dialog, then tab B clicks. The test checks the literal `not_found` text and `toBeHidden()` on tab B's row. Met.
- **Server error on a change** (`e2e/tests/failures.spec.ts:4-15`): `page.route("**/api/todos/*")` answers 500 only for `PATCH /todos/{id}` (`frontend/src/api/todos.ts:18`). `GET /todos` still goes to the real API. The test checks "Could not save your change." and `not.toBeChecked()`. The refetch after the failed change reads the real API, so "stays Active" is proven against real state. Met.
- **Network failure on a create** (`failures.spec.ts:17-34`): only `POST` is aborted. The test checks the literal pop-up text and `toHaveValue("Walk the dog")`. Met.
- **List fails to load** (`failures.spec.ts:36-43`): `GET /todos` answers 500. The test checks the `Alert` text "Could not load your todos." (`frontend/src/pages/Home/Home.tsx:76`). The 15-second timeout covers React Query's default 3 retries (about 7 seconds), because `frontend/src/query-client.ts` sets no `retry`. Met.

## Other criteria

- Seam 1: every Given goes through the `createTodo` fixture or an empty table, and every Then is checked on the page. `page.route` is used only for the 500 and the network failure, as the spec says (SPEC line 22).
- Invariant 5: nothing in `frontend/src/` changes.
- Structure doc: both new spec files are listed (`docs/structure.md:346-351`).
- The delete button's name `Delete “Buy milk”` copies the app's typographic quotes. The user rules allow this.

## Not checked

The run criteria (`pnpm test:e2e` and the project checks) need a run. A spec review does not cover them.
