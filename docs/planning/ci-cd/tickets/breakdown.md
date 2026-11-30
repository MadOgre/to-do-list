# Ticket breakdown: ci-cd

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

The spec has 52 scenarios, and the 9 tickets share them out: each ticket proves 2 to 7 scenarios. No scenario is in two tickets, and no scenario is left out. A scenario goes into the first ticket that lets you see its result at its seam.

The scenarios at seam 1 (the deploy decision module) and seam 2 (the `deploy:prod` guard) get unit tests. The other scenarios live in GitHub's settings and runners. The developer checks them by hand after the first-time setup, as "Verified another way" says.

## Tickets

### 01 - The guard on `pnpm deploy:prod`

- **Blocked by:** None
- **What it delivers:** `pnpm deploy:prod` runs `git fetch origin master` first. The guard then refuses uncommitted changes, untracked files, a commit that isn't part of `origin/master`, and a failed fetch. Each refusal names the reason and changes nothing in AWS. `pnpm deploy:staging` stays without a guard. The guard and its test go in a workspace package with a `test` script.
- **Seam:** seam 2.
- **Scenarios (7):** A clean laptop deploy, Uncommitted changes, An untracked file, An unpushed commit, A Production Tag on the laptop, No network, Staging from a branch.

### 02 - The PR Checks workflow

- **Blocked by:** 01 (same files: the root `package.json`, `docs/structure.md`)
- **What it delivers:** each PR into `master` starts six checks: `lint`, `typecheck`, `build`, `unit-tests`, `terraform` and `e2e`. A new push cancels the running checks. `unit-tests` names the `verbose` and `github-actions` reporters. `e2e` adds Playwright's `github` reporter in CI only, and uploads `e2e-report` on a failure. `docs/ci-cd.md` starts here, with how the PR Checks work.
- **Seam:** the PR's checks on GitHub, by hand.
- **Scenarios (6):** No infra change, Badly formatted infra, A failing unit test, A failing e2e test, All e2e tests pass, No AWS in e2e.

### 03 - The ruleset on `master`

- **Blocked by:** 02 (the ruleset names the six checks; same files: `docs/ci-cd.md`, `docs/structure.md`)
- **What it delivers:** a JSON file in the repo holds the ruleset: a required PR, the six required checks, an up-to-date branch, merge commits only, and an empty bypass list. `docs/ci-cd.md` gets the one `gh api` command that sends the file to GitHub.
- **Seam:** the ruleset on GitHub, by hand.
- **Scenarios (7):** All green, One red check, A check still runs, A new push while the checks run, Behind `master`, Admin, red check, Direct push.

### 04 - The Staging deploy

- **Blocked by:** 03 (same files: `docs/ci-cd.md`, `docs/structure.md`)
- **What it delivers:** each push to `master` deploys Staging with `pnpm deploy:staging`, with no prompt, one deploy at a time. `infra/account/` gets the OIDC identity provider and the Staging role. `docs/ci-cd.md` gets the first-time setup steps for `infra/account/` and the `staging` environment. The project `CLAUDE.md` adds the four commands that wait for the developer's yes.
- **Seam:** the "Deploy Staging" run on GitHub, by hand.
- **Scenarios (6):** A merge, Two merges close together, Three merges close together, `terraform apply` fails, The upload fails, Fix after a failure.

### 05 - A re-run of an old Staging deploy skips

- **Blocked by:** 04 (the Staging workflow; same file: `docs/structure.md`)
- **What it delivers:** a Staging deploy whose commit isn't the newest `origin/master` deploys nothing, and passes. Its summary names the newer `master` commit. This ticket creates the deploy decision module, with its first decision.
- **Seam:** seam 1.
- **Scenarios (2):** Re-run of an old run, Re-run of the newest run.

### 06 - Promote "Staging's commit"

- **Blocked by:** 01 (the guard), 05 (the deploy decision module; same files: `infra/account/`, `docs/ci-cd.md`, `docs/structure.md`)
- **What it delivers:** the Promote workflow, with its **Run workflow** button and the "Staging's commit" choice. Promote finds the last successful Staging deploy through the GitHub API, and refuses in rule 11's three cases. A commit that already has a Production Tag deploys with no new tag. `infra/account/` gets the Production role. `docs/ci-cd.md` gets the `production` environment. This ticket creates no new Production Tag yet.
- **Seam:** seam 1, and the Promote run on GitHub by hand for the branch scenario.
- **Scenarios (7):** The normal case, A newer Staging deploy still runs, The newest Staging deploy failed, No Staging deploy ever passed, Production already runs that commit, Promote after a Rollback, The button from a branch.

