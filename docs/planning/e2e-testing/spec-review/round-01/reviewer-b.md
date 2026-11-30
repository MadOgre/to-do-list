# Spec review: reviewer b

## Paraphrase

I would add a package `e2e/` with Playwright (Chromium, one worker). The root script `pnpm test:e2e` runs it. Playwright's `webServer` starts `pnpm dev` with `TODOS_TABLE=tdl-e2e-todos` and fails if port(s) are taken. Before each test, a fixture deletes all Todos through the API. Tests create Todos through the API and drive the page at `http://localhost:9000`. There are 7 spec files covering rules 1 to 16. The API's dev server gets a fixed port 3000, and `PORT` leaves `.env.example` and the docs. Rules 17 and 18 are checked by hand.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1 | New Todo goes on top | "Walk the dog" is first, "Buy milk" second, both Active; the input is empty |
| 1 | Spaces around the title | One Todo titled "Call mom" (trimmed), Active; the input is empty |
| 2 | Spaces only | No Todo is created; the list shows the empty message. The input content is not stated. |
| 3 | Title of 500 characters | A Todo with that title appears, no pop-up. The spec doesn't say whether the input clears. |
| 3 | Title of 501 characters | Pop-up "A todo's title must be 1 to 500 characters."; the input keeps the text; no Todo in the list |
| 4 | Complete, then reload | After the reload "Buy milk" is checked and struck through; the count reads "0 items left" |
| 4 | Back to Active | "Buy milk" is unchecked and not struck through |
| 5 | Delete after the dialog | The dialog "Delete todo?" shows; after Delete only "Walk the dog" is left |
| 5 | Cancel the delete | The dialog closes; "Buy milk" stays |
| 6 | Clear two Completed | The dialog "Delete completed todos?" with the number 2; after Delete only "Call mom" is left |
| 6 | Clear one Completed | The dialog shows with the number 1; the spec doesn't say whether the text is singular or plural, or what the Todo list shows after (the scenario stops before Delete) |
| 6 | Nothing to clear | No dialog; "Buy milk" stays |
| 7 | Each filter | Active shows "Buy milk" only; Completed shows "Walk the dog" only; All shows both; the clicked filter is pressed each time |
| 8 | Empty list | "Nothing to do. Add a todo above." |
| 8 | Empty Active filter | "No active todos." |
| 8 | Empty Completed filter | "No completed todos." |
| 9 | Count of one | "1 item left" |
| 9 | Count of two | "2 items left" |
| 10 | Phone width | The filters are in a card under the list; Completed is pressed; only "Walk the dog" shows. Whether the footer filters are hidden is not stated. |
| 10 | Desktop width | The filters are in the footer; no separate card under the list |
| 11 | Starts in the OS's dark scheme | The toggle's label is "Switch to light theme" |
| 11 | Switch, then reload | After the click the label is "Switch to light theme"; after the reload it is still that label |
| 12 | Changed in another tab | Tab B shows the `version_conflict` text. The spec doesn't give the literal text, and the list shows "Buy milk" Completed. |
| 13 | Deleted in another tab | Tab B shows the `not_found` text (literal not given); "Buy milk" leaves the list |
| 14 | Server error on a change | Pop-up "Could not save your change."; the check state: the spec doesn't say |
| 14 | Network failure on a create | Pop-up "Could not save your change."; the spec doesn't say whether the input keeps "Walk the dog" |
| 15 | List fails to load | "Could not load your todos." |
| 16 | Unknown URL | "Page not found" |
| 16 | Back to the list | The URL is `/`, and "Buy milk" shows |

## Findings

### F1 - Blocker - The reset "once at the start" has no defined mechanism or order

- **Where:** Implementation Decisions, "An empty table before each test"; "The e2e run starts its own `pnpm dev`"
- **Problem:** The spec says the run resets `tdl-e2e-todos` once at the start so the table exists. `pnpm dev` (`api/package.json`, `dev:*` scripts) doesn't create tables. `db:reset` is a separate script that starts DynamoDB Local if it isn't running (per `docs/structure.md`) and may stop it afterwards. The spec doesn't say what runs the reset (`globalSetup`, a second `webServer` entry, or a command before Playwright). It doesn't say how that fits with the `webServer` that starts DynamoDB Local on port 8000. Playwright runs `globalSetup` after `webServer` starts, so the reset could clash with the `pnpm dev` copy of DynamoDB Local (same `-sharedDb` path, same port 8000). The reset may also leave the six Demo Todos in the table, and the spec doesn't say the fixture removes them.
- **Why it matters:** Builders would ship different start-up orders, and some would fail (port clash, a stopped DynamoDB Local, or a missing table on the first test).

