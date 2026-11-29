# Standards review, ticket 05

S1 | hard | new | - | e2e/tests/theme.spec.ts:19
`page.locator("html")` is a tag selector. e2e/CLAUDE.md Gotchas: "Find elements with `getByRole`, `getByLabel` and `getByText`. A test may go one step up from such an anchor with `.locator("..")`". Ruling 04 allows only `.locator("..")` from an anchor. No ruling covers `locator("html")`. The comment explains the need, but the rule has no exception for it. Either get a ruling or find another check, for example the visible button name only.

S2 | judgment | new | - | e2e/CLAUDE.md:9 (Run path, unchanged line)
The line says `pnpm test:e2e` -> the package's `test:e2e` -> `playwright test`. The diff changes the script to `node run-tests.ts`, so the run path is now stale. The "Where to find" table was updated, but this line was not.

S3 | judgment | new | - | e2e/run-tests.ts:16
`code ?? (signal ? 1 : 0)` is a nested expression with a ternary inside `??`. The project says "a named variable over a nested expression". Use an `if (code === null)` branch.

Checked, no finding: import order, arrow functions, named exports, the "Review until clean" and docs/structure.md updates, ruling 05 (screenshot and video).
