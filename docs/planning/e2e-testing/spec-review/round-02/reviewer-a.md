# Spec review: reviewer a

## Paraphrase

I add a workspace package `e2e/` with Playwright (Chromium, headless, one worker). The root script `pnpm test:e2e` runs it. Playwright's `webServer` runs `pnpm db:reset && pnpm dev` with `TODOS_TABLE=tdl-e2e-todos`, waits up to 60 s for `http://localhost:9000/api/todos`, and refuses to reuse a running server. A fixture deletes every Todo through the API before each test and creates the test's own Todos through the API. Seven spec files cover rules 1 to 16 through the browser. Rules 17 and 18 and the server shutdown are manual checks. The API dev server drops `PORT` and listens on a fixed 3000. The docs, `.env.example`, the `CLAUDE.md` rule and `.gitignore` change as listed.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1 | New Todo goes on top | "Walk the dog" is first, "Buy milk" second, both Active; input is empty |
| 1 | Spaces around the title | One Active Todo "Call mom" (trimmed); input is empty |
| 2 | Spaces only | No Todo; the empty-list message shows; no pop-up |
| 3 | Title of 500 characters | The Todo is created with the 500-letter title; input is empty |
| 3 | Title of 501 characters | Pop-up "A todo's title must be 1 to 500 characters."; no Todo; input keeps the 501 letters |
| 4 | Complete, then reload | After the click: checked, title struck through, "0 items left". After the reload: still Completed |
| 4 | Back to Active | The check is unchecked, the title is not struck through, "1 item left" |
| 5 | Delete after the dialog | "Delete todo?" opens, then closes. Only "Walk the dog" remains |
| 5 | Cancel the delete | The dialog closes. "Buy milk" stays |
| 6 | Clear two Completed | The dialog "Delete completed todos?" says "2 completed todos will be deleted." After Delete only "Call mom" remains |
| 6 | Clear one Completed | The dialog says "1 completed todo will be deleted." |
| 6 | Nothing to clear | No dialog opens; "Buy milk" stays |
| 7 | Each filter | Active shows only "Buy milk"; Completed shows only "Walk the dog"; All shows both. The clicked filter is pressed each time |
| 8 | Empty list | "Nothing to do. Add a todo above." |
| 8 | Empty Active filter | "No active todos." |
| 8 | Empty Completed filter | "No completed todos." |
| 9 | Count of one | "1 item left" |
| 9 | Count of two | "2 items left" |
| 10 | Phone width | Filter card under the list, no filters in the footer; after the click only "Walk the dog" shows and Completed is pressed |
| 10 | Desktop width | Filters in the footer; no filter card under the list. The spec doesn't say how to observe this (see F3) |
| 11 | Starts in the OS's dark scheme | The toggle is labeled "Switch to light theme" |
| 11 | Switch, then reload | After the click: "Switch to light theme". After the reload: still "Switch to light theme" |
| 12 | Changed in another tab | Tab B shows the `version_conflict` pop-up and "Buy milk" as Completed |
| 13 | Deleted in another tab | Tab B shows the `not_found` pop-up and "Buy milk" leaves the list |
| 14 | Server error on a change | Pop-up "Could not save your change."; "Buy milk" stays Active |
| 14 | Network failure on a create | Pop-up "Could not save your change."; the input keeps "Walk the dog"; no Todo |
| 15 | List fails to load | "Could not load your todos." The spec doesn't say what else shows (see F4) |
| 16 | Unknown URL | "Page not found" and a "Back to your todos" link |
| 16 | Back to the list | The URL is `/` and "Buy milk" shows |

## Findings

### F1 - Blocker - The e2e run can reach the AWS dev table

