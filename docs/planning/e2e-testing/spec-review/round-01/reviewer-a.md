# Spec review: reviewer a

## Paraphrase

I would add a workspace package `e2e/` with Playwright (Chromium, headless, one worker). Its `webServer` starts `pnpm dev` with `TODOS_TABLE=tdl-e2e-todos` and `reuseExistingServer: false`. Before each test, a fixture deletes all Todos through the API. The fixture also gives tests a helper that creates Active or Completed Todos. Seven spec files cover rules 1 to 16 through the browser at `http://localhost:9000`. Only the 500 and network-failure scenarios use `page.route`. Root script `pnpm test:e2e` runs the package script. The API dev server stops reading `PORT` and listens on a fixed 3000. Docs, `.gitignore`, structure and `e2e/CLAUDE.md` are updated. Rules 17 and 18 are manual checks.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1 | New Todo goes on top | List shows "Walk the dog" above "Buy milk", both Active; input is empty. |
| 1 | Spaces around the title | One Todo titled "Call mom" (trimmed), Active; input is empty. |
| 2 | Spaces only | No Todo in the list, and the empty-list message shows. Input content is not stated. |
| 3 | Title of 500 characters | Presumably a Todo is created and no pop-up shows (implied, not stated). |
| 3 | Title of 501 characters | Pop-up "A todo's title must be 1 to 500 characters."; input keeps the 501 letters; no Todo. |
| 4 | Complete, then reload | "Buy milk" is checked and struck through before and after reload; footer reads "0 items left". |
| 4 | Back to Active | "Buy milk" is unchecked, not struck through. |
| 5 | Delete after the dialog | The "Delete todo?" dialog shows; after Delete, only "Walk the dog" remains. |
| 5 | Cancel the delete | Dialog closes; "Buy milk" stays. |
| 6 | Clear two Completed | Dialog "Delete completed todos?" with the number 2; after Delete, only "Call mom" remains. The spec doesn't give the exact count text. |
| 6 | Clear one Completed | Dialog "Delete completed todos?" with the number 1. The spec doesn't say whether the test checks anything beyond the dialog, nor the count wording. |
| 6 | Nothing to clear | No dialog; "Buy milk" stays. |
| 7 | Each filter | Active: only "Buy milk"; Completed: only "Walk the dog"; All: both; the clicked filter is pressed each time. |
| 8 | Empty list | "Nothing to do. Add a todo above." |
| 8 | Empty Active filter | "No active todos." |
| 8 | Empty Completed filter | "No completed todos." |
| 9 | Count of one | "1 item left" |
| 9 | Count of two | "2 items left" |
| 10 | Phone width | The filters are in a card under the list; the click on Completed shows only "Walk the dog" and Completed is pressed. Whether the footer shows no filters is not stated. |
| 10 | Desktop width | Filters in the footer, no separate card. The spec doesn't say it. |
| 11 | Starts in the OS's dark scheme | Toggle label "Switch to light theme". |
| 11 | Switch, then reload | Label "Switch to light theme" after the click and still after reload. |
| 12 | Changed in another tab | Tab B shows the `version_conflict` text ("This todo changed in another tab or window. The list now shows its latest state."); "Buy milk" shows Completed. |
| 13 | Deleted in another tab | Tab B shows the `not_found` text ("This todo no longer exists. The list now shows your current todos."); "Buy milk" leaves the list. |
| 14 | Server error on a change | Pop-up "Could not save your change." The Todo state afterwards is not stated. |
| 14 | Network failure on a create | Pop-up "Could not save your change." The input content afterwards is not stated. |
| 15 | List fails to load | "Could not load your todos." |
| 16 | Unknown URL | "Page not found" shows. |
| 16 | Back to the list | The link leads to `/`, and "Buy milk" shows. |

## Findings

### F1 - Major - Open Question 1 leaves the `webServer` command undecided

- **Where:** Open Questions 1; Implementation Decisions "The e2e run starts its own `pnpm dev`".
- **Problem:** The spec doesn't say whether the `webServer` command strips `CLAUDECODE` and `AI_AGENT`. The project's `CLAUDE.md` says Vite rebuilds the shared deps cache when it detects an agent.
- **Why it matters:** One builder strips the variables and another doesn't. The result is a different command, and a different effect on the developer's dependency cache.

### F2 - Major - Order and owner of the one-time table reset is unclear

