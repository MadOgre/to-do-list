# Round 2 questions: the design

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

The primer `github-actions-primer.md` has four new sections for this round: 11 (test detail), 12 (rulesets), 13 (three ways to deploy to Production) and 14 (the AWS role). Each question points to its section.

---

❓ **Q1** - **How much test detail on the PR**: In round 1 you hoped to "see exactly which tests passed and failed". Should the PR show test detail as option B below?

- **A. The log only.** A click on a red check opens the job's log, and you search for the failure.
- **B. The tools' own GitHub reporters, plus the e2e report on failure.**
  - Each failing unit test becomes an annotation: a red note on the run's page and next to the failing line in **Files changed**. Vitest does this by itself in GitHub Actions.
  - Each failing e2e test becomes an annotation too. The e2e run adds Playwright's `github` reporter in CI only. Locally, `reporter: "list"` stays.
  - The CI log names every test, passed or failed. The CI unit-test run uses Vitest's `verbose` reporter for this. Playwright's `list` reporter already names each test.
  - When the e2e job fails, the job uploads Playwright's HTML report, the traces and the screenshots as an artifact. You download the zip from the run's page.
- **C. Option B, plus a check that lists every test.** A third-party action reads a JUnit XML report from each tool, and adds a check whose page lists every test with a tick or a cross. The action is a new dependency, such as `dorny/test-reporter`.

📘 **Background:** Primer section 11 explains logs, annotations, job summaries and artifacts. Annotations cover failures only. Option B shows the passed tests in the log, not on a separate page.

📏 **Scope:** Option C adds a third-party action.
   **Now:** a tidy list of every test, at the cost of one more dependency to keep updated.
   **Follow-up:** one extra step in each test job, plus a JUnit reporter in each tool's config. The cost later is the same as now.

➡️ Yes, option B. Option C is deferred to a follow-up.

**Answer:**
As recommended

---

❓ **Q2** - **Which checks the PR shows**: Should the PR checks run as the six jobs below, so that the PR shows six checks?

| Check (job name) | What the job runs |
| --- | --- |
| `lint` | `pnpm lint` |
| `typecheck` | `pnpm typecheck` |
| `build` | `pnpm build` |
| `unit-tests` | `pnpm test`: the unit tests of `api`, `frontend` and `infra` in one job |
| `terraform` | `node scripts/check-infra.js`: the Terraform checks, which skip themselves when the PR doesn't change `infra/` |
| `e2e` | `pnpm test:e2e` |

The options:

- **A. The six jobs above.** The six jobs run at the same time, each on its own machine, and each one shows its own result.
- **B. Six jobs, with `unit-tests` split by package.** A **matrix** runs one copy of the `unit-tests` job for each package: `unit-tests (api)`, `unit-tests (frontend)` and `unit-tests (infra)`. The PR then shows eight checks. A new package with tests needs a new matrix entry and a new required check in the ruleset.
- **C. Two jobs.** One job runs `pnpm verify`, exactly as on the laptop, and one job runs the e2e tests. `pnpm verify` stops at its first failure, so a lint error hides the test results.

📘 **Background:**

- Each job starts on an empty machine, so each job installs the packages first. The pnpm cache (primer section 2) makes each install take well under a minute. The e2e job sets the speed of the whole run, because the jobs run at the same time.
- A **matrix** (`strategy: matrix:`) runs one job definition several times, once for each value in a list. GitHub names each copy with its value.
- `pnpm verify` stays the laptop check. The CI jobs run the same root scripts that `pnpm verify` runs (root `package.json`), so the two can't drift apart in what they check.
- The `terraform` job always runs, and passes when `infra/` didn't change. A required check must run on every PR (primer section 12).

➡️ Yes, option A.

**Answer:**
As recommended

---

❓ **Q3** - **Who can skip the merge block**: Should the ruleset on `master` have an empty bypass list, so that nobody can merge a PR with a red or missing check?

- **A. No bypass.** Nobody can merge a red PR. In an emergency, such as a GitHub outage that breaks the checks, you turn the ruleset off in **Settings → Rules → Rulesets**, merge, and turn the ruleset on again.
- **B. The admin can bypass.** You get a "Merge without waiting for requirements to be met" box on each PR. `gh pr merge --admin` does the same from the command line.