### F2 - Blocker - The `webServer` readiness check is not defined

- **Where:** Implementation Decisions, "The e2e run starts its own `pnpm dev`"; "A server that never answers ends the run after 60 seconds"
- **Problem:** `webServer` needs a URL or port to wait for. The spec doesn't say which one. Vite on 9000 is ready before the API on 3000 and DynamoDB Local on 8000 (Java start-up). Rule 18 says the run "names the taken port", but with three ports, which one `reuseExistingServer: false` checks is not stated. The 60 seconds in the heading is also the default timeout, and a Java start plus `db:reset` may take longer. The spec doesn't say whether the timeout is set to 60 seconds or left as the default.
- **Why it matters:** Builders would wait on different ports. The first test could run before the API or the table is ready. Rule 18 would behave differently.

### F3 - Major - `version_conflict` and `not_found` texts are not given

- **Where:** Rules 12 and 13, and their scenarios
- **Problem:** The Then must be "literal values: the exact texts", but the rules name only the error codes. They don't give the user-visible strings. The builder must read the frontend to find them. The spec doesn't say whether the pop-up or something else shows them.
- **Why it matters:** The tests could check a code, a guessed string or different texts.

### F4 - Major - Scenarios with an unclear final state

- **Where:** "Clear one Completed", "Server error on a change", "Network failure on a create", "Spaces only", "Title of 500 characters"
- **Problem:** "Clear one Completed" stops at the Clear click, so the dialog text (singular "1" form) is the only checkable result, and the spec doesn't give it. After a 500 on a change, the check's state (reverted or not) is not stated. After the network failure on a create, the input's content is not stated, unlike rule 3. For "Spaces only", whether the input keeps or clears the spaces is not stated. A 500-character title doesn't say it succeeds.
- **Why it matters:** Two builders would assert different end states, or none.

### F5 - Major - Rule 10's phone layout is only half specified

- **Where:** Rule 10; "Phone width" and "Desktop width"
- **Problem:** "Below `sm`" the filters are in a card under the list, but the spec doesn't say whether the footer's filters disappear. The `sm` pixel value is not given (only 375 and 1280 are used). "Desktop width" has no action, and its Then is empty by design but not defined.
- **Why it matters:** The tests could check different visibility of the filter sets, and a locator like `getByRole` would match two sets of filters at once.

### F6 - Major - Open Question 1 is not settled and affects the behavior of `pnpm test:e2e`

- **Where:** Open Questions 1; "The e2e run starts its own `pnpm dev`"
- **Problem:** The `webServer` env isn't decided. If the agent variables stay, Vite changes its config and rebuilds the shared deps cache. Invariant 6 says `pnpm dev` output is unchanged.
- **Why it matters:** One builder strips the variables and another doesn't. The result differs when Claude or the developer runs the tests.

### F7 - Major - Removing `PORT` conflicts with the shell-variable override and other uses

- **Where:** "The API's port 3000 becomes fixed in code"
- **Problem:** The spec removes `PORT` from `.env.example` and the dev server, but doesn't list `docs/local-development.md` line "`PORT=3001 pnpm dev` overrides it", or the test's `Local API on http://localhost:${PORT}` log message. It lists "The proxy" and "Settings" only. The override example in the "Node loads `.env`" paragraph would stay and be wrong. The spec also doesn't say whether the startup log message stays the same (Invariant 6: "same output").
- **Why it matters:** Builders could ship stale docs or different startup output.

### F8 - Major - "Verified another way" rules cannot be seen at Seam 2 as written

- **Where:** Testing Decisions, Seam 2; Rule 18
- **Problem:** Rule 18 says the run "stops at once, and names the taken port". With `reuseExistingServer: false`, Playwright's message names the `webServer` URL or port. Which port that is depends on F2. It also depends on the second server (API at 3000) failing differently when only 3000 or 8000 is taken. The spec doesn't say what happens in those cases.
- **Why it matters:** The manual check could pass or fail depending on the readiness choice.
