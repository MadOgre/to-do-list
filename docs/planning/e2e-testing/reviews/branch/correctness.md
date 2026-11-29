# Correctness review: e2e-testing branch

Base: d7c2a4eb8027ca53ead97cacd40560c623b224fb. Rulings: docs/planning/e2e-testing/rulings.md.

## Scope

I read the code changes in the branch: `e2e/` (config, fixtures, port check, run script, all seven spec files), `api/dev/server.ts`, `api/dev/reset-local-db.ts`, `bin/setup-local-deps.sh`, `frontend/vite.config.ts`, the root `package.json`, `pnpm-workspace.yaml`, `.env.example` and `.gitignore`. I also read the code that these changes call: `api/package.json` (the `--env-file` scripts), `todos-repository.ts`, `routes.json`, `Home.tsx`, `TodoFooter.tsx`, `TodoFilters.tsx`, `query-client.ts`, and the `install-deps --dry-run` code path in `playwright-core@1.65.1`.

## Paths that I checked and found safe

- **The table isolation.** The `webServer` `env` sets `TODOS_TABLE`, `DATABASE` and `POWERTOOLS_LOG_LEVEL`. Playwright merges these values over `process.env`. `node --env-file=../.env` keeps a variable that the environment already has, so the root `.env` can't send the run to `tdl-dev-todos` or to AWS. `db:reset` always uses DynamoDB Local and the `TODOS_TABLE` from the environment.
- **A developer's server.** `check-ports-free.ts` tries 127.0.0.1 and ::1 on ports 9000, 3000 and 8000. A refused or unreachable address rejects `once(socket, "connect")`, and the `catch` handles it. Any server that listens stops the run before the reset. A `pnpm dev` that answers 200 also fails Playwright's own `reuseExistingServer: false` check.
- **The reset, then dev.** `stopDynamoDbLocal` waits for the `exit` event before it returns, so port 8000 is free when `pnpm dev` starts `dev:db`.
- **`install-deps --dry-run`.** In 1.65.1, the dry run simulates `apt-get install -s` and sets exit code 1 when a package is missing. When the package lists are empty, `apt-get -s` fails, and the script then runs the real install, which runs `apt-get update` first. The `if !` branch in `bin/setup-local-deps.sh` works as its comment says.
- **The removal of `PORT`.** Nothing else in the code reads `PORT`. The Vite proxy already named port 3000.
- **The fixture.** The `deleteEveryTodo` function deletes only the Demo Owner's Todos, and the Seed's other owners don't show in the app. `DELETE /api/todos/{todo_id}` needs no version. `listTodos` reads every page (`maxPages: Infinity`), so no Todo stays behind.
- **The route mocks.** The glob `**/api/todos/*` matches only `PATCH`/`DELETE /api/todos/<id>`, not the list `GET`. The glob `**/api/todos` doesn't match the Clear Completed URL (`?completed=true`), and no failure test uses that URL. The `request` fixture is a separate `APIRequestContext`, so `page.route` doesn't block the set-up.
- **Stale changes.** React Query has no cross-tab broadcast here, and Playwright fires no focus or visibility events between pages. Tab B therefore keeps its old version until the click, and the `PATCH` gets the 409 or the 404 that the test expects.
- **The list-load retry.** React Query's default retries 3 times, after 1, 2 and 4 seconds. The 15-second timeout covers that.
- **The footer anchor.** In `TodoFooter.tsx`, the parent of the "1 item left" `Text` is the footer `div`, so the `footer.getByRole(...)` checks look inside the footer as the tests intend.
- **`run-tests.ts`.** A signal exit maps to code 1. The script removes `--video` and passes every other argument on.

## Findings

### C1 (non-blocking): "opens no dialog when no Todo is Completed" can pass while the bug that it guards against exists

- **Place:** `e2e/tests/complete-and-delete-todos.spec.ts:196-198`.
- **Trigger:** a regression makes `confirmClearCompleted` in `frontend/src/pages/Home/Home.tsx:54` open the dialog even when no Todo is Completed.
- **Wrong result:** `click()` resolves as soon as the click event is dispatched. `modals.openConfirmModal` updates the Mantine modals store, and React renders the dialog later, with an enter transition. `toBeHidden()` makes its first check right away, when no dialog is in the DOM yet. The check passes at once, so the test stays green while the bug is there. The test in `create-todos.spec.ts` for a title of only spaces names this same race and avoids it with a reload. This test has no such guard.
- **Plainest fix:** make the test wait long enough for a wrong dialog to show before it checks for none. For example, wait until the Modals provider has settled (a short `page.waitForTimeout(500)` with a comment that says why), then check `page.getByRole("dialog")` with `toHaveCount(0)`. Another fix: after the click, do something whose result comes after any dialog would render, such as a filter click that shows "No completed todos.", and then check that no dialog is there.

### C2 (non-blocking): "creates nothing from a title of only spaces" can still miss a wrong create

- **Place:** `e2e/tests/create-todos.spec.ts:243-249`.
- **Trigger:** a regression makes the input send `POST /api/todos` for a title of only spaces, and the API accepts the request.
- **Wrong result:** `page.reload()` runs right after `press("Enter")`. The browser aborts the `POST` that is in flight. If the proxy has already forwarded the request, the API still writes the Todo. The reloaded page's `GET /api/todos` can reach DynamoDB Local before that write ends, and the page then shows "Nothing to do. Add a todo above.", so the test passes. The Todo from the late write can also leak into the next test, after that test's fixture has emptied the table. The comment says that the reload makes the check safe, but the reload makes it safe only when the `POST` has finished before the `GET`.
- **Plainest fix:** before the reload, wait for the create request to settle, or check that none was sent. For example, collect requests with `page.on("request", ...)`, and after the reload check that no `POST /api/todos` was sent. Another fix: after the reload, list the Todos once more through `request.get("/api/todos")` and check that the list is empty.

## Index

C1 | non-blocking | e2e/tests/complete-and-delete-todos.spec.ts:198 | dialog opened wrongly renders after toBeHidden's first check → test passes despite bug
C2 | non-blocking | e2e/tests/create-todos.spec.ts:246 | wrong POST in flight at reload, GET wins race → test passes despite bug
