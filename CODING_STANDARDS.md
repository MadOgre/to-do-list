# Coding standards

These are the rules for all code in this repo: `api/`, `common/`, `e2e/`, `frontend/` and `infra/`. They apply when you write code, and when you review it. Lint enforces some of them (`eslint.config.base.js`, which each package's `eslint.config.js` starts from). Review checks the rest.

The rules that are not about code stay in other files: the workflow, the checks before a commit and the AWS rules are in `CLAUDE.md`. The project's terms are in `GLOSSARY.md`, and the design decisions are in `docs/adr/`.

## 1. The first principle: code that people can read and maintain

Write code for the next person who reads it. That person has never seen the code, and must understand it and change it safely. Every other rule in this file serves this principle.

- **Readable over clever.** Write the plainest code that does the job, so a reader understands it at first glance. Prefer:
  - an `if` to a dense one-liner,
  - a named variable to a nested expression,
  - a plain comparison or a loop to a `reduce` or a chained ternary,
  - the obvious language feature to a trick.
- **Think again about each clever structure.** If a structure could be called clever, look for a simpler one that does the same job. Keep the clever structure only when the simpler one is really worse, and then give the reason in a comment.
- **No kludges.** Don't patch around a problem with a hack. Find the cause, and fix it in the way that the code's design intends.
- **Documented features only.** Use only the documented behavior of a library or a tool. Don't depend on its internals, private APIs or undocumented side effects. Write code that a developer could reasonably arrive at from the library's documentation and from common code on the internet. If a task seems to need an undocumented feature, stop and ask the developer.
- **Names say what a thing is or does.** If you can't find an honest name, the design is probably not clear yet.
- **One name for one thing.** Use the terms in `GLOSSARY.md`, through every layer.

## 2. Comments

A comment must earn its space. Write one only when a reader who has never seen the code needs it.

- **Explain why, not what.** A comment explains why the code does something, when the code can't show it: a constraint, a workaround, a trade-off, an order that matters, a decision with a reason.
- **Never write a comment that says what the code does.** If the code shows it, a comment that repeats it wastes space. *Example:* don't write `// Import the router` above an import.
- **Don't explain the obvious.** Leave out comments about plain language features, and about steps that a good name already explains.
- **Make the code clear first.** If code needs a comment to say what it does, rename or restructure the code first. Add a comment only when the code is still not clear after that.
- **Keep comments short and plain.** "Readable over clever" applies to the code. Comments must also be readable, but first their presence must be justified.
- **Keep comments true.** When you change the code, change or remove the comments about it.
- **Config files too.** These rules also apply to comments in config files, such as `.env.example`. A comment on an option says what each value means in one short line, not the reasoning behind the option.

## 3. Evaluating code

When you write or review code for correctness and design, use the principles of these two books. Each principle is a judgment call, not a hard rule. A written rule in this file wins over a principle that it disagrees with.

### The Pragmatic Programmer (Hunt and Thomas)

- **ETC: Easier To Change.** Good design is easier to change. When you choose between two designs, choose the one that makes the next change easier.
- **DRY: Don't Repeat Yourself.** Each piece of knowledge has one source in the system. DRY is about knowledge, not about text: two pieces of code that look alike but change for different reasons are not duplicates.
- **Orthogonality.** Keep unrelated things independent. A change in one module must not force a change in an unrelated module.
- **Decoupling.** Don't reach through objects to get at other objects (the Law of Demeter). Tell an object what to do; don't ask for its data and decide for it ("Tell, Don't Ask"). Avoid global data.
- **Design by contract.** Know what each function expects, what it guarantees and what stays true. Check the inputs at the boundary of the system.
- **Crash early.** When something impossible happens, stop with a clear error. Don't continue with bad data. ("Dead programs tell no lies.")
- **Don't program by coincidence.** Know why the code works. Don't depend on behavior that only happens to work, or on an assumption that you didn't check.
- **Finish what you start.** The code that gets a resource (a connection, a timer, a listener) also releases it.
- **Don't live with broken windows.** Fix bad code, bad names and wrong comments when you find them, or record them. Small decay invites more decay.
- **Old code is no precedent.** Never copy a pattern that breaks a rule in this file, even when older code uses it. Fix the older code too, or record it.
- **Reversibility.** No decision is final. Keep the code that depends on a vendor or a tool in one place, so that you can replace it.
- **Test your software, or your users will.** A change is not done until a test shows that it works.

### Refactoring (Fowler)

- **Refactoring changes the structure, not the behavior.** A refactoring makes code easier to understand and cheaper to change, and keeps what it does.
- **Wear one hat at a time.** Either add behavior or refactor, never both at the same time. Keep refactoring and behavior changes in separate commits when you can.
- **Take small steps, with tests.** Make each change small, and run the tests after each step. Refactor only code that self-checking tests cover.
- **Make the change easy, then make the easy change.** Before you add a feature or fix a bug, refactor the code so that the change becomes simple.
- **The rule of three.** The first time, just write the code. The second time, notice the duplication. The third time, refactor.
- **Code smells** show where to refactor. The main smells:
  - **Mysterious Name:** the name doesn't say what it does or holds.
  - **Duplicated Code:** the same logic in more than one place.
  - **Long Function** and **Long Parameter List:** too much to hold in your head at one time.
  - **Global Data** and **Mutable Data:** a change in one place breaks code far away.
  - **Divergent Change:** one module changes for several unrelated reasons.
  - **Shotgun Surgery:** one logical change forces edits in many places.
  - **Feature Envy:** a function uses another module's data more than its own.
  - **Data Clumps:** the same few values always travel together.
  - **Primitive Obsession:** a string or a number stands in for a domain concept.
  - **Repeated Switches:** the same branch on the same type in several places.
  - **Speculative Generality:** abstraction for a need that doesn't exist yet.
  - **Message Chains:** a long `a.b().c().d()` that the caller shouldn't depend on.
  - **Middle Man:** a module that mostly passes calls on.
  - **Refused Bequest:** a subtype ignores most of what it inherits.
  - **Comments as deodorant:** a comment that explains code that should be clearer. Refactor the code instead (see section 2).
- **The fix must be simpler than the smell.** If the textbook refactoring is harder to follow than the code that it replaces, keep the code.

## 4. Text in code

- **American English** in identifiers, comments, docs and messages: "color", "behavior", "normalize". Keep British spellings only in quotes, in external names and APIs, and in text that the developer wrote.
- **Straight quotes only** (`"` and `'`) in code, comments and Markdown. Use typographic quotes (`“ ” ‘ ’`) in user-visible app text only when the developer asks for them. Where existing code or user-visible text has typographic quotes, keep them as they are.

## 5. TypeScript and JavaScript

### What lint enforces

Lint enforces these rules, so review doesn't check them:

- Double quotes for strings. Keep single quotes where they belong: apostrophes, shell quoting, and selectors inside a double-quoted string.
- Trailing commas, semicolons and a 2-space indent.
- A space inside object braces (`{ id, title }`), and a space after `async` (`async (id) =>`).
- Object destructuring.
- Arrow functions wherever possible: `export const name = () => …`, arrow callbacks and concise bodies.
- Named exports only. Default exports only in tool config files, because the tools require them.
- The import and export order in "Imports" below, and the blank line after the last import.

### Imports

Put imports in up to four sections, in this order. Put one blank line between sections, and leave out empty sections. Put one blank line after the last import.

1. Packages from outside the repo: `"react"`, `"@mantine/core"`, `"axios"`, `"node:url"`.
2. The workspace packages: `"@to-do-list/common"`.
3. The frontend's `@/` alias for `frontend/src/`.
4. Relative files: `"./…"` and `"../…"`.

- Within a section, sort the imports by their module path, alphabetically. Lowercase both paths, then compare them character by character, so `"eslint-plugin-x"` comes before `"eslint/config"`.
- Sort the names inside braces the same way, and ignore any `type` keyword: `import { alpha, beta, type Gamma } from "lib";`.
- Re-exports (`export … from`, as in barrels) follow the same order.
- An `import type` from a module goes right after the value import from the same module. Lint doesn't check this rule, so review checks it.
- Side-effect imports (`import "./styles.css";`) follow the same rules: `"./styles.css"` sorts into the relative section. When their order matters, add a comment that says why, as `frontend/src/main.tsx` does for loading Mantine's styles before ours.

### Types

- **`interface` for an object shape.** Write a hand-written object shape as an `interface`. Use `type` for everything else: unions, function types, and the types that come from `z.infer`.
- **No generics without a reason.** Add a generic type parameter only when it links or constrains types that callers rely on. If a type is erased downstream, or only inferred from the argument and never checked, use `unknown` or a concrete type.

### File names (a guideline)

Name files and folders in kebab-case: `todos-repository.ts`, `api-hooks/`, `local-development.md`. The usual exceptions:

- A React component's folder and files are PascalCase, after the component: `TodoRow/TodoRow.tsx`.
- The docs that tools and skills look for by name are uppercase: `README.md`, `CLAUDE.md`, `GLOSSARY.md`, `INTENT.md`, `SPEC.md`, `CODING_STANDARDS.md`.
- A tool's config keeps the name that the tool looks for: `vite.config.ts`, `tsconfig.app.json`.
- A Sass partial starts with `_`: `_mantine.scss`.
- The grilling rounds of earlier features keep their old names, `round_<N>_questions.md`.

Another exception is fine when a tool, a library or a clear reason needs it. Say why in the commit message.

### Environment variables

- The frontend's variables go in `frontend/.env` (committed, with safe defaults), and are typed in `frontend/src/vite-env.d.ts`. Override them in the gitignored `frontend/.env.local`.
- The API's variables go in `.env.example` at the repo root, with a comment and a placeholder. Each developer's own values go in the gitignored `.env` next to it.

## 6. The frontend (`frontend/`)

- **Components are typed with `FC`.** Use `FC` for components without props, and `FC<ComponentNameProps>` for components with props. Import `FC` as a type-only import. The one exception: generic components annotate their props parameter instead.
- **Props interfaces are named `<ComponentName>Props`,** never a bare `Props`. Barrels re-export with `export *`, so bare names would collide.
- **Barrels:** each area of `frontend/src/` has an `index.ts` barrel, except `styles`. Page and component folders don't get their own barrels.
- **Lazy-loaded Pages:** import a Page that should be lazy-loaded from its own file (`@/pages/Home/Home`), never through the `@/pages` barrel. Otherwise the Page stays in the main bundle.
- **Pages** live one per folder under `frontend/src/pages/`, with their SCSS module next to them.
- **Shared types** go in `frontend/src/types/`, one file per type, with the types derived from it in the same file.
- **Mantine and SCSS** (ADR-0001):
  - UI components come from `@mantine/core`, imported directly.
  - Custom styles go in the Page's or component's SCSS module, imported as `classes` (`import classes from "./Home.module.scss";`), as Mantine's docs do.
  - The styles use Mantine's CSS variables and the `mantine` helpers that Vite injects into every SCSS file.
  - Mantine's docs examples use the syntax of `postcss-preset-mantine`. Translate them to the Sass form: `mantine.rem(…)`, `@include mantine.<mixin>`, `mantine.$mantine-breakpoint-*`. For `light-dark()`, use `@include mantine.light` and `@include mantine.dark`.
- **Errors of changes are shown in one place:** the `MutationCache` in `frontend/src/query-client.ts`. API Hooks and Pages don't show errors of changes. The text for each error code is in `frontend/src/api/error-text.ts`.
- **Tests:**
  - Render a component with `render` from `frontend/tests/test-utils/render.tsx`, never Testing Library's own `render`, because Mantine's components need the provider.
  - Import Vitest's functions (`describe`, `it`, `expect`, `vi`). They aren't global.

## 7. The API (`api/`)

`docs/adding-and-removing-resources.md` gives every place that a resource touches, with code templates. Follow its patterns. The main rules:

- **One route handler per file,** in `api/src/resources/<resource>/route-handlers/`, named after the route handler. `api/routes.json` is the one list of routes.
- **The repository is the only file that touches its table.**
- **Each route handler checks its own ID.** The router doesn't.
- **Outcome codes:** reuse the codes that fit. Add a new code only for an ending that no existing code describes. A success code goes in `api/src/route-handler-tools/outcome-codes.ts`. An error code goes in `common/src/error-body.ts`, because the frontend reads it too.
- **Unit tests** replace the repository with `vi.mock` and build their events with `makeEvent` from `api/tests/fixtures/events.ts`, so no unit test reaches DynamoDB. `api/tests/` has the same folders as `api/src/`.
- **Integration tests** (`*.integration.test.ts`, `pnpm test:integration`) run a repository against DynamoDB Local. Each test gets its own empty table from `api/tests/fixtures/integration-database.ts`. Test every rule that the repository gives to DynamoDB, and that one Owner can't reach another Owner's items.

## 8. The shared contract (`common/`)

- Import the package's own files with the `.ts` extension (`./todos.ts`), because Node runs them as they are.
- Use no Node APIs and no browser APIs: both the API and the frontend run this code.

## 9. The end-to-end tests (`e2e/`)

The e2e tests run against the real API and DynamoDB Local (ADR-0003).

- Import `test` and `expect` from `e2e/fixtures.ts`, never from `@playwright/test`. The fixture that empties the table runs only through that `test`.
- Find elements with `getByRole`, `getByLabel` and `getByText`. A test may go one step up from such an anchor with `.locator("..")`, to reach an area that has no role or label, such as the footer. Use no other CSS classes and no test IDs.
  - The one exception: the theme test reads `data-mantine-color-scheme` on the `html` element, because the page's color scheme has no role, label or text.
- Don't change the app's code in `frontend/src/` for the tests.
- Put one `test.describe` in each file: `e2e/tests/<group>.spec.ts`.

## 10. Terraform (`infra/`)

- `terraform fmt` sets the format.
- A new resource's table goes in `infra/modules/app/dynamodb.tf`, and its table name starts with `local.prefix`.
- A table's policy names only the actions that its routes use.