📘 **Background:** Primer section 12, "Bypass list". Claude Code uses your own `gh` login. With option B, an agent can also merge a red PR with `--admin`. With option A, only a deliberate change to the ruleset in the settings opens the way.

➡️ Yes, option A.

**Answer:**
As recommended

---

❓ **Q4** - **Must a PR be up to date with master**: Should the ruleset turn on "Require branches to be up to date before merging"?

With the rule on, the checks always ran on exactly the code that lands on `master`. So the Staging deploy never ships a combination of two PRs that no check saw.

The cost: when you merge one PR, every other open PR gets an **Update branch** button. The button merges `master` into that PR's branch, and the checks run again before that PR can merge. With one developer and few open PRs at once, the wait is the time of one e2e run.

📘 **Background:** Primer section 12, "Require branches to be up to date before merging".

➡️ Yes, turn the rule on.

**Answer:**
Yes

---

❓ **Q5** - **Where the ruleset's settings live**: Should the ruleset live in the repo as a JSON file, which you apply with one `gh api` command from `docs/`?

- **A. A JSON file plus one command.** The file, for example `.github/rulesets/master.json`, holds every rule. A doc gives the one `gh api` command that sends the file to GitHub. You run the command. Claude never runs the command without your yes, because it changes your GitHub account. The file is a record of the settings, and a change to the rules is a reviewed PR.
- **B. By hand on the website.** A doc lists the clicks in **Settings → Rules → Rulesets**. Nothing in the repo records the result.
- **C. Terraform, with the GitHub provider.** A new Terraform configuration manages the ruleset. Terraform then needs a GitHub token with admin rights, and a new provider.

📘 **Background:** Primer section 5: a ruleset lives in GitHub's settings, not in the repo. GitHub doesn't read a JSON file from the repo by itself. Somebody sends the file.

📏 **Scope:** Option C adds a Terraform provider, a configuration and a GitHub token.
   **Now:** the ruleset changes only through `terraform apply`, like the AWS resources.
   **Follow-up:** a later feature can import the existing ruleset into Terraform, at about the same cost as now.

➡️ Yes, option A. Option C is deferred to a follow-up.

**Answer:**
A

---

❓ **Q6** - **How you deploy to Production**: Should the Production deploy be an approval gate in the Staging run (option A below)?

- **A. An approval gate in the Staging run.** Each merge starts one run. The run's first job deploys Staging. The run's second job, `production`, waits for you. The run's page and the email from GitHub show a **Review deployments** button. Your click on **Approve and deploy** deploys the same commit to Production, with the exact files that the Staging job built. After the deploy, the job creates a git tag on the commit as a record, such as `prod-2026-12-01-1`. A run that you don't approve waits up to 30 days, then fails, and nothing reaches Production.
- **B. A tag or a release.** You create a tag such as `v1.4.0` on the commit that Staging runs: with `git tag` and `git push`, or on the website under **Releases → Draft a new release**. The tag starts a workflow that builds that commit again and deploys the commit to Production. You find the commit that Staging runs yourself, from the Actions tab or from Staging's `/version.json`.
- **C. A "Promote Staging" button.** A separate workflow has a **Run workflow** button in the Actions tab. The workflow looks up the commit of the last successful Staging deploy through the GitHub API, builds that commit again, deploys it to Production, and creates a tag.

📘 **Background:** Primer section 13 explains all three, and section 7 explains GitHub environments and required reviewers.

- Option A deploys exactly "the current staging build", the words of your intent, with no rebuild. With one waiting run for each merge, an older waiting run can still exist when a newer commit is on Staging. The scenarios round settles what an approval of an older run does.
- Options B and C build the commit again. The build has no Environment-specific settings (ADR 0005: the frontend calls the relative path `/api`), so the second build gives the same files from the same commit.
- All three options create a tag, so the tags record each Production release. Your intent named tags. In option A, the tags are a record, not the trigger.

➡️ Yes, option A, with a tag as the record.

**Answer:**
After chatting about it, I like C. 

---

❓ **Q7** - **What "go back to an earlier deploy" means for you**: In round 1 you wrote: "I thought that there would be an automatic way to go back to an earlier deploy if we're using tags to do it." Which kind of going back do you mean?

