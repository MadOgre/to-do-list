# 07 - Tests for the NotFound Page

**Status:** done
**Blocked by:** 06
**Model:** sonnet
**Skills:** None
**Pattern:**
- `frontend/tests/components/TodoRow.test.tsx`: copy queries by role and accessible name, test names that say the user's goal in plain English, one blank line between the set-up, the action and the check; don't copy `vi.fn()` mocks, the `render` helper, the jsdom set-up and the `matchMedia` stand-in.
- `api/dev/seeds/todos.ts`: copy nothing, because each test names its own Todos; don't copy the fixed IDs and the Demo Todos' titles.

## What to build

A spec file for the NotFound Page proves rule 16: any unknown URL shows "Page not found". "Back to your todos" leads to the list.

## Seam under test

Seam 1, the app in the browser at `http://localhost:9000`. The test sets up each Given through the API with the e2e fixture, and checks each Then on the page, never in the API.

## Do not

- **A mocked API, with `page.route` for every request**: rejected because the tests would prove only the frontend against the mock's idea of the API.
- **Shared Demo Todos in a fixed order**: rejected because one failed test breaks the tests after it.
- Invariant 5: the app's code in `frontend/src/` doesn't change for the tests. The tests find elements by role, label and text.

## Testing acceptance criteria

### Any unknown URL shows "Page not found", with a link back to the list

- [x] **Unknown URL**: given the user opens `/no-such-page`; then the page shows "Page not found".
- [x] **Back to the list**: given the Active Todo "Buy milk"; the user opens `/no-such-page` and clicks "Back to your todos"; then the URL is `/`, and the list shows "Buy milk".

## Acceptance criteria

- [x] `pnpm test:e2e` passes, with the earlier tests still green.
- [x] The new spec file is in the structure doc.
- [x] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

Base: 4d31e04f2591e7dd2cb367a80893676ac17e05eb
Review: round 0. Spec found nothing. Standards found S1 (`judgment`): the heading's name repeats in `getByRole` and `toHaveText`. The repeat is deliberate, because `toHaveText` checks the whole text and `getByRole` matches part of a name, so S1 stays as it is. No blocking findings, 0 deferred.
