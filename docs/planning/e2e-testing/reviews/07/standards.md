# Standards review, ticket 07

Scope: `e2e/tests/not-found.spec.ts` (new) and two added lines in `docs/structure.md`.

No hard findings. Both files follow the e2e rules: `test` and `expect` come from `../fixtures.ts`, selectors use only `getByRole`, one `test.describe` per file, double quotes, named imports, and the `structure.md` entry is added.

## S1 (judgment, new, no severity class)

`e2e/tests/not-found.spec.ts:7`: `page.getByRole("heading", { name: "Page not found" })` followed by `.toHaveText("Page not found")`.

Smell: Clever Code, or Duplicated Code. The text appears twice on one line. The role query already matches the name (as a substring), so `toHaveText` adds only an exact-text check. A reader must work out why both are there. Plainer: assert `toBeVisible()` on the role query, or name the heading in a variable. A low-value finding. Leaving it is acceptable if the exact-text check is intended.

## Checked, no finding

- `\"` escapes inside a double-quoted string: allowed, since the double-quote rule has no exception that applies and lint accepts it.
- The `structure.md` lines match the neighboring entries' format.
