# Standards review, ticket 02

Few findings. Lint and type-check cover style, imports and quotes. Rulings cover the WebKit switch, the script rename and `install-deps`.

## Judgment

- S1 | new | `e2e/tests/create-todos.spec.ts:3-80` (all five tests). Smell: Duplicated Code. Each test repeats `page.goto("/")` and `page.getByLabel("Create a new todo")`. Each test also repeats the fill and Enter press. A small `addTodo(page, title)` helper or a `beforeEach` that opens the page would remove it. The repeat is short, so leaving it is acceptable.
- S2 | new | `e2e/fixtures.ts:36-47`. Smell: Mysterious Name. `createTodo` is also the automatic fixture that empties the table, so tests that never call it still depend on a fixture with that name. A separate automatic fixture, such as `emptyTable`, would match the name to the job. The comment explains it, so this is minor.
- S3 | new | `e2e/fixtures.ts:29-37`. Possible Clever Code. The curried arrow with a destructured default parameter, `async (title, { completed = false } = {}) =>`, is dense. Plain named parameters inside a block body would read more easily.

No hard findings. Checked: the `catalog:` rule, import order, `interface` for object shapes, named exports (the config default exports are allowed), kebab-case file names, and the ADR 0002 and 0003 consequences. No ADR is contradicted.
