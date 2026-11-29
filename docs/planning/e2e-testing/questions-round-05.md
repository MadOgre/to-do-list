# Round 5 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

Each table gives the scenarios of one or more rules from round 4, Q2. "Given" is the state that the test creates through the API. "Then" is what the user sees. A line under each table names the cases that I checked and found nothing to decide. In every table, "pop-up" means the red pop-up message from `query-client.ts`.

❓ **Q1** - **Rules 1 to 3: Creating Todos**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| New Todo goes on top | the Active Todo "Buy milk"; the user types `Walk the dog` and presses Enter | the list shows "Walk the dog", then "Buy milk". "Walk the dog" is Active, and the input is empty |
| Spaces around the title | no Todos; the user types `   Call mom   ` and presses Enter | the list shows "Call mom", with no spaces around it |
| Spaces only | no Todos; the user types three spaces and presses Enter | the list still says "Nothing to do. Add a todo above." |
| Title of 500 characters | no Todos; the user enters a title of 500 letters `a` | the list shows the new Todo |
| Title of 501 characters | no Todos; the user enters a title of 501 letters `a` | the pop-up says "A todo's title must be 1 to 500 characters.". The input keeps the 501 letters, and the list still says "Nothing to do. Add a todo above." |

Also checked, nothing to decide: an empty input with Enter (the same code path as spaces only), duplicate titles (the app allows them, and nothing differs), Enter that ends an IME composition (Playwright can't type through an IME in a way that proves anything).

➡️ Yes, all five results are right.

**Answer:**
yes

---

❓ **Q2** - **Rules 4 to 6: Completing and deleting**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Complete, then reload | the Active Todo "Buy milk"; the user clicks its check, then reloads the page | after the click and after the reload, the check is on, and the title is struck through |
| Back to Active | the Completed Todo "Buy milk"; the user clicks its check | the check is off, and the title isn't struck through |
| Delete after the dialog | the Todos "Buy milk" and "Walk the dog"; the user clicks the ✕ of "Buy milk", then Delete | the dialog "Delete todo?" names "Buy milk". After Delete, only "Walk the dog" is left, also after a reload |
| Cancel the delete | the Todo "Buy milk"; the user clicks its ✕, then Cancel | the dialog closes, and "Buy milk" is still in the list |
| Clear two Completed | the Completed Todos "Buy milk" and "Walk the dog", and the Active Todo "Call mom"; the user clicks Clear Completed, then Delete | the dialog says "2 completed todos will be deleted.". After Delete, only "Call mom" is left |
| Clear one Completed | the Completed Todo "Buy milk"; the user clicks Clear Completed | the dialog says "1 completed todo will be deleted." |
| Nothing to clear | the Active Todo "Buy milk"; the user clicks Clear Completed | no dialog opens, and "Buy milk" stays |

Also checked, nothing to decide: a second click on Delete (the dialog closes on the first click), a cancel of Clear Completed (the same Mantine dialog as the delete, which the Cancel scenario covers).

➡️ Yes, all seven results are right.

**Answer:**
yes

---

❓ **Q3** - **Rules 7 to 10: Seeing the list**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Each filter | the Active Todo "Buy milk" and the Completed Todo "Walk the dog"; the user clicks Active, then Completed, then All | Active shows only "Buy milk". Completed shows only "Walk the dog". All shows both. Each time, only the clicked filter is pressed |
| Empty list | no Todos | the list says "Nothing to do. Add a todo above.", and the footer says "0 items left" |
| Empty Active filter | the Completed Todo "Buy milk"; the user clicks Active | the list says "No active todos." |
| Empty Completed filter | the Active Todo "Buy milk"; the user clicks Completed | the list says "No completed todos." |
| Count of one | the Active Todo "Buy milk" and the Completed Todo "Walk the dog" | the footer says "1 item left" |
| Count of two | the Active Todos "Buy milk" and "Call mom", and the Completed Todo "Walk the dog" | the footer says "2 items left" |
| Phone width | a window 375 px wide; the Active Todo "Buy milk" and the Completed Todo "Walk the dog"; the user clicks Completed in the card under the list | the footer shows no filters. The card under the list shows them. After the click, only "Walk the dog" shows |
| Desktop width | a window 1280 px wide | the footer shows the filters, and no filter card shows under the list |

Also checked, nothing to decide: a count that changes after a click (the "Complete, then reload" scenario changes it, and the count is derived from the same list), widths between 375 px and the `sm` breakpoint (one width on each side proves the switch).

➡️ Yes, all eight results are right.

**Answer:**
yes

---

❓ **Q4** - **Rule 11: The theme**: Are these results right?

The test sets the OS's color scheme with Playwright's `colorScheme` option. The toggle's label shows the scheme: "Switch to dark theme" in light, and "Switch to light theme" in dark (`ThemeToggle.tsx`).

| Scenario | Given | Then |
| --- | --- | --- |
| Starts in the OS's dark scheme | the OS's scheme is dark | the toggle says "Switch to light theme" |
| Switch, then reload | the OS's scheme is light; the user clicks the toggle, then reloads the page | after the click and after the reload, the page is dark, and the toggle says "Switch to light theme" |

Also checked, nothing to decide: the background images and colors of each scheme (a look, not a behavior), an OS change while the page is open (Mantine's own code, with no app code around it).

➡️ Yes, both results are right.

**Answer:**
yes

---

❓ **Q5** - **Rules 12 to 15: Other tabs and failures**: Are these results right?

The two-tab scenarios open two pages in one browser. The pop-up texts come from `frontend/src/api/error-text.ts`.

| Scenario | Given | Then |
| --- | --- | --- |
| Changed in another tab | the Active Todo "Buy milk", open in tabs A and B; tab A completes "Buy milk"; then tab B clicks its check | tab B shows the pop-up "This todo changed in another tab or window. The list now shows its latest state.". Tab B shows "Buy milk" as Completed |
| Deleted in another tab | the Active Todo "Buy milk", open in tabs A and B; tab A deletes "Buy milk"; then tab B clicks its check | tab B shows the pop-up "This todo no longer exists. The list now shows your current todos.". "Buy milk" leaves tab B's list |
| Server error on a change | the Active Todo "Buy milk"; the change request answers 500; the user clicks its check | the pop-up says "Could not save your change.". "Buy milk" stays Active |
| Network failure on a create | no Todos; the create request fails with no response; the user types `Walk the dog` and presses Enter | the pop-up says "Could not save your change.", and the input keeps "Walk the dog" |
| List fails to load | the list request answers 500 | the page shows "Could not load your todos." |

Also checked, nothing to decide: a slow API (the app shows no loading state to check), a failed delete and a failed clear (the same `MutationCache` code as the failed change).

➡️ Yes, all five results are right.

**Answer:**
yes

---

❓ **Q6** - **Rule 16: Unknown addresses**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Unknown URL | the user opens `/no-such-page` | the page shows "Page not found" |
| Back to the list | the Active Todo "Buy milk"; the user opens `/no-such-page` and clicks "Back to your todos" | the URL is `/`, and the list shows "Buy milk" |

Also checked, nothing to decide: a deeper path such as `/todos/123` (the same `*` route in `routes.tsx`).

➡️ Yes, both results are right.

**Answer:**
yes

---

❓ **Q7** - **Rules 17 and 18: The run itself**: Should these two rules be checked by hand once, not by a test?

A test can't easily prove these rules. Rule 17 holds through the `webServer` setting with `TODOS_TABLE=tdl-e2e-todos`. Rule 18 holds through `reuseExistingServer: false`. The builder's closing check proves both:

- **Rule 17:** note the Todos that `pnpm dev` shows, stop `pnpm dev`, run `pnpm test:e2e`, start `pnpm dev` again. The same Todos show.
- **Rule 18:** with `pnpm dev` running, run `pnpm test:e2e`. The run stops at once, and names the taken port.

➡️ Yes, check both by hand, as above.

**Answer:**
yes

---

❓ **Q8** - **Builder's discretion**: The builder decides these alone, with the values below. Do you want to set any of them yourself?

- **Files:** one spec file for each group of rules in `e2e/tests/`: `create-todos.spec.ts`, `complete-and-delete.spec.ts`, `todo-list.spec.ts`, `theme.spec.ts`, `stale-changes.spec.ts`, `failures.spec.ts`, `not-found.spec.ts`.
- **Test names:** one `test.describe` for each file. Each `test` names the user's goal in plain English, for example `"creates a Todo at the top of the list"`.
- **The set-up of Todos:** one Playwright fixture in `e2e/fixtures.ts`. Before each test, the fixture deletes every Todo through the API. The fixture gives tests one function that creates a Todo, Active or Completed, through the API.
- **No page objects:** the tests use Playwright's locators directly. A small helper function appears only when the same steps repeat in three or more tests.
- **Selectors:** `getByRole`, `getByLabel` and `getByText` only. No CSS classes and no test IDs (invariant 5).
- **Config:** Chromium only, headless, one worker, no retries, a trace kept only for a failed test, the `list` reporter, and `baseURL` `http://localhost:9000`. The phone-width test sets its own viewport with `test.use`, not with a second Playwright project.
- **Ignored output:** Playwright's `test-results/` and `playwright-report/` folders go in `.gitignore`.
- **Docs:** a row for `pnpm test:e2e` in the README's "Scripts", a "End-to-end tests" section in `docs/local-development.md` (with the one-time Chromium download), the new files in `docs/structure.md`, and an `e2e/CLAUDE.md` routing map, as the other packages have.

Everything else, the builder decides alone.

➡️ Yes, keep all eight values.

**Answer:**
yes

---

❓ **Q9** - **Gap: a server that never answers**: Should the run fail after 60 seconds with Playwright's own timeout error, when the servers don't start?

Facts:

- `webServer` waits until a URL answers. If the URL never answers, Playwright stops the run with a timeout error.
- The servers can fail to start, for example when DynamoDB Local isn't installed. `pnpm dev` then prints Java's `Unable to access jarfile` (`docs/local-development.md`, "Running it").
- The new "End-to-end tests" section in `docs/local-development.md` can point to the first-time setup.

The options:

- A. Playwright's own timeout error, after 60 seconds. The `pnpm dev` output shows the cause above the error.
- B. A custom check before the run that looks for Java and DynamoDB Local, with its own message. This is more code, and repeats the reset's own check (`reset-local-db.ts`, `waitUntilAnswering`).

➡️ A. Playwright's own timeout error, after 60 seconds.

**Answer:**
A

---
