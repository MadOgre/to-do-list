# Spec review round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Reviewer A's paraphrase**: Does this paraphrase match what you want built?

Reviewer A read only the spec and the project, and wrote:

> I would add a workspace package `e2e/` with Playwright (Chromium, headless, one worker). Its `webServer` starts `pnpm dev` with `TODOS_TABLE=tdl-e2e-todos` and `reuseExistingServer: false`. Before each test, a fixture deletes all Todos through the API. The fixture also gives tests a helper that creates Active or Completed Todos. Seven spec files cover rules 1 to 16 through the browser at `http://localhost:9000`. Only the 500 and network-failure scenarios use `page.route`. Root script `pnpm test:e2e` runs the package script. The API dev server stops reading `PORT` and listens on a fixed 3000. Docs, `.gitignore`, structure and `e2e/CLAUDE.md` are updated. Rules 17 and 18 are manual checks.

➡️ Yes, the paraphrase matches.

**Answer:**
yes

---

❓ **Q2** - **The start-up order**: Should Playwright start one command, `pnpm db:reset && pnpm dev`, and wait until `http://localhost:9000/api/todos` answers?

Both reviewers found that the spec doesn't say when the reset runs, or what Playwright waits for. Different builders would build different start-ups, and some would fail.

Facts:

- `pnpm dev` doesn't create tables. The reset creates `tdl-e2e-todos` (`api/dev/reset-local-db.ts`).
- If DynamoDB Local isn't running, the reset starts its own copy, and stops it at the end.
- Before the table exists, `GET /api/todos` answers 500 (`docs/local-development.md`, "First-time setup").
- Playwright counts a server as ready only when its URL answers 2xx, 3xx or 400 to 403. A 404 or a 500 isn't ready (Playwright's `webServer` docs).
- Playwright checks the URL before it starts the command. When the URL already answers, Playwright stops with "`<url>` is already used, make sure that nothing is running on the port/url…" (Playwright's `webServerPlugin.ts`).
- Playwright runs the command through a shell, so `a && b` works on Linux and on Windows (`webServerPlugin.ts`, `shell: true`).
- The docs don't say whether Playwright's `globalSetup` runs before or after the `webServer` starts.
- My measurement today: the frontend answered after 1.0 s, and `/api/todos` after 4.2 s.

The options:

- **A. One command, `pnpm db:reset && pnpm dev`, with `TODOS_TABLE=tdl-e2e-todos` in the `webServer`'s `env`. Playwright waits for `http://localhost:9000/api/todos`.**
  - Pro: the steps run strictly in order. The table exists before any server starts.
  - Pro: a 200 from that one URL proves that the whole chain works: Vite, the proxy, the API, DynamoDB Local and the table.
  - Pro: a running `pnpm dev` stops the run before the reset touches anything.
  - Con: DynamoDB Local starts twice, once for the reset and once for `pnpm dev`. This adds a few seconds.
  - Con: for rule 18, the message names the URL, not a port. The manual check changes to match.
- **B. The reset in Playwright's `globalSetup`, and `pnpm dev` as the `webServer`.**
  - Pro: the `webServer` command stays a plain `pnpm dev`.
  - Con: the docs don't give the order. If `globalSetup` runs after the `webServer`, Playwright waits for a table that doesn't exist yet. On the first run ever, it then waits until the 60-second timeout.
  - Con: the reset could start a second DynamoDB Local while `pnpm dev`'s copy is still starting. Both then fight for port 8000.
- **C. Wait only for the frontend, `http://localhost:9000`.**
  - Pro: the simplest setting.
  - Con: Vite answers about 3 seconds before the API. The first test could fail because the API isn't up yet.

One fact stays open with every option. Playwright's source doesn't show whether it stops all the processes under `pnpm dev`, or only the first one. The builder's closing check then confirms that ports 9000, 3000 and 8000 are free after a run.

➡️ A. One command, `pnpm db:reset && pnpm dev`, and wait for `http://localhost:9000/api/todos`.

**Answer:**
A

---

❓ **Q3** - **The agent labels**: How should Claude's runs of `pnpm test:e2e` deal with the agent labels?

This is the spec's open question. Here it is again, in plain words.

What happens today:

- Claude Code puts two labels in the shell where it runs commands: `CLAUDECODE=1` and `AI_AGENT=...`. Your own terminal doesn't have them.
- When Vite sees them, Vite turns on one feature, `forwardConsole`. The feature copies the browser's errors into the terminal. The app works the same.
- To do that, Vite adds one plugin. Vite stamps its dependency cache with the list of plugins.
- Your `pnpm dev` and a dev server that Claude starts share one cache. When the plugin lists differ, each start throws the other's cache away. Your next start is then slower, and the page reloads once.
- Today, `CLAUDE.md` line 41 avoids this. Claude starts `pnpm dev` as `env -u CLAUDECODE -u AI_AGENT pnpm dev`, and `env -u` removes the labels for that one command.
- Only Claude's runs are affected. Your own `pnpm test:e2e` never sees the labels.

The options:

- **A. Extend the rule in `CLAUDE.md` line 41 to `pnpm test:e2e`.** Claude runs `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`.
  - Pro: no code or config changes. You can undo the rule at any time.
  - Pro: Claude's runs match yours, so your cache stays valid.
  - Con: one more rule to keep up to date. A future session that misses the rule rebuilds your cache.
- **B. Write nothing.**
  - Pro: nothing changes.
  - Con: Claude's e2e runs will rebuild your cache now and then, with a slower start and a reload for you.
- **C. Turn the feature off for everybody, with `forwardConsole: false` under `server` in `frontend/vite.config.ts`. Then remove the `env -u` part of `CLAUDE.md` line 41.**
  - Pro: Vite then never looks at the labels (`resolveForwardConsoleOptions` in Vite's code). Vite runs the same for you, for Claude and for the e2e run.
  - Pro: no rule to remember. No file names Claude Code or the labels, only a Vite setting with a comment.
  - Con: it changes the frontend's config, outside the tests.
  - Con: Claude can't read browser errors in the `pnpm dev` terminal. Claude doesn't use that today.
  - Con: a later Vite version could add another feature that depends on the labels. The setting covers only this one.
- **D. Leave the question open as a known gap.** The builder decides during the work.
  - Pro: no decision now.
  - Con: the builder meets the same question with less context, and may pick B without asking.

➡️ C. Set `forwardConsole: false` in `frontend/vite.config.ts`, and remove the `env -u` part of `CLAUDE.md` line 41.

**Answer:**
A

---
