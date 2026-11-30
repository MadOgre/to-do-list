# Breakdown: cloud-deployment

The spec has 42 scenarios. This breakdown puts them into 7 tickets, plus 1 proposed prefactoring ticket (06). Each scenario is in exactly one ticket.

## The tickets

### 01 - The CloudFront Function rewrites page paths

- **Blocked by:** None. The ticket needs no earlier code.
- **What it delivers:** the function's source and its Vitest test, with the `basic_auth_enabled` value set the way Terraform sets it. A page path without a file extension goes to `index.html`. A path with a file extension, and every path under `/api/`, passes on unchanged, with its query string. No password check yet: the function always skips the password.
- **Seam:** 2, the function's handler in a Node `vm` sandbox.
- **Scenarios (7):** The home path, An unknown page, A reload, `/api` with no slash, A missing file, A page path with a dot, The check turned off.

### 02 - The CloudFront Function checks the Staging Password

- **Blocked by:** 01, because the password check goes into ticket 01's function and test.
- **What it delivers:** when `basic_auth_enabled` is on, the function reads `password` from the KeyValueStore stand-in. Every failed case gets 401 with `WWW-Authenticate: Basic realm="Staging"` and the body "Staging needs a password.". The right password, with any user name, passes the request on to the rewrite of ticket 01.
- **Seam:** 2.
- **Scenarios (7):** No password, a page; No password, the API; Wrong password; Cancel; No password set yet; The right password; Normal use.

### 03 - `pnpm deploy:staging` puts the site online behind the Staging Password

- **Blocked by:** 02, because Terraform creates the function from the source that tickets 01 and 02 build.
- **What it delivers:** the staging configuration, and the module's bucket, Origin Access Control, distribution (the default behavior only), function, KeyValueStore, `basic_auth_enabled` variable and outputs. The root command `deploy:staging` and the new upload script in `bin/`. The docs: the two password commands, the deploy, `infra/CLAUDE.md` and `docs/structure.md`. The cost estimate before the first apply. After this ticket, the pages work at the staging URL. The app's `/api` requests still go to the bucket and fail.
- **Seam:** 1, a manual check on real AWS.
- **Scenarios (9):** Plain HTTP, The bucket's own URL, Everything works, A type error, No at the prompt, No AWS login, A failed invalidation, A removed file, A new version.

### 04 - `/api/*` reaches the API through CloudFront

- **Blocked by:** 03, because the `/api/*` behavior goes into ticket 03's distribution.
- **What it delivers:** the distribution's `/api/*` behavior, with the HTTP API as its origin, `CachingDisabled` and `AllViewerExceptHostHeader`. The whole app then works at the staging URL. A password change reaches an open tab on its next `/api` request.
- **Seam:** 1.
- **Scenarios (5):** A change while a tab is open, A query string, No query string, An unknown ID, An unknown route.

### 05 - `DATABASE=staging` replaces `DATABASE=dev`

- **Blocked by:** 03, because the "Staging" scenario needs the staging table that ticket 03 creates.
- **What it delivers:** the new exported `DATABASE` function, which the dev server uses for its check. The `staging` case in `dynamoDbClientConfig`, and the test change from `dev` to `staging`. The login warning for `staging`. `.env.example`, `api/CLAUDE.md` and `docs/local-development.md`.
- **Seam:** 4 for the refusals, 1 for the staging table.
- **Scenarios (4):** Staging; Staging, no login; The old value; No value.

### 06 - (Proposed prefactoring) The Seed's write loop becomes a shared function

- **Blocked by:** None. The ticket changes only existing code.
- **What it delivers:** Reset Local Database writes the Seed through a new exported function, with the same behavior and the same count. Seed Staging (ticket 07) then calls the same function, and doesn't copy the loop. The spec says that Seed Staging writes "with the same loop as Reset Local Database".
- **Seam:** None: `pnpm db:reset` gives the same result as before.
- **Scenarios (0):** prefactoring ticket.

### 07 - `pnpm seed:staging` replaces the staging Todos with the Demo Todos

- **Blocked by:** 05, because Seed Staging uses `dynamoDbClientConfig("staging")`. Also 06, because Seed Staging calls ticket 06's shared write loop.
- **What it delivers:** the Seed Staging script, its root command, the exported confirmation step and warning text, and the unit test. The docs: `docs/local-development.md`, `api/CLAUDE.md`, `docs/structure.md`.
- **Seam:** 3 for the confirmation step, 1 for the AWS steps.
- **Scenarios (9):** The warning, Not quite yes, A space after yes, Test Todos in staging, An empty table, Two runs, No AWS login, Not deployed, A failure part-way.

