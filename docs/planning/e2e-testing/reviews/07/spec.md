# Spec review: ticket 07 (Tests for the NotFound Page)

Commit: af0ad18. Files: `e2e/tests/not-found.spec.ts` (new), `docs/structure.md`.

## Result

No findings.

## What I checked

- **Unknown URL** ("given the user opens `/no-such-page`; then the page shows "Page not found""): `e2e/tests/not-found.spec.ts:4-8` opens `/no-such-page` and checks the heading "Page not found" with a literal value. The heading text comes from `frontend/src/pages/NotFound/NotFound.tsx:13`. Met.
- **Back to the list** ("given the Active Todo "Buy milk"; the user opens `/no-such-page` and clicks "Back to your todos"; then the URL is `/`, and the list shows "Buy milk""): `e2e/tests/not-found.spec.ts:10-18` creates "Buy milk" through the API fixture. `createTodo` defaults to Active (`e2e/fixtures.ts:30`). The test clicks the link by role and name, then checks `toHaveURL("/")` (resolved against `baseURL`) and the checkbox named "Buy milk" (`TodoRow.tsx:24` sets `aria-label={title}`). Both checks use literal values. Met.
- **Seam:** the tests use Seam 1, the browser at the configured `baseURL`. The Given goes through the API fixture, and the Then is checked on the page. The tests import from `../fixtures.ts`. No seam drift.
- **Selectors:** the tests use `getByRole` only. No CSS or test IDs, so the tests follow the SPEC "Selectors" section and rulings 04 and 05.
- **Invariant 5:** the diff does not change anything in `frontend/src/`.
- **Structure doc:** `docs/structure.md` lists `not-found.spec.ts` in alphabetical order. Met.
- **Tautological tests:** none. The expected values are literal strings from the ticket.
- **Scope creep:** none. The spec's "also checked" deeper path (`/todos/123`) is correctly left out.
- The runtime criteria (`pnpm test:e2e`, lint, build, dev) can't be checked by reading the code. They are outside this review.
