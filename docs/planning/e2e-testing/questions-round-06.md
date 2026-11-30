# Round 6 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **The shared-understanding summary**: Is this summary right?

**The outcome.** From the repo root, `pnpm test:e2e` runs Playwright tests in headless Chromium. The tests run against the real frontend, the real API and DynamoDB Local. They prove every behavior that a user can see on the Home Page and the NotFound Page, through 18 rules and their scenarios.

**The main decisions.**

- The tests live in a new workspace package, `e2e/` (`@to-do-list/e2e`), with `@playwright/test` `^1.65.1` and Chromium only. The package's script is `test:e2e`, so `pnpm test` stays unit tests only.
- The run starts its own `pnpm dev`, with `TODOS_TABLE=tdl-e2e-todos`. A running `pnpm dev` makes the run fail at once. Your local `tdl-dev-todos` table stays as it is.
- Each test starts from an empty table, and creates its own Todos through the API. The tests run one at a time.
- Only a server error and a network failure are faked, with `page.route`. Every other test uses the real API, including the two-tab cases.
- The tests find elements by role, label and text. The app's code doesn't change for them.
- You run `pnpm test:e2e` by hand. It isn't a check before a commit or a PR.
- In the same feature, the API's port 3000 becomes fixed in code, and `PORT` leaves `.env.example`.

**The deferred parts.** The e2e run in GitHub Actions.

**The invariants.** `pnpm test` runs only unit tests. The tests never touch AWS. The ports stay 9000, 3000 and 8000. The Seed keeps its six Demo Todos. `frontend/src/` doesn't change for the tests. `pnpm dev` works as it does today.

➡️ Yes, the summary is right.

**Answer:**
yes

---

❓ **Q2** - **ADR candidates**: Which of these decisions should get an ADR?

- **A. The e2e tests use the real API and DynamoDB Local, in their own table.** Only a server error and a network failure are faked. A reader could expect a mocked API, which is faster, or a separate Owner. Undoing this would mean rewriting every test's set-up, and the two-tab tests would stop proving the Version check.
- **B. The API's port is fixed in code, not set in `.env`.** Undoing this would mean teaching Vite's proxy to read the root `.env`. The change is small, and the reason fits in a code comment.

➡️ Write an ADR for A only, as `docs/adr/0003-e2e-tests-against-the-real-api.md`.

**Answer:**
as recommended

---

❓ **Q3** - **The confirmation**: Is this the shared understanding?

➡️ Yes.

**Answer:**
yes

---