### 07 - Production Tags

- **Blocked by:** 06 (same files: the Promote workflow, the deploy decision module)
- **What it delivers:** a Promote of a commit with no Production Tag creates the next tag on the runner before `pnpm deploy:prod`, with the UTC date. The workflow pushes the tag only after the deploy passes. A failed tag push makes the run red, and the summary gives the `git tag` and `git push` commands.
- **Seam:** seam 1 for the tag's name, and the Promote run on GitHub by hand for the push.
- **Scenarios (5):** A successful Promote, The second Promote of a day, The day changes, A failed Promote, The tag push fails.

### 08 - Rollback with "The tag below"

- **Blocked by:** 07 (same files: the Promote workflow, the deploy decision module)
- **What it delivers:** the drop-down gets "The tag below", and the form gets its text field. "The tag below" deploys the commit of the Production Tag in the field, with no new tag. An unknown tag, an empty field, and text with another choice fail the run before AWS. A second Promote click waits, and a third click cancels the waiting one.
- **Seam:** seam 1, and the Promote runs on GitHub by hand for the two click scenarios.
- **Scenarios (7):** A tag in the field, An unknown tag, An empty field, Text with another choice, A Rollback, A second click while a deploy runs, A third click while one waits.

### 09 - Rollback with "One release back"

- **Blocked by:** 08 (same files: the Promote workflow, the deploy decision module)
- **What it delivers:** "One release back" reads Production's `/version.json`, and deploys the Production Tag just before it. The tags sort by the date, then by the number as a number. "One release back" refuses an untagged value, the oldest tag, and a `/version.json` that can't be read.
- **Seam:** seam 1.
- **Scenarios (5):** One back, Two back, No earlier tag, Production runs an untagged commit, `/version.json` can't be read.

## Same-file chains

- **`docs/structure.md`:** every ticket adds files, so every ticket updates `docs/structure.md`. The chain is 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09.
- **The root `package.json`:** 01 (the `deploy:prod` script) → 02 (the CI test command).
- **`docs/ci-cd.md`:** 02 → 03 → 04 → 06.
- **`infra/account/main.tf`:** 04 → 06.
- **The Staging workflow:** 04 → 05.
- **The deploy decision module:** 05 → 06 → 07 → 08 → 09.
- **The Promote workflow:** 06 → 07 → 08 → 09.

Together, the chains make the order fully linear. Only two edges have a reason beyond a shared file: 01 → 06 (Promote runs the guard) and 02 → 03 (the ruleset names the six checks).

## Prefactoring

None proposed. The feature adds new files and changes only a few lines of existing code: the `deploy:prod` script, the Playwright reporter and the account Terraform. No change to existing code makes a later ticket easier.

## Questions

❓ **Q1** - **Granularity**: Is the size of the tickets right, or too coarse, or too fine?

➡️ Right. Each ticket delivers one behavior that you can check on its own. No ticket has more than 7 scenarios. Ticket 05 has only 2 scenarios, but it also creates the deploy decision module that tickets 06 to 09 extend.

**Answer:**
Good

---

❓ **Q2** - **Blocking edges**: Is each edge right? Does each ticket wait only for tickets that really block it?

➡️ Yes, keep every edge. `/forge:implement` builds one ticket at a time, so the shared-file edges cost no time. The edge 03 → 04 has only a shared-file reason, but the ruleset should exist before merges start to deploy.

**Answer:**
Good

---

❓ **Q3** - **Merge or split**: Should any tickets be merged or split? Ticket 05 is small: a merge into ticket 04 gives one Staging ticket with 8 scenarios. Ticket 04 is wide: it touches Terraform, a workflow, two docs and the project `CLAUDE.md`. A split would move the OIDC provider and the Staging role into a ticket of their own, but that ticket would have no scenario.

➡️ No merge and no split. Ticket 05 starts the deploy decision module with unit tests, which is a different kind of work from ticket 04's workflow and Terraform. The OIDC provider has no behavior to show without the Staging workflow.

**Answer:**
Good

---
