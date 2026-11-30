# Standards review, ticket 04

## S1 (hard, new): `.locator("..")` breaks the locator rule
- `e2e/tests/see-the-list.spec.ts:70` and `:93` (the phone and desktop tests), both `const footer = page.getByText("1 item left").locator("..")`.
- Rule, e2e/CLAUDE.md Gotchas: "Find elements with `getByRole`, `getByLabel` and `getByText` only."
- `.locator("..")` is a CSS/XPath parent step. Provenance: new. Severity: none.
- No ruling covers it. If the footer needs scoping, ask the developer for a ruling or find another way.

## S2 (judgment, new): nested `test.describe`
- e2e/CLAUDE.md: "one `test.describe` per file". The file has a top-level describe plus "on a phone" and "on a desktop" describes.
- The nesting is needed for `test.use({ viewport })`. Probably acceptable, but the wording doesn't allow it. Suggest a note in e2e/CLAUDE.md.

## S3 (judgment, new): Duplicated Code
- The `getByRole("button", { name: "X", exact: true })` locators repeat about 12 times, and the "Buy milk" visibility check repeats too.
- Extract a small `filterButton(page, name)` helper, or leave it as is, because the tests read plainly. Lean toward leaving it.
