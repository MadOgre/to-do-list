# Round 4 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Prior art**: Is this the right code to copy for each new part, and the right code to leave out?

The repo has no e2e tests, so the e2e tests are the first of their kind. These are the closest parts:

| New part | Closest existing code | What to copy | What not to copy |
| --- | --- | --- | --- |
| `e2e/package.json` | `api/package.json`, `frontend/package.json` | the name form `@to-do-list/<name>`, `"private": true`, `"type": "module"`, the `lint` and `typecheck` scripts, `catalog:` for `eslint`, `typescript`, `typescript-eslint`, `globals` and `@types/node` | the packages' own libraries and the `test` script name (round 2, Q2) |
| `e2e/tsconfig.json` | `api/tsconfig.json` | `extends: "../tsconfig.base.json"`, Node types, an `include` list of the e2e folders and `playwright.config.ts` | the API's `src` and `dev` folders |
| `e2e/eslint.config.js` | `api/eslint.config.js` | `baseConfig`, the type-aware rules of `typescript-eslint`, Node globals, the plain-JS exception | nothing to leave out |
| The test files | `frontend/tests/components/TodoRow.test.tsx` | queries by role and accessible name (`getByRole("checkbox", { name: "Buy milk" })`), test names that say the user's goal in plain English, one blank line between the set-up, the action and the check | `vi.fn()` mocks, the `render` helper, the jsdom set-up and the `matchMedia` stand-in |
| The set-up of each test's Todos | `api/dev/seeds/todos.ts` | nothing: each test names its own Todos (round 3, Q2) | the fixed IDs and the Demo Todos' titles |

➡️ Yes, copy and leave out as the table says.

**Answer:**
as recommended

---

❓ **Q2** - **Rules**: These are the behaviors that the e2e tests prove. Is each rule right, and is any rule missing?

Two kinds of failure can't come from the real API on demand: a server error (500) and a network failure. Only for these two, the tests make the browser's request fail with Playwright's `page.route`. Every other test uses the real API.

**Creating Todos**

1. Enter in "Create a new todo" adds the trimmed title at the top of the list, as an Active Todo, and clears the input. Why: this is the only way to add a Todo.
2. A blank title, or a title of spaces only, creates nothing. Why: an empty Todo is useless (`NewTodoInput.tsx`, `handleKeyDown`).
3. A title over 500 characters shows the pop-up "A todo's title must be 1 to 500 characters.", and the input keeps the text. Why: the API checks the length (`common/src/todos.ts`, `max(500)`), and the user can fix the text.

**Completing and deleting**

4. The round check marks a Todo Completed, with the title struck through. A second click makes the Todo Active again. A reload keeps the state. Why: the state lives in the API, not in the page.
5. The ✕ opens "Delete todo?". Delete removes the Todo. Cancel keeps it. Why: a deletion can't be undone.
6. Clear Completed opens "Delete completed todos?", with the number of Completed Todos. Delete removes every Completed Todo and keeps the Active ones. With no Completed Todo, no dialog opens. Why: the same, for many Todos at once.

**Seeing the list**

7. All, Active and Completed show the matching Todos, and the selected filter is pressed. Why: the filters are the only way to narrow the list.
8. An empty list says "Nothing to do. Add a todo above." An empty filter says "No active todos." or "No completed todos." Why: the user knows that the list isn't broken.
9. The footer counts the Active Todos: "1 item left" for one, "N items left" for any other number. Why: the user sees what is left at a glance.
10. Below the `sm` breakpoint, the filters show in a card of their own, under the list, and work there. Why: the footer has no room for them on a phone (`Home.tsx`, `hiddenFrom="sm"`).

**The theme**

11. The app starts in the OS's color scheme. The toggle switches it, and a reload keeps the choice. Why: the design has both schemes, and the user's choice should last.

**Changes from another tab**

12. A change to a Todo that another tab changed first shows "This todo changed in another tab or window. The list now shows its latest state.", and the list shows the latest state. Why: the Version stops two tabs from overwriting each other (409 `version_conflict`).
13. A change to a Todo that another tab deleted shows "This todo no longer exists. The list now shows your current todos.", and the Todo leaves the list. Why: the same, for a deleted Todo (404 `not_found`).

**Failures**

14. A change that fails with a server error or a network failure shows the pop-up "Could not save your change." Why: every failed change must tell the user (`query-client.ts`).
15. A list that fails to load shows "Could not load your todos." Why: the user knows that the empty page isn't an empty list.

**Unknown addresses**

16. Any unknown URL shows "Page not found". "Back to your todos" leads to the list. Why: a wrong link still leads back to the app.

**The run itself**

17. The run leaves the developer's local `tdl-dev-todos` table unchanged. Why: round 1, Q2.
18. If the developer's `pnpm dev` runs, `pnpm test:e2e` fails at once, with a message to stop it. Why: round 3, Q1.

Left out on purpose, because a test would check little: the ✕ that shows only on hover (a look, not a behavior), the favicon and the tab's title, the hidden Restore Demo Todos link (`frontend/tests/pages/Home.test.tsx` covers it), and the filter going back to All on reload.

➡️ Yes, these rules are right and complete.

**Answer:**
yes

---