- **A. A manual rollback, with an automatic deploy.** You choose an earlier Production release in GitHub, and a workflow deploys that release's commit again, with no laptop step.
- **B. A fully automatic rollback.** GitHub sees that a deploy failed, or that the site is broken after a deploy, and goes back to the earlier release by itself.
- **C. Both.**

How much each one costs depends on your answer to Q6, so round 3 asks whether each one is in scope. Some facts now:

- **A** comes almost free with options A and B of Q6. A **Re-run jobs** click on an old run deploys that old commit again. GitHub allows a re-run for 30 days after the first run (primer section 13). Older releases need a small button workflow that takes a tag name.
- **B** needs a health check after each deploy, a definition of "broken", and a way to deploy the earlier release inside the same run. A deploy that fails halfway, such as a failed `terraform apply`, also needs a decision on what "going back" means for the AWS resources.

📘 **Background:** A tag stays on its commit forever, so a tag always names an earlier release that a workflow can deploy again.

➡️ A: a manual rollback, with an automatic deploy.

**Answer:**
As recommended

---

❓ **Q8** - **Where the AWS login for GitHub lives**: Should the OIDC identity provider and the two CI roles live in `infra/account/`, the configuration that already holds the monthly budget?

- **A. In `infra/account/`.** The provider is one per AWS account, like the budget. You apply `infra/account/` from your laptop, as today. A CI role never changes its own permissions.
- **B. In a new configuration, `infra/ci/`, with its own state.** The same as A, with one more folder to apply by hand.
- **C. Each role in its own Environment's folder** (`infra/envs/staging/`, `infra/envs/prod/`). Then each CI deploy applies the configuration that holds its own role. A bad change to the role can lock the CI out, and only a laptop apply can fix it.

The two roles are one for the Staging deploy and one for the Production deploy. Each role's trust policy accepts only jobs from `MadOgre/to-do-list` in the matching GitHub environment, `staging` or `production`.

📘 **Background:** Primer section 8 explains the identity provider, the roles and the trust policy. The identity provider and the roles cost nothing in AWS.

➡️ Yes, option A.

**Answer:**
As recommended

---

❓ **Q9** - **What the CI roles may do in AWS**: Should each CI role get a policy that lists the services Terraform uses (option B below)?

- **A. `AdministratorAccess`.** The role may do anything in the AWS account. The trust policy alone limits who can use the role. A future resource type never needs a policy change.
- **B. A policy for the services Terraform uses.** The policy allows Lambda, API Gateway, DynamoDB, S3, CloudFront, ACM, Route 53 and CloudWatch Logs, and IAM actions on roles named `tdl-*` only. A new kind of AWS resource then needs a policy change first, applied from your laptop.
- **C. Least privilege.** Each action is limited to the exact resource names of one Environment, such as `tdl-staging-*`. This takes the most work, and it breaks often: some resources, such as CloudFront distributions and ACM certificates, have generated IDs, not names.

📘 **Background:** Primer section 14. Any role that may create IAM roles can, in theory, give a new role more rights than it has itself. So options B and C stop mistakes, such as a deploy that touches an unrelated part of the account. They don't stop a determined attacker. The trust policy is the main protection, and only you can merge to `master`.

➡️ Yes, option B.

**Answer:**
As recommended

---

❓ **Q10** - **The guard on `pnpm deploy:prod`**: ADR 0007 says "The CI feature adds the guard." Should `pnpm deploy:prod` refuse to start when the working folder has uncommitted changes, or when the commit isn't on `origin/master`?

- **A. Both checks.** The guard runs `git fetch origin master` first. The Production workflow runs the same guard, so the laptop and CI follow one rule. The CI job checks out a commit with no branch name, so the guard checks "the commit is part of `origin/master`", not "the current branch is `master`".
- **B. Uncommitted changes only.** A laptop deploy of an unmerged branch stays possible.
- **C. No guard.** CI becomes the normal path, and the laptop deploy stays an emergency path with no checks.

📘 **Background:** `prod-environment/decisions.md`, "No guard on `pnpm deploy:prod`", rejected a branch-name check because "a CI job often checks out a commit with no branch name". Option A avoids that problem. Invariant 1 keeps the laptop deploy working: the guard blocks only unreviewed code.

➡️ Yes, option A.

**Answer:**
As recommended

---
