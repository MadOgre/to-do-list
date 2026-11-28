# 05 - Tests for the theme

**Status:** todo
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

- [ ] **Starts in the OS's dark scheme**: given the OS's scheme is dark; then the toggle says "Switch to light theme".
- [ ] **Switch, then reload**: given the OS's scheme is light; the user clicks the toggle, then reloads the page; then after the click and after the reload, the page is dark, and the toggle says "Switch to light theme".

## Acceptance criteria

- [ ] `pnpm test:e2e` passes, with the earlier tests still green.
- [ ] The new spec file is in the structure doc.
- [ ] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