- **Where:** Implementation Decisions "An empty table before each test" and "A separate local table".
- **Problem:** "The run resets `tdl-e2e-todos` once at the start". The spec doesn't say who does it (`globalSetup`, a `webServer` command, or the fixture). It also doesn't say when it runs, relative to `pnpm dev` and its `dev:db`. `db:reset` starts DynamoDB Local itself if it isn't running. A parallel `pnpm dev` also starts it, so the two could clash on port 8000 or on the data path. The spec also doesn't say whether the reset reseeds the six Demo Todos (Invariant 4) into the e2e table. The "delete every Todo" step may then erase them, and "empty at start" depends on that.
- **Why it matters:** Builders will ship different startup sequences, with possible races and different readiness behavior. The first test may start without a table.

### F3 - Major - Several "Then" outcomes of failure scenarios are unstated

- **Where:** Rule 14 and the scenarios "Server error on a change" and "Network failure on a create".
- **Problem:** The spec doesn't say whether the Todo's checked state rolls back after a 500. It doesn't say whether the typed title stays in the input after a failed create. It doesn't say which request `page.route` fails (URL and method pattern), nor whether the pop-up closes on its own.
- **Why it matters:** Tests assert different things. A test that waits for a pop-up that auto-dismisses is also fragile, and nothing says it can't dismiss.

### F4 - Major - The Clear Completed dialog's text and the "Clear one Completed" Then are unspecified

- **Where:** Rule 6, and the scenarios "Clear two Completed" and "Clear one Completed".
- **Problem:** The text says "with the number of Completed Todos", but the exact wording, such as the plural form for 1, is not given. The "Clear one Completed" scenario also ends before Delete is clicked. The spec doesn't say what is checked. The spec says all texts are matched exactly, so the builder has to take the wording from the app code.
- **Why it matters:** Builders could assert different strings or none. The singular case may differ from the plural one.

### F5 - Major - Rule 10 and the Desktop scenario don't state what must be absent

- **Where:** Rule 10 and the "Desktop width" and "Phone width" scenarios.
- **Problem:** Rule 10 says the filters show in a card under the list below `sm`. It doesn't say whether the footer's own filters are hidden there. It doesn't say how a test finds "the card" with role, label or text only. The `sm` breakpoint's pixel value isn't given, and "Desktop width" states no Then at all. The footer layout at 1280 px is not defined.
- **Why it matters:** Builders could check only the visible control, or also that the other set of filters is hidden. With duplicate filters in the DOM, role queries become ambiguous.

### F6 - Major - Rule 11 doesn't say where the choice is stored or what the toggle label shows after a switch

- **Where:** Rule 11 and the "Switch, then reload" scenario.
- **Problem:** The Then isn't stated, but the label rule implies "Switch to dark theme" in light and the reverse in dark. The spec doesn't say whether the choice reloads from a stored value that Playwright keeps between the click and the reload. The OS scheme stays light on reload, so the result relies on persistence the spec doesn't describe. It also doesn't say whether the test can observe the scheme other than through the toggle label.
- **Why it matters:** Builders may check the label alone, the `data-mantine-color-scheme` attribute, or the background. The attribute and the background are not allowed by the selector rule.

### F7 - Major - The PORT removal changes a startup error and its docs

- **Where:** Implementation Decisions "The API's port 3000 becomes fixed in code", and Invariant 6.
- **Problem:** `api/dev/server.ts` throws "PORT environment variable must be set" and logs the port. The spec doesn't say whether the log line "Local API on http://localhost:3000" stays the same (Invariant 6 requires the same output). It lists `.env.example`, the docs and `vite.config.ts` as changes, but not `api/dev/server.ts` as a starting point beyond reading. Whether the `invoke` script or other readers of `PORT` exist is not covered. The "3000 stays fixed" Invariant 3 also names `api/dev/server.ts`, which conflicts in wording with "becomes fixed in code".
- **Why it matters:** A builder can't tell what to do with the missing-PORT check, with an old `PORT` left in a developer's `.env`, or with the log line.

### F8 - Major - The 500-character boundary and the "Title of 500 characters" Then are implied only

- **Where:** Rule 3 and the "Title of 500 characters" scenario.
- **Problem:** The rules only say what fails (over 500). They don't say that 500 succeeds, or what the list then shows (the full title on top, the input cleared). The scenario says "enters", while others say "types and presses Enter". Typing 500 characters by `fill` or key by key isn't said.
- **Why it matters:** Builders could assert different outcomes for the boundary, and different input methods.

### F9 - Major - The Delete count and the "Back to Active" and "Nothing to clear" scenarios check unstated things

- **Where:** Rules 4, 6, and the matching scenarios.
- **Problem:** "Nothing to clear" says no dialog opens, but not how a test proves a negative (wait time, or a visible state). The footer count after "Complete, then reload" isn't stated for any scenario Then, so "0 items left" is a guess from rule 9.
- **Why it matters:** Builders may add a fixed wait or no check, which makes the test flaky or empty.
