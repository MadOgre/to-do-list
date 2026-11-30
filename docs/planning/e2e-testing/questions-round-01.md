# Round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Outcome**: Which sentence says what is true when this feature ships?

The recommendation below comes from your request in `INTENT.md`. "All of the front-end work" means the two Pages that `frontend/src/routes.tsx` mounts: Home at `/` and NotFound for any other URL.

➡️ From the repo root, `pnpm test:e2e` runs Playwright tests in a real browser against the real frontend, the real API and DynamoDB Local. The tests prove that every behavior a user can see on the Home Page and the NotFound Page works from end to end.

**Answer:**
yes

---

❓ **Q2** - **Smallest useful version**: What is the least that delivers that outcome?

These are the user-visible behaviors that the code has today:

- Create Todo: Enter in the "Create a new todo" input. A blank title creates nothing. The input clears after the create works (`NewTodoInput.tsx`).
- Set Todo Completed and back to Active, with the round check (`TodoRow.tsx`).
- Delete Todo, after the "Delete todo?" dialog, which also has Cancel (`Home.tsx`, `confirmDelete`).
- Clear Completed Todos, after the "Delete completed todos?" dialog. With no Completed Todo, no dialog opens (`Home.tsx`, `confirmClearCompleted`).
- The All, Active and Completed filters, and the three empty messages (`Home.tsx`, `getEmptyMessage`).
- The "items left" count, with "1 item left" for one (`TodoFooter.tsx`).
- The theme toggle, and the choice that a reload keeps (`ThemeToggle.tsx`, Mantine's `localStorage` color scheme manager).
- Below the `sm` breakpoint, the filters move to a card of their own (`Home.tsx`, `hiddenFrom="sm"`).
- A failed change shows a red pop-up message (`query-client.ts`, `error-text.ts`). A failed read shows "Could not load your todos." (`Home.tsx`).
- The NotFound Page, with its "Back to your todos" link (`NotFound.tsx`).

➡️ One root script, `pnpm test:e2e`. The script runs headless Chromium against a freshly reset local database. The tests cover each behavior in the list once, with one test for each user goal, not one test for each line of the list. A later round settles the exact scenarios.

**Answer:**
Mostly correct. As far as the local database being freshly reset, I think it would be nice to have a separate owner so that the tables don't clash. That way, whatever was stored in local can still be stored in local. 

---

❓ **Q3** - **Out of scope**: What will this feature not do, even though someone could expect it?

➡️ These stay out:

- Tests of the API on its own. The API has its own unit tests in `api/tests/`.
- Screenshot comparisons of the design (visual regression). The fonts and the pixels differ between machines, so such tests fail for no real reason.
- Runs in Firefox and WebKit. Your rules say to test in more than one browser only where a browser issue is expected.
- A CI pipeline. The repo has no `.github/` folder and no other CI today.
- Runs against the deployed dev environment in AWS.
- Automated accessibility audits, such as axe. These add a dependency and a new kind of test.
- Changes to the unit tests in `frontend/tests/`.

**Answer:**
yes

---

❓ **Q4** - **Invariants**: Which existing behavior must this feature not change?

➡️ This list:

1. `pnpm test` runs only the unit tests, with no browser and no AWS (root `package.json`, `README.md` "Scripts"). The e2e tests stay out of `pnpm test`.
2. The e2e tests never read or write the AWS dev table. They use only DynamoDB Local (`api/dev/server.ts`, the `DATABASE` check, and `api/dev/reset-local-db.ts`).
3. The fixed ports stay as they are: the frontend on 9000, the API on 3000 and DynamoDB Local on 8000 (`frontend/vite.config.ts`, `.env.example`, `api/package.json` `dev:db`).
4. The Seed keeps its six Demo Todos, with the same IDs and titles (`api/dev/seeds/todos.ts`).
5. The app's code in `frontend/src/` doesn't change for the tests. The tests find elements by role and label, as the unit tests do (for example `TodoRow.test.tsx`). The labels exist already: "Create a new todo", the Todo's title on its check, "Delete" followed by the Todo's title in quotes (`TodoRow.tsx`), and "Switch to dark theme".
6. `pnpm dev` works as it does today, with the same three servers and the same output.

**Answer:**
yes

---

❓ **Q5** - **Extra rounds**: Which extra rounds will run?

- **Scenarios round: runs.** The exact list of tests is the heart of this feature. Without the round, the builder alone decides which behaviors get a test and which edge cases matter. Examples: the two-tab version conflict, a title of 500 characters, the empty states.
- **Prior art question: runs, but short.** The repo has no e2e tests, so the e2e tests are the first of their kind. The unit tests in `frontend/tests/` are the closest code. The question settles what to copy from them, such as the user-like queries by role, and what not to copy.

➡️ Yes, run both.

**Answer:**
yes

---
