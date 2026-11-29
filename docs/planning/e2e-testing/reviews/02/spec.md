# Spec review: ticket 02

Scope: `045d465` against base `d7c2a4e`, judged against ticket 02, with ruling 02 (three entries) applied. The package, scripts, config, fixture, docs, `CLAUDE.md` rule, `.gitignore`, the script rename and the ADR note match the ticket and rulings. I found no other file that still names `bin/setup-local-db.sh`, apart from the ADR text and `docs/planning/dynamodb-local/`, which ruling 02 keeps as they are. The `--dry-run` check in `bin/setup-local-deps.sh` works as its comment says: in Playwright 1.65.1, `reportMissingDependenciesLinux` sets `process.exitCode = 1` when a package is missing (`coreBundle.js:33825`).

## S1 | partial | new | - | e2e/tests/create-todos.spec.ts:523

Criterion: "**Spaces only**: given no Todos; the user types three spaces and presses Enter; then the list still says "Nothing to do. Add a todo above."."

Check: `await expect(page.getByText("Nothing to do. Add a todo above.")).toBeVisible();`

The empty message is already visible before Enter, and the create has no optimistic update (`NewTodoInput.tsx:16` is the only trim, and there is no `onMutate`). So the check passes at once, before any wrongly sent POST could return. If the app created a Todo from spaces, the test would still pass. The test checks the right literal, but it can't fail on the bug that it guards against. The 501 test avoids the same problem because it waits for the alert first. A fix: wait for something that settles after Enter, or check that the list has `toHaveCount(0)` checkboxes after the create would have finished.

## S2 | wrong | new | data loss | e2e/playwright.config.ts:472

Criterion: "**Rule 18, a running `pnpm dev` stops the run** ... The run stops at once". Ticket: "With `reuseExistingServer: false`, a running `pnpm dev` makes the run fail at once, before the reset."

Playwright counts the URL as "already used" only when `/api/todos` answers a success status (`runner/index.js:930-936`). While the developer's `pnpm dev` is still starting, or while its API is down behind Vite's proxy, the URL answers 502. Playwright then starts a second `pnpm dev`. WSL 1 lets both servers listen on the same ports, and the fixture deletes Todos in `tdl-dev-todos`. The ticket's own notes record this data loss during the build. The diff follows the spec's choice of URL, so the fix needs a developer ruling, for example a port check on 9000 before the run.

Severity: data loss on a reachable input (a `pnpm dev` that is starting, or one with a failed API).