- **Where:** Implementation Decisions, "The e2e run starts its own `pnpm dev`"; Invariant 2.
- **Problem:** The `webServer` env sets only `TODOS_TABLE`. `api/dev/server.ts` reads `DATABASE` from the root `.env` and runs in AWS mode when it is `dev`. Only `db:reset` is always local. A developer whose `.env` has `DATABASE=dev` would get an API that talks to AWS table `tdl-e2e-todos`. The reset would still succeed locally, so the run would not stop. The spec says nothing about `DATABASE`, and also nothing about a missing `.env`.
- **Why it matters:** One builder sets `DATABASE=local` in the `webServer` env and one doesn't. That decides whether invariant 2 holds.

### F2 - Major - "Struck through" and "checked" can't be seen with the allowed selectors

- **Where:** Rule 4; Builder's Discretion "Selectors"; Testing Decisions "A good test".
- **Problem:** Rule 4 and the scenarios say that the title is struck through. Selectors are only role, label and text, and the frontend doesn't change. The spec doesn't say which signal the test checks: the checkbox state, a computed style, or something else.
- **Why it matters:** Builders would check different things, and some would break the "no CSS classes" rule.

### F3 - Major - Which element is the "card" versus the footer filters is not defined

- **Where:** Rule 10; scenarios "Phone width" and "Desktop width".
- **Problem:** Both filter groups probably have the same role and the same names. The spec gives no accessible name or landmark that tells them apart. It also doesn't say how to prove "no card shows" and "footer shows no filters" at a given width, for example hidden versus absent. The spec doesn't say which one Playwright should accept.
- **Why it matters:** Builders would assert different things, or fall back to CSS selectors or test IDs, which the spec forbids.

### F4 - Major - The failed-load state isn't specified beyond one text

- **Where:** Rule 15; scenario "List fails to load".
- **Problem:** The spec says "must not look like an empty list". It doesn't say whether the text is inline or a pop-up, since "pop-up" is defined only as the message for a failed change. It also doesn't say whether the empty-list message, the filters and the footer show.
- **Why it matters:** The Then isn't fully a value. One builder asserts only the text, and another also asserts that "Nothing to do." is absent.

### F5 - Major - Two Playwright servers can clash on port 8000, the problem the spec cites for rejecting `globalSetup`

- **Where:** Implementation Decisions, `webServer` command; Rejected Alternatives.
- **Problem:** The spec rejects `globalSetup` because two copies of DynamoDB Local could fight for port 8000. The reset script starts DynamoDB Local when it isn't running and waits for it to stop before it exits. That makes `reset && dev` safe. The spec doesn't say this, and doesn't say what happens when the reset fails (for example, Java is missing). It only says "the run ends after 60 seconds". The `&&` makes `pnpm dev` not start, so the 60 s timeout is the only symptom, and the cause is in the output. That part is stated. The 60 s value is not in the Config list, so where it is set is unclear.
- **Why it matters:** The builder must guess whether to set the `webServer` timeout to 60000 or keep Playwright's default of 60 s, and whether the reason is the same in both.

### F6 - Major - "Create a Todo, Active or Completed, through the API" depends on an unchecked API capability

- **Where:** Builder's Discretion, "The set-up of Todos"; the Given of the Completed scenarios.
- **Problem:** The spec doesn't say whether the create route accepts a completed state, or whether the fixture must create and then change (with the Version). It also doesn't say how the fixture lists and deletes every Todo (one by one, or by the Clear Completed route, which removes only Completed ones).
- **Why it matters:** Builders would write the fixture differently, and the Versions in the two-tab scenarios depend on it.

### F7 - Major - Rule 12 and 13 pop-up and list Then are partly unobservable in tab B's timing

- **Where:** Rules 12 and 13; the two-tab scenarios.
- **Problem:** Tab B's list is stale by design. The spec says "the list shows the latest state", but not whether the refetch finishes before the check, or whether the test waits for the pop-up. The "not_found" scenario says the Todo leaves the list, but the ordering with the pop-up isn't given. A pop-up text may also auto-dismiss, and the spec doesn't say whether it does.
- **Why it matters:** Builders could ship flaky or different waits and assertions.
