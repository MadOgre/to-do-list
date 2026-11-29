# Standards review, ticket 06

No hard findings. Checked: the selector rule in e2e/CLAUDE.md (only getByRole/getByLabel/getByText are used), imports from ../fixtures.ts, double quotes, arrow functions, kebab-case file names, the docs/structure.md update, and ADR 0003 (page.route only intercepts the browser's requests, and the real API still sets up Todos). The typographic quotes in `Delete “Buy milk”` copy the app's own label, which the global rule allows.

## S1 (judgment, new): Duplicated Code

`e2e/tests/stale-changes.spec.ts:4-14` and `:28-36`. Both tests repeat the same setup: create "Buy milk", open tab B, load both tabs, and get tabBCheck. A small helper or a `beforeEach` would remove the repeat. With only two tests, the repeat is readable, so leaving it is also fine.

## S2 (judgment, new): Mysterious Name (magic number)

`e2e/tests/failures.spec.ts:43`. `timeout: 15_000` is tied to the app's retry delays (1, 2 and 4 seconds). The comment explains it, and the value would break silently if the retry setting changed. Low priority.
