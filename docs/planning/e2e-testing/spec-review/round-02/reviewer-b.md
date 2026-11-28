# Spec review: reviewer b

## Paraphrase

I would add a workspace package `e2e/` with Playwright (Chromium, headless, one worker). The Playwright `webServer` runs `pnpm db:reset && pnpm dev` with `TODOS_TABLE=tdl-e2e-todos`. `reuseExistingServer` is false. It waits for `http://localhost:9000/api/todos` for up to 60 seconds. A fixture deletes every Todo through the API before each test, and creates Todos through the API. Seven spec files cover rules 1 to 16 through role, label and text locators. The API dev server gets a fixed port 3000: the `PORT` check goes, and so does its entry in `.env.example`. The docs change to match. I would add the `.gitignore` entries, the README row, the local-development section, `e2e/CLAUDE.md`, and the CLAUDE.md rule for `env -u`. Rules 17 and 18 and the port check after a run are manual checks.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1 | New Todo goes on top | The list shows "Walk the dog" first, then "Buy milk". Both are unchecked. The input is empty. |
| 1 | Spaces around the title | One Todo, titled "Call mom", Active. The input is empty. |
| 2 | Spaces only | No Todo is created. The list shows "Nothing to do. Add a todo above." The spec doesn't say what the input holds afterwards. |
| 3 | Title of 500 characters | A Todo with the 500-letter title is on the list. The input is empty. No pop-up. |
| 3 | Title of 501 characters | The pop-up "A todo's title must be 1 to 500 characters." shows. The input keeps the 501 letters. The list stays empty. |
| 4 | Complete, then reload | "Buy milk" is checked and struck through, before and after the reload. The footer says "0 items left". |
| 4 | Back to Active | "Buy milk" is unchecked and not struck through. |
| 5 | Delete after the dialog | The dialog "Delete todo?" opens, then closes. Only "Walk the dog" remains. |
| 5 | Cancel the delete | The dialog closes. "Buy milk" remains. |
| 6 | Clear two Completed | The dialog says "2 completed todos will be deleted." After Delete only "Call mom" remains. |
| 6 | Clear one Completed | The dialog "Delete completed todos?" shows "1 completed todo will be deleted." The Todo is still there. |
| 6 | Nothing to clear | No dialog opens. "Buy milk" is unchanged. |
| 7 | Each filter | Active shows only "Buy milk" and Active is pressed. Completed shows only "Walk the dog" and Completed is pressed. All shows both and All is pressed. |
| 8 | Empty list | "Nothing to do. Add a todo above." |
| 8 | Empty Active filter | "No active todos." |
| 8 | Empty Completed filter | "No completed todos." |
| 9 | Count of one | "1 item left" |
| 9 | Count of two | "2 items left" |
| 10 | Phone width | The footer shows no filters. The card under the list shows them. After Completed is clicked, it is pressed and only "Walk the dog" shows. |
| 10 | Desktop width | The footer shows the filters. No filter card shows under the list. |
| 11 | Starts in the OS's dark scheme | The toggle's label is "Switch to light theme". |
| 11 | Switch, then reload | After the click the label is "Switch to light theme". After the reload it is still that label. |
| 12 | Changed in another tab | In tab B, the pop-up "This todo changed in another tab or window. The list now shows its latest state." shows. "Buy milk" shows as Completed. |
| 13 | Deleted in another tab | In tab B, the pop-up "This todo no longer exists. The list now shows your current todos." shows. "Buy milk" leaves the list. |
| 14 | Server error on a change | The pop-up "Could not save your change." shows. "Buy milk" stays Active. |
| 14 | Network failure on a create | The pop-up "Could not save your change." shows. The input keeps "Walk the dog". |
| 15 | List fails to load | The alert "Could not load your todos." shows. The list and footer are absent, and no empty message shows. |
| 16 | Unknown URL | "Page not found" and the link "Back to your todos". |
| 16 | Back to the list | The URL is `/`, and "Buy milk" shows. |

## Findings

### F1 - Blocker - The e2e run can reach the AWS dev table through `DATABASE` from `.env`

- **Where:** Implementation Decisions, "A separate local table"; Invariant 2.
- **Problem:** The `webServer` env sets only `TODOS_TABLE`. The dev server and `db:reset` read `DATABASE` from the root `.env` (`node --env-file=../.env`). The spec doesn't say that the e2e env also sets `DATABASE=local`. A developer whose `.env` says `DATABASE=dev` would run the e2e tests against AWS. Invariant 2 says that must never happen. The reset's behavior with `DATABASE=dev` is also unstated.
- **Why it matters:** One builder sets `DATABASE=local` in the `webServer` env. Another doesn't. The second one ships a run that can write to AWS.

### F2 - Major - A missing root `.env` is not covered

- **Where:** Implementation Decisions, "The e2e run starts its own `pnpm dev`"; "A server that never answers ends the run after 60 seconds".
- **Problem:** Both `db:reset` and `dev:server` use `node --env-file=../.env`. Without that file they fail. The spec doesn't say whether the e2e run requires `.env` (and `DATABASE`/`POWERTOOLS_DEV`), or whether the `webServer` env supplies everything. Nor does it say what the user sees.
- **Why it matters:** Builders would differ on which variables the e2e config sets itself, and on what a fresh clone sees.

### F3 - Major - The result of "Spaces only" on the input is undefined

- **Where:** Rule 2, scenario "Spaces only".
- **Problem:** The rule says "creates nothing". It doesn't say whether the input keeps the spaces or clears. It also doesn't say whether a pop-up shows. The Then column is empty, and no value can be predicted.
- **Why it matters:** The test would assert different input values and pop-up behavior depending on the builder's guess.

### F4 - Major - The empty Then columns leave exact observables open

- **Where:** All scenario tables.
- **Problem:** Several Thens depend on unstated details. Examples: whether the Clear one Completed scenario ends with the dialog open or closed. What the failed-load page shows besides the alert (no list, no footer, and the input stays). Whether the 500-character title is also visible in full. How "struck through" is observed with only role, label and text locators.
- **Why it matters:** Two builders would assert different things, and the "struck through" check might need a CSS class that Builder's Discretion forbids.

### F5 - Major - The `page.route` targets are not named

- **Where:** Rule 14 and the scenarios "Server error on a change", "Network failure on a create" and "List fails to load".
- **Problem:** The spec doesn't say which URL and method each route intercepts. The change request is a PATCH or PUT, and the app's mutation also refetches the list. If the list refetch is also aborted or answers 500, the page shows more than one error. The spec doesn't say whether the failure applies only to the first request.
- **Why it matters:** Builders may shape the failures differently, so the list and the pop-ups differ.

### F6 - Major - Fixed-port change leaves `PORT` handling and the nodemon watch unclear

- **Where:** "The API's port 3000 becomes fixed in code".
- **Problem:** The spec says a `PORT` line in `.env` does nothing. It doesn't say whether `.env.example` and the first comment ("The port the dev server listens on") are removed in full. It doesn't say whether the startup line stays a template literal or a constant.
- **Why it matters:** The docs and `.env.example` could differ between builders. The effect is small, but the startup output check (invariant 6) depends on it.
