# Standards review: ticket 03

No hard findings. One judgment call.

Checked:
- Imports in the new spec: one import from `../fixtures.ts`, not from `@playwright/test`, as `e2e/CLAUDE.md` says.
- One `test.describe` per file.
- Locators: only `getByRole` and `getByText`.
- The typographic quotes in the test strings copy the app's user-visible text. The global rule allows that.
- Ruling 03 (`POWERTOOLS_LOG_LEVEL`) is built as written: `.env.example`, the Settings row in `docs/local-development.md`, and the `webServer` `env`.
- `docs/structure.md` is updated for the new file.
- American spelling, double quotes, and no default exports.

## J1 (judgment, new, no severity class)
`e2e/tests/complete-and-delete-todos.spec.ts:7-20`. Possible Duplicated Code: the checked and line-through assertions appear twice in one test, before and after the reload. The reload makes the repeat deliberate, so a helper is not worth it. Recommend leaving it.
