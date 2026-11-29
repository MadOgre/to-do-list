# Spec review: ticket 05 (tests for the theme)

Result: no findings.

## Scenario tests

- "Starts in the OS's dark scheme": `e2e/tests/theme.spec.ts:4-11` sets `colorScheme: "dark"` with `test.use`. The test checks the literal label "Switch to light theme". Met.
- "Switch, then reload": `e2e/tests/theme.spec.ts:14-31` sets `colorScheme: "light"` and clicks "Switch to dark theme". After the click and after `page.reload()`, the test checks the literal `data-mantine-color-scheme="dark"` and the label "Switch to light theme". Both halves of the Then are checked. Met.
- Seam: seam 1, the page at the `baseURL`. The Givens need no Todos, so the tests make no API set-up calls. No seam drift. No tautological expected values.

## Acceptance criteria

- Ruling 05: `e2e/playwright.config.ts:15-17` sets `screenshot: "only-on-failure"`. The config sets `video` to `"retain-on-failure"` only when `E2E_VIDEO` is set. `e2e/run-tests.ts` turns `--video` into `E2E_VIDEO` and passes the other arguments on. The root script `pnpm --filter @to-do-list/e2e test:e2e` forwards `--video`. `.gitignore` still ignores `e2e/test-results/`. The README row and `docs/local-development.md` name `--video` and `e2e/test-results/`. Met.
- Structure doc: `docs/structure.md` lists `theme.spec.ts` and `run-tests.ts`. Met.
- Invariant 5: the diff doesn't change `frontend/src/`. Met.
- The `pnpm test:e2e` run and the project's checks are run-time checks. This review doesn't verify them.

## Notes (no finding)

- The sentence about `-g` without `--` in `docs/local-development.md:92` is a small addition that the ticket didn't ask for. The new wrapper makes the sentence relevant, so the review doesn't report it as scope creep.
- The `html` attribute check is a locator with no role, label or text. The code comment explains it, and the ticket's "the page is dark" check has no accessible equivalent.
