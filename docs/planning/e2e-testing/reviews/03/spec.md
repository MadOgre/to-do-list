# Spec review: ticket 03 (completing and deleting)

Diff: 5 files, 112 insertions. I judged the diff against ticket 03 and the 03 rulings.

## Findings

None.

## What I checked

- **Ruling 03 (log level):** `e2e/playwright.config.ts:27-28` sets `POWERTOOLS_LOG_LEVEL: "WARN"` in the `webServer` `env`. `.env.example:7-8` has `POWERTOOLS_LOG_LEVEL=INFO` with the comment "Switch it to WARN to hide the INFO lines". The comment is not commented out, as the ruling says. `docs/local-development.md:101` has the Settings row. All three parts are built.
- **Structure doc:** `docs/structure.md:339-340` lists the new spec file.
- **Invariant 5:** the diff does not change `frontend/src/`.
- **Seam:** every test sets up its Given with the `createTodo` fixture through the API, and checks the Then on the page, by role, label and text. No `page.route` mocks. Each test names its own Todos, so the tests do not use Demo Todos.
- **Scenario tests** (`e2e/tests/complete-and-delete-todos.spec.ts`), each against the app's code (`TodoRow.tsx`, `Home.tsx:44-69`):
  - Complete, then reload (62-76): the test checks `toBeChecked` and `line-through` after the click and again after the reload. Met.
  - Back to Active (78-87): the test checks that the check is off and the title has no `line-through`. Met.
  - Delete after the dialog (89-109): the test checks the literal "“Buy milk” will be deleted.". After Delete and after the reload, it checks one checkbox, "Walk the dog". Met.
  - Cancel the delete (111-121): the test checks that the dialog is hidden and "Buy milk" is visible. Met.
  - Clear two Completed (123-139): the test checks the literal "2 completed todos will be deleted.", then that only "Call mom" is left. Met.
  - Clear one Completed (141-149): the test checks the literal "1 completed todo will be deleted.". Met.
  - Nothing to clear (151-161): the test checks that no dialog shows and "Buy milk" stays. Met. One note, not a finding: `toBeHidden()` on a dialog passes at once, so a dialog that opened late would not fail the test. The app returns before it opens the modal (`Home.tsx:56-58`), so the test is correct today.
- **Tautological tests:** none. Every expected value is a literal.
- **Typographic quotes:** the tests copy them exactly from `TodoRow.tsx:36` and `Home.tsx:47`, as the ticket says.
- **Scope creep:** none.

I did not run `pnpm test:e2e` or the project's checks. Those acceptance criteria need a run to confirm.
