# Standards review, ticket 06

Two judgment findings. No hard findings. Rulings 04 and 05 don't touch these.

## S1 (judgment, new)
`e2e/tests/privacy-policy.spec.ts:3`, hunk "expectShortPolicy".
The helper types its parameter with `import("@playwright/test").Page`.
Rule, CODING_STANDARDS.md section 9: "Import `test` and `expect` from `e2e/fixtures.ts`, never from `@playwright/test`."
The rule names `test` and `expect`, and this import is type-only, so it isn't a hard violation. It is still an inline import type that goes around the stated source and the import-order rules.
Fix: re-export `Page` from `fixtures.ts`, or add a normal `import type { Page } from "@playwright/test"` if the developer allows it.

## S2 (judgment, new)
`frontend/src/pages/PrivacyPolicy/PrivacyPolicy.module.scss:41-49`, hunk ".updated".
The rule, CODING_STANDARDS.md section 6: "The styles use Mantine's CSS variables". The diff hard-codes two `hsl(...)` colors.
The comment gives a reason: 4.5:1 contrast. That reason makes the choice defensible, so it is a judgment call. Consider a Mantine variable that reaches 4.5:1, or record the colors in the theme if the Home Page needs them too.

## Checked, no finding
- Imports are in order, and the barrel exports are in order.
- Components use `FC` and `<Name>Props`, with named exports.
- The Page has its own folder and SCSS module.
- Comments explain why.
- American spelling and straight quotes (`&apos;` in JSX is fine).
- `CardFooter` is used by two Pages, so it is not speculative.
- The e2e tests use role, text and label locators only, and have one top-level `test.describe`.