### 08 - Dev is gone

- **Blocked by:** 04 and 07, because dev goes only after Staging works fully: the whole app through CloudFront, and Seed Staging.
- **What it delivers:** `terraform destroy` in `infra/envs/dev/` after the developer's yes. The removal of `infra/envs/dev/` and `deploy:dev`. Every doc that names dev changes to Staging. This ticket holds the spec's closing manual check (see Q4).
- **Seam:** 1.
- **Scenarios (1):** Dev is gone.

## Same-file chains

- **The function's source and test:** 01 → 02. Ticket 03 reads both, to put the function into Terraform.
- **The module's distribution:** 03 → 04.
- **The root `package.json`:** 03 (`deploy:staging`) → 07 (`seed:staging`) → 08 (removes `deploy:dev`).
- **`dynamoDbClientConfig` and its test:** 05 → 07.
- **The Reset Local Database script:** 06 → 07.
- **`docs/local-development.md`:** 03 → 05 → 07 → 08.
- **`api/CLAUDE.md`:** 05 → 07.
- **`infra/CLAUDE.md`:** 03 → 04 → 08.
- **`docs/structure.md`:** every ticket that adds or removes a file changes it: 01 → 03 → 05 → 07 → 08. Ticket 04 adds no file. If ticket 06 adds a file, 06 joins the chain before 07.

So 04 and 05 can run in either order. All other tickets run in number order.

## The proposed prefactoring

- **06:** move the Seed's write loop out of the Reset Local Database script into a shared function. It makes ticket 07 easier: Seed Staging calls the loop, and a later change to the Seed reaches both commands. If you decline it, ticket 07 copies the loop, as the Prior Art table says.

---

❓ **Q1** - **Granularity**: Is the size of the tickets right, or too coarse, or too fine?

Ticket 03 has 9 scenarios and changes many files, but most of the files are new. Ticket 07 has 9 scenarios, and 6 of them are steps of one manual check.

- A. The size is right.
- B. Too coarse: split more tickets (say which in Q3).
- C. Too fine: merge tickets (say which in Q3).

➡️ A. Tickets 01 and 02 are small, but together they would have 14 scenarios.

**Answer:**
A

---

❓ **Q2** - **Blocking edges**: Is each edge right? Does each ticket wait only for tickets that really block it?

The real edges are: 02 needs 01's function. 03 needs 02's function. 04 needs 03's distribution. 05 needs 03's staging table for its "Staging" scenario. 07 needs 05's `staging` client settings and 06's shared loop. 08 needs Staging to work fully (04 and 07). The same-file chains above add no other edge.

- A. The edges are right.
- B. Change an edge (name it).

➡️ A.

**Answer:**
A

---

❓ **Q3** - **Merge or split**: Should any tickets be merged or split?

Ticket 03 is the largest. One split by behavior is possible: 03a, the first deploy (Plain HTTP, The bucket's own URL, Everything works, A type error, No at the prompt, No AWS login), then 03b, the redeploys (A failed invalidation, A removed file, A new version: `--delete`, the `Cache-Control` headers and the rerun). 03b would be blocked by 03a.

Should ticket 03 stay one ticket, and should ticket 06 (the prefactoring) be in the set?

- A. Keep 03 whole, and keep 06.
- B. Keep 03 whole, and drop 06. Ticket 07 then copies the loop.
- C. Split 03 into 03a and 03b, and keep 06.
- D. Split 03 into 03a and 03b, and drop 06.

➡️ A. The upload script of 03 is one short script, and 03b would change only a few of its lines.

**Answer:**
A

---

❓ **Q4** - **Manual checks**: Should each ticket run its own part of the closing manual check, or should every manual scenario wait for the last ticket?

The spec says that the builder writes the closing checklist into the last ticket. The ticket rules put each scenario into the first ticket where it can be seen. Tickets 03, 04, 05 and 07 each have scenarios that only a manual check on real AWS proves. Each such check needs a deploy, after your yes.

- A. Each ticket has its own manual check for its own scenarios, with the steps of the closing checklist that cover them. Ticket 08 then runs the whole closing checklist once more.
- B. Each ticket has its own manual check, as in A. Ticket 08 runs only its own step (17) and no full checklist.
- C. Tickets 03 to 07 have no manual check. Every manual scenario goes into ticket 08, with the whole closing checklist.

➡️ A. A failure then shows in the ticket that made it. The full run at the end confirms that nothing broke later.

**Answer:**
A

---
